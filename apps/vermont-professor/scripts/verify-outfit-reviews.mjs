import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { sample } from "./verify-references.mjs";

// Exercise the published app on disposable accounts. --image also generates a real historical illustration.
const origin = new URL(
  process.env.VP_VERIFY_URL || "https://professor.a1design.app",
);
assert.ok(
  origin.protocol === "https:" &&
    /^(?:professor\.a1design\.app|[a-z0-9-]+--a1design-professor\.netlify\.app)$/.test(
      origin.hostname,
    ),
);
const auth = { auth: { autoRefreshToken: false, persistSession: false } };
const admin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  auth,
);
const accounts = [];
const paths = new Set();
function checked(r) {
  assert.ifError(r.error);
  return r.data;
}
async function account() {
  const email = "vp-review-" + crypto.randomUUID() + "@example.com",
    password = crypto.randomUUID() + "Aa5!";
  const id = checked(
    await admin.auth.admin.createUser({ email, password, email_confirm: true }),
  ).user.id;
  accounts.push(id);
  checked(await admin.from("vp_members").insert({ user_id: id }));
  const client = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY,
    auth,
  );
  const token = checked(
    await client.auth.signInWithPassword({ email, password }),
  ).session.access_token;
  return { id, email, password, token, client };
}
const browser = await chromium.launch({
  channel: process.env.VP_BROWSER_CHANNEL || "chrome",
});
const image = process.argv.includes("--image");
const zone = "America/New_York";
function date(offset) {
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: zone }).format(
    new Date(),
  );
  const d = new Date(today + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}
try {
  const owner = await account(),
    other = await account();
  const request = async (path, method = "GET", body, who = owner) =>
    fetch(new URL("/api/" + path, origin), {
      method,
      headers: {
        Authorization: "Bearer " + who.token,
        "Content-Type": "application/json",
        "X-Wardrobe-Time-Zone": zone,
      },
      body: body == null ? undefined : JSON.stringify(body),
    });
  async function api(...args) {
    const r = await request(...args),
      j = await r.json();
    assert.ok(r.ok, r.status + " " + (j.error || ""));
    return j;
  }
  const garments = [
    ["Campus shirt", "top"],
    ["Field trousers", "bottom"],
    ["Leather oxfords", "shoes"],
    ["Walking sneakers", "shoes"],
    ["Cotton socks", "socks"],
  ].map(([name, category]) => ({
    id: crypto.randomUUID(),
    owner_id: owner.id,
    name,
    category,
  }));
  checked(await admin.from("vp_garments").insert(garments));
  const [shirt, trousers, boots, sneakers, socks] = garments;
  const day = date(-1),
    ids = [shirt.id, trousers.id, boots.id, socks.id];
  const { id: outfit } = await api("outfits", "POST", {
    action: "manual",
    ids,
    day,
    occasion: "A walk across campus",
  });
  if (image) {
    const ref = crypto.randomUUID(),
      path = owner.id + "/references/" + ref + "/sample.png";
    checked(
      await admin.storage
        .from("vp-garments")
        .upload(path, await sample("front"), { contentType: "image/png" }),
    );
    paths.add(path);
    checked(
      await admin.from("vp_reference_photos").insert({
        id: ref,
        owner_id: owner.id,
        label: "Sample",
        view_kind: "full_length",
        photo_path: path,
        is_default: true,
      }),
    );
  }
  const getReviews = () => api("outfit-reviews?outfit=" + outfit);
  assert.deepEqual(
    await api("outfit-reviews?outfit=" + outfit, "GET", undefined, other),
    [],
  );
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    timezoneId: zone,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(new URL("/history", origin).href);
  await page.getByLabel("Email address").fill(owner.email);
  await page.getByLabel("Password").fill(owner.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("button", { name: "Verify an outfit" }).click();
  const dialog = page.getByRole("dialog", { name: "Verify an outfit" });
  await dialog.getByLabel("Outfit date").fill(day);
  await dialog.getByText("Wore it with changes", { exact: true }).click();
  const items = dialog.getByRole("combobox", {
    name: "Pieces you actually wore",
  });
  async function toggle(name, expected) {
    await items.fill(name);
    const opt = dialog
      .getByRole("listbox")
      .getByRole("option", { name, exact: true });
    assert.equal(await opt.getAttribute("aria-selected"), String(expected));
    await opt.click();
    await items.press("Escape");
  }
  await toggle(boots.name, true);
  await toggle(sneakers.name, false);
  await dialog
    .getByLabel("What changed?", { exact: true })
    .fill("Swapped oxfords for sneakers for the campus walk.");
  const feeling =
    "My feet felt comfortable in these sneakers and trousers together.";
  await dialog.getByLabel("How did you feel?").fill(feeling);
  await dialog.getByLabel("Add a note about a garment").selectOption(boots.id);
  const note =
    "Leather oxfords rub my heels when I walk. Avoid them for walks.";
  await dialog.getByLabel("Note for Leather oxfords").fill(note);
  await dialog
    .getByLabel("Add a note about a garment")
    .selectOption(sneakers.id);
  await dialog
    .getByLabel("Note for Walking sneakers")
    .fill("Always prefer these for long walks. Comfortable for miles.");
  assert.deepEqual(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze()
    ).violations.map((v) => v.id),
    [],
  );
  await dialog.getByRole("button", { name: "Save verification" }).click();
  await dialog.waitFor({ state: "hidden" });
  await page.getByRole("link", { name: /My feet felt comfortable/ }).click();
  await page.getByText(feeling, { exact: true }).waitFor();
  const row = page.locator("main ol > li").first();
  const actualItems = row.getByRole("list", { name: /Items worn on/ });
  await actualItems.getByText(sneakers.name, { exact: true }).waitFor();
  assert.equal(
    await actualItems.getByText(boots.name, { exact: true }).count(),
    0,
  );
  const getWs = () => api("workspace?day=" + day);
  let ws = await getWs();
  assert.equal(ws.outfit.id, outfit);
  assert.equal(ws.wears.length, 1);
  const variant = ws.wears[0].outfit_id;
  assert.notEqual(variant, outfit);
  assert.equal(ws.garments.find((g) => g.id === boots.id).last_worn, null);
  assert.equal(ws.garments.find((g) => g.id === sneakers.id).last_worn, day);
  assert.deepEqual(
    (await api("outfit-reviews?outfit=" + variant)).map((o) => o.id),
    [outfit],
  );
  if (image) {
    const portrait = row.getByRole("img", {
      name: /AI illustration of the outfit worn/,
    });
    await portrait.waitFor({ timeout: 270000 });
    await portrait.evaluate((el) => el.decode());
    const result = checked(
      await admin
        .from("vp_outfits")
        .select("preview_path")
        .eq("id", variant)
        .single(),
    );
    paths.add(result.preview_path);
    assert.ok(result.preview_path.includes("/" + variant + "/"));
    console.log("Verified automatic illustration of the actual combination.");
  }
  let [suggestion] = await getReviews();
  const review = suggestion.review;
  assert.equal(review.item_notes[boots.id], note);
  assert.deepEqual(
    await api("outfit-reviews?garment=" + boots.id, "GET", undefined, other),
    [],
  );
  let learning = checked(
    await admin.rpc("vp_style_review_context", {
      p_owner: owner.id,
      p_day: date(0),
    }),
  );
  assert.equal(learning.combinations[0].feeling, feeling);
  assert.ok(
    learning.garmentNotes.some((n) => n.id === boots.id && n.note === note),
  );
  const recommended = await api("outfits", "POST", {
    action: "suggest",
    day: date(1),
    occasion:
      "A long walk across campus. Follow my verified comfort feedback for walking shoes.",
  });
  const next = checked(
    await admin
      .from("vp_outfit_pieces")
      .select("garment_id")
      .eq("outfit_id", recommended.id),
  );
  assert.ok(next.some((p) => p.garment_id === sneakers.id));
  assert.ok(!next.some((p) => p.garment_id === boots.id));
  console.log(
    "Verified actual pieces, last-worn dates and use of specific comfort feedback in a future recommendation.",
  );
  const wearsOf = async (g) =>
    (await api("garment-care?id=" + g.id)).stats.total;
  assert.equal(await wearsOf(sneakers), 1);
  assert.equal(await wearsOf(boots), 0);
  const originalWear = ws.wears[0].id;
  const payload = {
    outfit,
    previous: review.version,
    request: crypto.randomUUID(),
    outcome: "as_suggested",
    ids: [],
    changes: "",
    feeling: "Wore the suggested outfit.",
    item_notes: {},
  };
  assert.equal(
    (await request("outfit-reviews", "PUT", payload, other)).status,
    409,
  );
  assert.equal(
    (await request("outfit-reviews", "PUT", { ...payload, previous: null }))
      .status,
    409,
  );
  assert.equal(
    (
      await request("outfit-reviews", "PUT", {
        ...payload,
        outcome: "changed",
        ids: [crypto.randomUUID()],
      })
    ).status,
    409,
  );
  await page.setViewportSize({ width: 1280, height: 840 });
  await page.getByRole("link", { name: "Wardrobe", exact: true }).click();
  await page.getByRole("button", { name: /Leather oxfords/ }).click();
  await page.getByRole("link", { name: "Edit garment", exact: true }).click();
  const form = page.getByRole("main");
  await form.getByRole("heading", { name: "Wear feedback" }).waitFor();
  await form.getByText(note, { exact: true }).waitFor();
  await form.getByText(/Left out/).waitFor();
  await form.getByRole("button", { name: "Cancel" }).click();
  await api("outfit-reviews", "PUT", payload);
  await api("outfit-reviews", "PUT", payload);
  ws = await getWs();
  assert.equal(ws.wears.length, 1);
  assert.equal(ws.wears[0].id, originalWear);
  assert.equal(await wearsOf(boots), 1);
  assert.equal(await wearsOf(sneakers), 0);
  assert.equal(ws.wears[0].outfit_id, outfit);
  assert.equal(ws.garments.find((g) => g.id === sneakers.id).last_worn, null);
  const archive = checked(await admin.rpc("vp_export", { p_owner: owner.id }));
  assert.equal(
    archive.outfits.find((o) => o.id === outfit).wear_review.version,
    payload.request,
  );
  await page.goto(origin.origin + "/?tab=history");
  await page.locator("main .history-tile").first().click();
  await page.getByRole("button", { name: "Edit verification" }).click();
  await dialog.getByText("Didn’t wear it", { exact: true }).click();
  await dialog.getByLabel("Why did you skip it?").fill("Plans changed.");
  await dialog.getByLabel("How did you feel?").fill("");
  await dialog.getByRole("button", { name: "Save verification" }).click();
  await dialog.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Skipped outfits" }).waitFor();
  ws = await getWs();
  assert.equal(ws.wears.length, 0);
  assert.equal(ws.garments.find((g) => g.id === boots.id).last_worn, null);
  assert.equal(await wearsOf(boots), 0);
  await page.getByRole("button", { name: "Edit verification" }).click();
  assert.equal(
    await dialog.getByLabel("Why did you skip it?").inputValue(),
    "Plans changed.",
  );
  learning = checked(
    await admin.rpc("vp_style_review_context", {
      p_owner: owner.id,
      p_day: date(0),
    }),
  );
  assert.equal(learning.combinations[0].outcome, "skipped");
  assert.equal(learning.garmentNotes.length, 0);
  assert.deepEqual(errors, []);
  console.log(
    "Verified edits, skips, per-garment details, duplicate submission, isolation, accessible forms and archive on",
    origin.hostname,
  );
} finally {
  await browser.close();
  for (const id of accounts) {
    // Keep files created by any active preview accounted for before removing its fixtures.
    for (let i = 0; i < 100; i++) {
      const busy = checked(
        await admin
          .from("vp_image_jobs")
          .select("id")
          .eq("owner_id", id)
          .in("status", ["queued", "running"]),
      );
      if (!busy.length) break;
      await new Promise((r) => setTimeout(r, 2200));
    }
    for (const row of checked(
      await admin.from("vp_outfits").select("preview_path").eq("owner_id", id),
    ))
      if (row.preview_path) paths.add(row.preview_path);
    const files = [...paths].filter((p) => p.startsWith(id + "/"));
    if (files.length)
      checked(await admin.storage.from("vp-garments").remove(files));
    checked(await admin.auth.admin.deleteUser(id));
  }
}
