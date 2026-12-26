import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { sample } from "./verify-references.mjs";
import { timeZoneAtHour } from "./verification-time.mjs";

// This opt-in check uses the deployed stylist and a temporary enrolled account.
const origin = new URL(
  process.env.VP_VERIFY_URL || "https://professor.a1design.app",
);
assert.ok(
  origin.protocol === "https:" &&
    (origin.hostname === "professor.a1design.app" ||
      /^(?:[a-z0-9-]+--)?a1design-professor\.netlify\.app$/.test(
        origin.hostname,
      )),
);
const auth = { auth: { autoRefreshToken: false, persistSession: false } };
const admin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  auth,
);
const client = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY,
  auth,
);
const email = "vp-daily-" + crypto.randomUUID() + "@example.com",
  password = crypto.randomUUID() + "Aa9!";
const zone = timeZoneAtHour(8),
  day = new Intl.DateTimeFormat("sv-SE", { timeZone: zone }).format(new Date());
const browser = await chromium.launch({
  channel: process.env.VP_BROWSER_CHANNEL || "chrome",
});
let owner, token;
const objects = new Set();
function checked(response) {
  if (response.error)
    throw new Error(response.error.code || response.error.name);
  return response.data;
}
async function call(route, method = "GET", body) {
  return fetch(new URL("/api/" + route, origin), {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
      "X-Wardrobe-Time-Zone": zone,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}
async function api(route, method, body) {
  const response = await call(route, method, body);
  const data = await response.json();
  assert.ok(
    response.ok,
    route + " " + response.status + " " + (data.error || ""),
  );
  return data;
}
const workspace = () => api("workspace?day=" + day);
function relativeDay(offset) {
  const date = new Date(day + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}
try {
  owner = checked(
    await admin.auth.admin.createUser({ email, password, email_confirm: true }),
  ).user.id;
  checked(await admin.from("vp_members").insert({ user_id: owner }));
  token = checked(await client.auth.signInWithPassword({ email, password }))
    .session.access_token;
  const places = await api("weather-location?q=29715");
  const fortMill = places.places.find((p) =>
    p.label.includes("Fort Mill, South Carolina"),
  );
  assert.ok(fortMill, "29715 lookup");
  await api("weather-location", "PUT", { id: fortMill.id });
  const garments = [
    ["Test linen shirt", "top"],
    ["Test gray trousers", "bottom"],
    ["Test walking boots", "shoes"],
    ["Test canvas sneakers", "shoes"],
    ["Test wool layer", "layer"],
  ].map(([name, category], index) => ({
    id: crypto.randomUUID(),
    owner_id: owner,
    name,
    category,
    rating: [4.5, 4, 3, 3, null][index],
  }));
  checked(await admin.from("vp_garments").insert(garments));
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    timezoneId: zone,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.name));
  await page.goto(origin.origin);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.locator("#outfit-heading").waitFor();
  await Promise.all([
    api("daily-outfit", "POST", {}),
    api("daily-outfit", "POST", {}),
  ]);
  await page.locator("#outfit-heading time").waitFor({ timeout: 110000 });
  const first = await workspace();
  assert.ok(first.forecast && first.forecast.day === day, "Live forecast");
  assert.equal(first.outfit.forecast.place, fortMill.label);
  assert.doesNotMatch(first.outfit.explanation, /stylist was unavailable/);
  assert.equal(
    checked(await admin.from("vp_outfits").select("id").eq("owner_id", owner))
      .length,
    1,
  );
  const usage = checked(
    await admin
      .from("vp_ai_usage")
      .select("status,model")
      .eq("owner_id", owner),
  );
  assert.equal(
    usage.filter((r) => r.status === "completed").length,
    1,
    "One model call for concurrent automatic requests",
  );
  assert.equal((await api("daily-outfit", "POST", {})).id, first.outfit.id);
  console.log(
    "Verified automatic outfit, weekday, live forecast and concurrent visits.",
  );
  const current = first.outfit.vp_outfit_pieces;
  const different = garments.find(
    (g) =>
      g.category === "shoes" && !current.some((p) => p.garment_id === g.id),
  );
  await page
    .getByRole("button", { name: "Adjust outfit", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "Adjust today’s outfit" });
  await dialog
    .getByLabel("What would you like to change?")
    .fill(
      "Keep the top and trousers. Wear the " +
        different.name +
        " today for a walk in the park. Remember that I always prefer breathable shirts for walks. Always choose the " +
        different.name +
        " for my everyday outfits.",
    );
  await dialog.getByRole("button", { name: "Update outfit" }).click();
  await dialog.waitFor({ state: "hidden", timeout: 75000 });
  const updated = await workspace();
  assert.notEqual(updated.outfit.id, first.outfit.id);
  assert.match(updated.learnedStyle, /breathab/i);
  assert.match(updated.outfit.occasion, /walk|park/i);
  for (const category of ["top", "bottom"])
    assert.equal(
      updated.outfit.vp_outfit_pieces.find((p) => p.category === category)
        .garment_id,
      current.find((p) => p.category === category).garment_id,
    );
  assert.equal(
    updated.outfit.vp_outfit_pieces.find((p) => p.category === "shoes")
      .garment_id,
    different.id,
  );
  await api("outfits", "POST", {
    action: "adjust",
    day,
    outfit: updated.outfit.id,
    request_id: crypto.randomUUID(),
    prompt:
      "Just for today, wear the Test wool layer on the walk. Keep the rest.",
  });
  assert.equal((await workspace()).learnedStyle, updated.learnedStyle);
  const tomorrow = relativeDay(1);
  const job = checked(
    await admin.rpc("vp_claim_daily_outfit", {
      p_owner: owner,
      p_day: tomorrow,
      p_retry: false,
    }),
  );
  assert.equal(job.status, "queued");
  const dispatched = await fetch(
    new URL("/.netlify/functions/daily-outfit-background", origin),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticket: job.ticket }),
    },
  );
  assert.ok(dispatched.ok);
  await expect
    .poll(
      async () =>
        checked(
          await admin
            .from("vp_daily_outfits")
            .select("status")
            .eq("ticket", job.ticket)
            .single(),
        ).status,
      { timeout: 75000, intervals: [1600] },
    )
    .toBe("ready");
  const following = (await api("workspace?day=" + tomorrow)).outfit;
  assert.equal(
    following.vp_outfit_pieces.find((p) => p.category === "shoes").garment_id,
    different.id,
  );
  assert.equal(following.forecast.day, tomorrow);
  assert.doesNotMatch(following.explanation, /stylist was unavailable/);
  console.log(
    "Verified natural-language revisions, unchanged pieces and the next day's unattended outfit using the saved shoe preference.",
  );
  await page.reload();
  await page
    .getByRole("button", { name: "Image instructions", exact: true })
    .click();
  const instructions = page.getByRole("dialog", { name: "Image instructions" });
  const rule =
    "Always show me smiling. Choose a natural setting that suits the activity.";
  await instructions
    .getByLabel("What should future outfit previews show?")
    .fill(rule);
  await instructions
    .getByRole("button", { name: "Save instructions", exact: true })
    .click();
  await instructions.waitFor({ state: "hidden" });
  assert.equal((await workspace()).previewInstructions, rule);
  assert.equal(
    (
      await call("preview-instructions", "PUT", {
        previous: "",
        instructions: "Stale edit",
      })
    ).status,
    409,
  );
  await page.goto(new URL("/reference-photos", origin).href);
  await page
    .getByRole("heading", { name: "Reference photos", level: 1 })
    .waitFor();
  assert.equal(new URL(page.url()).pathname, "/settings/reference-photos");
  await page.getByRole("link", { name: "Image instructions" }).click();
  await page
    .getByRole("button", { name: "Image instructions", exact: true })
    .click();
  assert.equal(await instructions.getByRole("textbox").inputValue(), rule);
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  assert.deepEqual(
    audit.violations.map((v) => v.id),
    [],
  );
  await instructions.getByRole("button", { name: "Cancel" }).click();
  await page.goto(new URL("/settings", origin).href);
  await page
    .getByRole("link", { name: "Weather location", exact: true })
    .click();
  await page.getByRole("button", { name: "Change weather location" }).click();
  const location = page.getByRole("dialog", { name: "Weather location" });
  await location.getByLabel("City or ZIP code").fill("05401");
  await location.getByRole("button", { name: "Search locations" }).click();
  await location
    .getByLabel("Forecast location")
    .selectOption({ label: "Burlington, Vermont, US" });
  await location.getByRole("button", { name: "Save location" }).click();
  await location.waitFor({ state: "hidden" });
  assert.match(
    (await workspace()).forecastLocation.label,
    /Burlington, Vermont/,
  );
  await page.setViewportSize({ width: 1365, height: 860 });
  await page.getByRole("button", { name: "Settings menu" }).click();
  await page
    .getByRole("dialog", { name: "Settings menu" })
    .getByRole("link", { name: "Settings", exact: true })
    .click();
  await page
    .getByRole("link", { name: "Weather location", exact: true })
    .click();
  await page.getByRole("button", { name: "Change weather location" }).click();
  await location.getByLabel("City or ZIP code").fill("29715");
  await location.getByRole("button", { name: "Search locations" }).click();
  await location.getByRole("button", { name: "Save location" }).click();
  await location.waitFor({ state: "hidden" });
  await page.getByRole("link", { name: "All settings" }).click();
  await page.getByRole("link", { name: "Your style" }).click();
  await page.getByRole("button", { name: "Edit preferences" }).click();
  assert.equal(
    await page.getByLabel("Learned outfit preferences").inputValue(),
    updated.learnedStyle,
  );
  await page.getByLabel("Learned outfit preferences").fill("");
  await page.getByRole("button", { name: "Save preferences" }).click();
  await expect(page.getByLabel("Learned outfit preferences")).toHaveCount(0);
  assert.equal((await workspace()).learnedStyle, "");
  const historical = Array.from({ length: 13 }, (_, i) => ({
    id: crypto.randomUUID(),
    owner_id: owner,
    day: relativeDay(-1 - i),
    occasion: "History verification",
    explanation: "",
    source: "manual",
  }));
  checked(await admin.from("vp_outfits").insert(historical));
  const savedPieces = garments
    .slice(0, 3)
    .map(({ id, name, category }) => ({ id, name, category }));
  const piecesFor = (index) =>
    index === 12
      ? [
          ...savedPieces,
          {
            id: garments[4].id,
            name: garments[4].name,
            category: garments[4].category,
          },
        ]
      : savedPieces;
  checked(
    await admin.from("vp_outfit_pieces").insert(
      historical.flatMap((outfit, index) =>
        piecesFor(index).map((p) => ({
          owner_id: owner,
          outfit_id: outfit.id,
          garment_id: p.id,
          category: p.category,
        })),
      ),
    ),
  );
  checked(
    await admin.from("vp_wears").insert(
      historical.map((o, i) => ({
        outfit_id: o.id,
        owner_id: owner,
        day: o.day,
        feedback: "History entry " + (i + 1),
        pieces: piecesFor(i),
      })),
    ),
  );
  await page.goto(origin.origin + "/?tab=history");
  await page.getByRole("heading", { name: "History", level: 1 }).waitFor();
  await expect(page.locator("main .history-tile")).toHaveCount(12);
  await page.getByRole("button", { name: "Show older outfits" }).click();
  await expect(page.locator("main .history-tile")).toHaveCount(13);
  await expect(
    page.getByText("History entry 13", { exact: true }),
  ).toBeVisible();
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const layout = await page
      .locator("main .history-tile")
      .evaluateAll((tiles) => {
        const first = tiles[0];
        const media = first
          .querySelector(".history-thumbnail")
          .getBoundingClientRect();
        const copy = first
          .querySelector(".history-copy")
          .getBoundingClientRect();
        return {
          columns: tiles.filter(
            (tile) =>
              Math.abs(
                tile.getBoundingClientRect().top -
                  first.getBoundingClientRect().top,
              ) < 1,
          ).length,
          side: media.right <= copy.left,
          above: media.bottom <= copy.top + 1,
          overflow: document.documentElement.scrollWidth - innerWidth,
        };
      });
    assert.equal(layout.columns, width < 600 ? 1 : 4);
    assert.ok(width < 600 ? layout.side : layout.above);
    assert.ok(layout.overflow <= 1);
  }
  await page.locator("main .history-tile").last().click();
  await expect(
    page.getByText("History entry 13", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "What you wore" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("link", { name: "Wardrobe", exact: true }).click();
  const sort = page.getByLabel("Sort wardrobe");
  const titles = page.getByRole("list", { name: "Garments" }).locator("strong");
  for (const [order, indexes] of Object.entries({
    "worn-asc": [3, 4, 1, 0, 2],
    "worn-desc": [1, 0, 2, 4, 3],
    "rating-asc": [3, 2, 1, 0, 4],
    "rating-desc": [0, 1, 3, 2, 4],
    "name-desc": [4, 2, 0, 1, 3],
    "name-asc": [3, 1, 0, 2, 4],
  })) {
    await sort.selectOption(order);
    await expect(titles).toHaveText(
      indexes.map((index) => garments[index].name),
    );
  }
  await sort.selectOption("worn-asc");
  await page.reload();
  await expect(sort).toHaveValue("worn-asc");
  await page.getByLabel("Category", { exact: true }).selectOption("shoes");
  await expect(titles).toHaveText([garments[3].name, garments[2].name]);
  await page.getByLabel("Search wardrobe").fill("walking");
  await expect(titles).toHaveText([garments[2].name]);
  console.log(
    "Verified all six sort orders, filters, unrated and never-worn pieces and a wear older than the first history page.",
  );
  await page.getByRole("link", { name: "Stylist", exact: true }).click();
  await page.locator("#outfit-heading").waitFor();
  assert.equal(
    await page.getByRole("heading", { name: "Recently worn" }).count(),
    0,
  );
  console.log(
    "Verified Settings, the original reference photo bookmark and paginated wear history.",
  );
  if (process.argv.includes("--image")) {
    // Seed the owner's current preview and a reference under this account only.
    const currentOutfit = (await workspace()).outfit.id,
      ref = crypto.randomUUID();
    const picture = await sample("front");
    const original = owner + "/outfits/" + currentOutfit + "/fixture.png",
      reference = owner + "/references/" + ref + "/fixture.png";
    for (const object of [original, reference]) {
      checked(
        await admin.storage
          .from("vp-garments")
          .upload(object, picture, { contentType: "image/png" }),
      );
      objects.add(object);
    }
    checked(
      await admin.from("vp_reference_photos").insert({
        id: ref,
        owner_id: owner,
        label: "Verification photo",
        view_kind: "full_length",
        is_default: true,
        photo_path: reference,
      }),
    );
    checked(
      await admin
        .from("vp_outfits")
        .update({ preview_path: original })
        .eq("id", currentOutfit)
        .eq("owner_id", owner),
    );
    await page.reload();
    await page.getByRole("button", { name: "Refresh preview" }).waitFor();
    await page
      .getByRole("button", { name: "Image instructions", exact: true })
      .click();
    await instructions
      .getByRole("textbox")
      .fill("Use a plain white background and a warm smile.");
    await instructions
      .getByRole("button", { name: "Save and refresh preview" })
      .click();
    await instructions.waitFor({ state: "hidden" });
    await expect
      .poll(
        async () => {
          const { data } = await admin
            .from("vp_image_jobs")
            .select("status,message")
            .eq("owner_id", owner)
            .eq("outfit_id", currentOutfit)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (data?.status === "failed") throw Error(data.message);
          return data?.status;
        },
        { timeout: 270000, intervals: [2500] },
      )
      .toBe("completed");
    const result = await workspace();
    assert.equal(
      result.previewInstructions,
      "Use a plain white background and a warm smile.",
    );
    assert.ok(!new URL(result.outfit.preview_url).pathname.endsWith(original));
    assert.equal((await fetch(result.outfit.preview_url)).status, 200);
    await page.reload();
    const portrait = page.getByRole("img", {
      name: "Full-length AI preview of you wearing this outfit",
    });
    await portrait.evaluate((img) => img.decode());
    const pieces = page.getByRole("list", { name: "Outfit pieces" });
    for (const width of [390, 1365]) {
      await page.setViewportSize({ width, height: 844 });
      await page.evaluate(() => window.scrollTo(0, 0));
      const imageBox = await portrait.boundingBox(),
        details = await pieces.boundingBox();
      assert.ok(imageBox.y < 300, "Suggested illustration leads Today");
      assert.ok(
        width < 500
          ? details.y >= imageBox.y + imageBox.height
          : details.x >= imageBox.x + imageBox.width,
        "Pieces follow or sit next to the illustration",
      );
      if (process.env.VP_ARTIFACT_DIR) {
        await mkdir(process.env.VP_ARTIFACT_DIR, { recursive: true });
        await page.screenshot({
          path: join(
            process.env.VP_ARTIFACT_DIR,
            "illustrated-today-" + width + ".png",
          ),
        });
      }
    }
    await page
      .getByRole("button", { name: "Zoom outfit preview" })
      .press("Enter");
    const viewer = page.getByRole("dialog", {
      name: "AI-generated outfit preview",
    });
    await viewer.getByRole("button", { name: "Fit image" }).click();
    await page.keyboard.press("Escape");
    await viewer.waitFor({ state: "hidden" });
    console.log(
      "Verified a live image refresh, portrait-first phone and desktop layouts, and keyboard zoom.",
    );
    await api("outfits", "POST", {
      action: "wear",
      outfit: currentOutfit,
      day,
      feedback: "Illustrated history check",
    });
    checked(
      await admin
        .from("vp_garments")
        .update({ name: "Renamed linen shirt" })
        .eq("id", garments[0].id)
        .eq("owner_id", owner),
    );
    await page.goto(origin.origin + "/?tab=history");
    await page.getByRole("link", { name: /Illustrated history check/ }).click();
    const row = page
      .locator("main ol > li")
      .filter({ hasText: "Illustrated history check" });
    const savedIllustration = row.getByRole("img", {
      name: /AI illustration of the outfit worn/,
    });
    await savedIllustration.evaluate((img) => img.decode());
    assert.equal(
      new URL(await savedIllustration.getAttribute("src")).pathname,
      new URL(result.outfit.preview_url).pathname,
    );
    const logged = row.getByRole("list", { name: /Items worn on/ });
    for (const piece of result.outfit.vp_outfit_pieces)
      await logged
        .getByText(garments.find((g) => g.id === piece.garment_id).name, {
          exact: true,
        })
        .waitFor();
    if (process.argv.includes("--history-image")) {
      await page.getByRole("link", { name: "Back to History" }).click();
      await page.getByRole("button", { name: "Show older outfits" }).click();
      await page.getByRole("link", { name: /History entry 13/ }).click();
      const old = page
        .locator("main ol > li")
        .filter({ hasText: "History entry 13" });
      await old.getByRole("button", { name: "Create illustration" }).click();
      const edit = page.getByRole("dialog", {
        name: "Preview this outfit on you",
      });
      await edit.getByRole("button", { name: "Generate preview" }).click();
      const historicalImage = old.getByRole("img", {
        name: /AI illustration of the outfit worn/,
      });
      await historicalImage.waitFor({ timeout: 270000 });
      await historicalImage.evaluate((img) => img.decode());
    }
    console.log(
      "Verified a history entry's own illustration and original garment names.",
    );
  }
  if (process.argv.includes("--layers")) {
    const extra = [
      ["Test white Oxford", "top"],
      ["Test base undershirt", "underwear"],
      ["Test boxer shorts", "underwear"],
      ["Test merino socks", "socks"],
      ["Test vest", "layer"],
      ["Test overcoat", "layer"],
      ["Test watch", "accessory"],
      ["Test belt", "accessory"],
      ["Test umbrella", "other"],
    ].map(([name, category]) => ({
      id: crypto.randomUUID(),
      owner_id: owner,
      name,
      category,
    }));
    checked(await admin.from("vp_garments").insert(extra));
    const initial = [
      extra[1],
      extra[3],
      garments[0],
      garments[1],
      garments[2],
      extra[4],
      extra[6],
    ];
    await api("outfits", "POST", {
      action: "manual",
      day,
      occasion: "A cold walk",
      ids: initial.map((g) => g.id),
    });
    await page.goto(origin.origin);
    await page
      .getByRole("button", { name: "Adjust outfit", exact: true })
      .click();
    const editor = page.getByRole("dialog", { name: "Adjust today’s outfit" });
    const topName = (await workspace()).garments.find(
      (g) => g.id === garments[0].id,
    ).name;
    await editor
      .getByLabel("What would you like to change?")
      .fill(
        "Keep every current item. Add the Test white Oxford under the " +
          topName +
          ", the Test overcoat over the Test vest, and the Test belt alongside the Test watch. Also include the Test boxer shorts and Test umbrella.",
      );
    await editor.getByRole("button", { name: "Update outfit" }).click();
    await editor.waitFor({ state: "hidden", timeout: 75000 });
    const updated = await workspace();
    const expected = [
      ...initial,
      extra[0],
      extra[5],
      extra[7],
      extra[2],
      extra[8],
    ].map((g) => g.id);
    const saved = updated.outfit.vp_outfit_pieces.map((p) => p.garment_id);
    assert.deepEqual([...saved].sort(), [...expected].sort());
    assert.ok(
      saved.indexOf(extra[0].id) < saved.indexOf(garments[0].id),
      "White shirt underneath the top",
    );
    assert.ok(
      saved.indexOf(extra[4].id) < saved.indexOf(extra[5].id),
      "Vest underneath the coat",
    );
    const pieces = page.getByRole("list", { name: "Outfit pieces" });
    await expect(pieces.getByRole("listitem")).toHaveCount(expected.length);
    await page.getByRole("button", { name: "Wore this" }).click();
    await page.getByLabel("How did it feel?").fill("Complete layered outfit");
    await page.getByRole("button", { name: "Confirm wear" }).click();
    await page.getByText("Logged as worn", { exact: true }).waitFor();
    await page.goto(origin.origin + "/?tab=history");
    await page.getByRole("link", { name: /Complete layered outfit/ }).click();
    const worn = page
      .locator("main ol > li")
      .filter({ hasText: "Complete layered outfit" });
    const recorded = worn.getByRole("list", { name: /Items worn on/ });
    await expect(recorded.getByRole("listitem")).toHaveCount(expected.length);
    for (const id of expected)
      await recorded
        .getByText(updated.garments.find((g) => g.id === id).name, {
          exact: true,
        })
        .waitFor();
    const after = await workspace();
    assert.ok(
      expected.every(
        (id) => after.garments.find((g) => g.id === id).last_worn === day,
      ),
    );
    console.log(
      "Verified a 12-piece natural-language outfit, inner-to-outer order, all items on Today and History and each last-worn date.",
    );
  }
  const archive = checked(await admin.rpc("vp_export", { p_owner: owner }));
  assert.equal(archive.member.forecast_location.id, fortMill.id);
  assert.equal(
    archive.member.preview_instructions,
    (await workspace()).previewInstructions,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Verified image instruction persistence, conflict handling, editable weather location and editable style memory on " +
      origin.hostname +
      ".",
  );
} finally {
  await browser.close();
  if (owner) {
    const outfits = checked(
      await admin
        .from("vp_outfits")
        .select("preview_path")
        .eq("owner_id", owner),
    );
    for (const row of outfits)
      if (row.preview_path?.startsWith(owner + "/"))
        objects.add(row.preview_path);
    if (objects.size)
      checked(await admin.storage.from("vp-garments").remove([...objects]));
    checked(await admin.auth.admin.deleteUser(owner));
  }
}
