import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { sample } from "./verify-references.mjs";
import { verifyMobileOutfitLayout } from "./verify-mobile-layout.mjs";
import { timeZoneAtHour } from "./verification-time.mjs";
const origin = new URL(
  process.env.VP_VERIFY_URL || "https://professor.a1design.app",
);
assert.ok(
  origin.protocol === "https:" &&
    /^(?:professor\.a1design\.app|[a-z0-9-]+--a1design-professor\.netlify\.app)$/.test(
      origin.hostname,
    ),
);
const checked = (r) => {
  assert.ifError(r.error);
  return r.data;
};
const auth = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  auth,
);
const user = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY,
  auth,
);
const stage = process.argv[2] || "context",
  image = process.argv.includes("--image"),
  zone = timeZoneAtHour(8);
const day = new Intl.DateTimeFormat("sv-SE", { timeZone: zone }).format(
  new Date(),
);
const email = "vp-edit-" + crypto.randomUUID() + "@example.com",
  password = crypto.randomUUID() + "Ea5!";
const browser = await chromium.launch({
  channel: process.env.VP_BROWSER_CHANNEL || "chrome",
});
let owner, token;
const objects = new Set();
const req = (route, method = "GET", body) =>
  fetch(new URL("/api/" + route, origin), {
    method,
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
      "X-Wardrobe-Time-Zone": zone,
    },
    body: body && JSON.stringify(body),
  });
async function api(...args) {
  const r = await req(...args),
    j = await r.json();
  assert.ok(r.ok, r.status + " " + (j.error || ""));
  return j;
}
const ws = () => api("workspace?day=" + day);
async function verifyMenuIcon(button, codePoint) {
  const matches = await button
    .locator(".a1-icon")
    .evaluate(async (icon, code) => {
      const family = getComputedStyle(icon).fontFamily;
      const font = "24px " + family;
      await document.fonts.load(font);
      const canvas = document.createElement("canvas");
      canvas.width = 96;
      canvas.height = 48;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.font = font;
      function draw(text) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillText(text, 4, 32);
        return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      }
      const actual = draw(icon.textContent.trim());
      const symbol = draw(String.fromCodePoint(code));
      return (
        symbol.some((v) => v !== 0) && symbol.every((v, i) => v === actual[i])
      );
    }, codePoint);
  assert.ok(
    matches,
    "The local icon font must paint the complete menu symbol.",
  );
}

try {
  owner = checked(
    await admin.auth.admin.createUser({ email, password, email_confirm: true }),
  ).user.id;
  checked(await admin.from("vp_members").insert({ user_id: owner }));
  token = checked(await user.auth.signInWithPassword({ email, password }))
    .session.access_token;
  const garments = [
    ["White Oxford shirt", "top", "white"],
    ["Pine green sweater", "top", "green"],
    ["Burgundy cable-knit sweater", "top", "burgundy"],
    ["Brown corduroy trousers", "bottom", "brown"],
    ["Leather boots", "shoes", "brown"],
    ["Cotton socks", "socks", "gray"],
    ["Black watch", "accessory", "black"],
    ["Tan hat", "hat", "tan"],
    ["Wool hat", "hat", "navy"],
    ["Chinos", "bottom", "olive"],
    ["Canvas shoes", "shoes", "white"],
    ["Base undershirt", "underwear", "white"],
    ["Rain coat", "layer", "tan"],
    ...(stage === "overlaps"
      ? [
          ["Brown leather belt", "accessory", "brown"],
          ["Woven navy belt", "accessory", "navy"],
        ]
      : []),
  ].map(([name, category, color]) => ({
    id: crypto.randomUUID(),
    owner_id: owner,
    name,
    category,
    color,
  }));
  checked(await admin.from("vp_garments").insert(garments));
  if (stage === "layout" || stage === "all") {
    const place = (await api("weather-location?q=29715")).places[0];
    await api("weather-location", "PUT", { id: place.id });
  }
  const ids = [11, 5, 0, 1, 3, 4, 6, 7].map((i) => garments[i].id);
  if (stage === "overlaps")
    ids.push(garments[10].id, garments[13].id, garments[14].id);
  const { id: base } = await api("outfits", "POST", {
    action: "manual",
    day,
    occasion: "Only for the first suggestion: an outdoor Christmas lunch.",
    ids,
  });
  if (stage === "controls" || stage === "stylist") {
    const ref = crypto.randomUUID(),
      source = owner + "/references/" + ref + "/front.png";
    const preview = owner + "/outfits/" + base + "/portrait.png";
    for (const path of [source, preview]) {
      checked(
        await admin.storage
          .from("vp-garments")
          .upload(path, await sample("front"), { contentType: "image/png" }),
      );
      objects.add(path);
    }
    checked(
      await admin.from("vp_reference_photos").insert({
        id: ref,
        owner_id: owner,
        label: "Full length",
        view_kind: "full_length",
        photo_path: source,
        is_default: true,
      }),
    );
    checked(
      await admin
        .from("vp_outfits")
        .update({ preview_path: preview })
        .eq("owner_id", owner)
        .eq("id", base),
    );
  }
  const context = await browser.newContext({
    viewport: { width: 1365, height: 900 },
    timezoneId: zone,
  });
  let page = await context.newPage();
  await page.goto(origin.origin);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("heading", { name: /Today’s outfit for/ }).waitFor();
  const adjust = page.getByRole("button", {
    name: "Adjust outfit",
    exact: true,
  });
  const dialog = page.getByRole("dialog", { name: "Adjust today’s outfit" });
  if (stage === "wishlist-image") {
    const item = await api("catalog-items", "POST", {
      action: "propose",
      name: "Indigo corduroy field jacket",
      category: "outerwear",
    });
    const list = async () =>
      (await api("catalog-items?list=wishlist")).items.find(
        (g) => g.id === item.id,
      );
    const jobs = async () =>
      checked(
        await admin
          .from("vp_image_jobs")
          .select("status,message")
          .eq("owner_id", owner)
          .eq("garment_id", item.id),
      );
    await expect
      .poll(async () => (await jobs()).length, { timeout: 10000 })
      .toBe(1);
    await page.goto(origin.origin + "/wishlist");
    const tile = page
      .locator(".wishlist-card")
      .filter({ hasText: "Indigo corduroy" });
    await expect(tile).toBeVisible({ timeout: 20000 });
    await expect
      .poll(
        async () => {
          const g = await list();
          if (g.generated_path) objects.add(g.generated_path);
          return g.generated_url ? "ready" : (await jobs())[0]?.status;
        },
        { timeout: 210000, intervals: [3000, 5000] },
      )
      .toBe("ready");
    await expect(tile.locator("img").first()).toBeVisible({ timeout: 20000 });
    await tile
      .locator("img")
      .first()
      .evaluate((img) => img.decode());
    await api("catalog-items", "POST", {
      action: "propose",
      name: "Indigo corduroy field jacket",
      category: "outerwear",
    });
    await page.reload();
    await expect(tile.locator("img").first()).toBeVisible();
    assert.equal((await jobs()).length, 1);
    console.log(
      "Verified a new Wishlist suggestion receives one illustration and displays it without a reload, including after a repeat request.",
    );
  }
  if (stage === "icons") {
    async function verifySegments(name, symbols) {
      const group = page.getByRole("radiogroup", { name });
      for (const width of [320, 390, 820, 1365]) {
        await page.setViewportSize({ width, height: 900 });
        await expect(group).toHaveClass(
          new RegExp("a1-segmented--" + (width <= 640 ? "sm" : "lg")),
        );
        for (const [label, code] of Object.entries(symbols)) {
          const radio = group.getByRole("radio", { name: label, exact: true });
          await expect(radio.locator(".a1-icon")).toBeVisible();
          await verifyMenuIcon(radio, code);
          const box = await radio.boundingBox();
          assert.ok(
            box.x >= 0 && box.x + box.width <= width + 1,
            label + " outside " + width,
          );
        }
      }
    }
    await verifySegments("Stylist view", {
      History: 0xe8b3,
      Today: 0xe8df,
      Tomorrow: 0xe878,
      Future: 0xe916,
      "Fit check": 0xf19e,
    });
    await page.goto(origin.origin + "/wishlist");
    await verifySegments("Wishlist view", {
      Wishlist: 0xe87e,
      Shopping: 0xf1cc,
    });
    await page.goto(origin.origin + "/wardrobe");
    await verifyMenuIcon(
      page.getByRole("button", { name: "Analyze wardrobe", exact: true }),
      0xe65f,
    );
    console.log(
      "Verified rendered Stylist, Wishlist, Shopping and analysis icons on mobile, tablet and desktop.",
    );
  }
  if (stage === "fit-live") {
    await page.getByRole("radio", { name: "Fit check" }).click();
    await page.getByLabel("Garment or outfit photo").setInputFiles({
      name: "example.png",
      mimeType: "image/png",
      buffer: Buffer.from(await (await sample("front")).arrayBuffer()),
    });
    const reply = page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/style-studio") &&
        r.request().method() === "POST",
      { timeout: 65000 },
    );
    await page.getByRole("button", { name: "Evaluate fit and style" }).click();
    const res = await reply;
    const result = await res.json();
    assert.ok(res.ok(), result.error);
    assert.ok(
      result.rating === null ||
        (Number.isInteger(result.rating) &&
          result.rating >= 1 &&
          result.rating <= 10),
    );
    await expect(
      page.getByRole("heading", {
        name:
          result.rating === null
            ? "Fit rating unavailable"
            : new RegExp("Fit rating.*" + result.rating + " out of 10"),
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("img", { name: "Fit check photo", exact: true }),
    ).toBeVisible();
    console.log(
      "Verified live Fit check with a synthetic image. Rating:",
      result.rating,
    );
  }
  if (stage === "analyzer") {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(origin.origin + "/wardrobe");
    await page.getByLabel("Search wardrobe").fill(garments[0].name);
    await page
      .getByRole("button", { name: "Analyze wardrobe", exact: true })
      .click();
    const review = page.getByRole("dialog", { name: "Analyze wardrobe" });
    await review
      .getByRole("textbox")
      .fill(
        "Suggest ways to update my business casual outfits. I need a navy blazer. Include it in the items to add, with a pairing from my wardrobe.",
      );
    const reply = page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/style-studio") &&
        r.request().method() === "POST",
      { timeout: 65000 },
    );
    await review
      .getByRole("button", { name: "Analyze wardrobe", exact: true })
      .click();
    const res = await reply;
    const advice = await res.json();
    assert.ok(res.ok(), advice.error);
    assert.equal(advice.wardrobeCount, garments.length);
    await expect(
      review.getByText(garments.length + " garments reviewed"),
    ).toBeVisible();
    await expect(
      review.getByRole("heading", { name: "Style changes to try" }),
    ).toBeVisible();
    assert.ok(advice.changes.length);
    for (const change of advice.changes)
      for (const piece of change.pieces) {
        assert.ok(
          garments.some((g) => g.id === piece.id && g.name === piece.name),
        );
        await expect(
          review.locator('a[href="/wardrobe/' + piece.id + '"]').first(),
        ).toHaveText(piece.name);
      }
    assert.ok(advice.items.length, JSON.stringify(advice));
    const add = review.getByRole("button", { name: "Add to wishlist" });
    await expect(add).toBeDisabled();
    await review.getByRole("checkbox").first().check();
    await expect(add).toBeEnabled();
    await review
      .getByRole("button", { name: "Close", exact: true })
      .last()
      .click();
    await expect(review).toHaveCount(0);
    console.log(
      "Verified live analysis of all owned items while filtered, links to owned pieces and opt-in wishlist suggestions.",
    );
  }
  if (stage === "discovery") {
    const records = Array.from({ length: 5 }, (_, i) => ({
      id: crypto.randomUUID(),
      owner_id: owner,
      day: new Date(Date.parse(day + "T12:00:00Z") - 86400000 * (i + 1))
        .toISOString()
        .slice(0, 10),
      occasion: "Conference " + (i + 1),
      explanation: "",
      source: "manual",
    }));
    checked(await admin.from("vp_outfits").insert(records));
    checked(
      await admin.from("vp_wears").insert(
        records.map((o, i) => ({
          outfit_id: o.id,
          owner_id: owner,
          day: o.day,
          feedback: "Seminar number " + (i + 1),
          pieces: garments
            .slice(0, 3)
            .map(({ id, name, category }) => ({ id, name, category })),
        })),
      ),
    );
    await page.goto(origin.origin);
    const group = page.getByRole("radiogroup", { name: "Stylist view" });
    const tab = (name) => group.getByRole("radio", { name, exact: true });
    await expect(tab("Today")).toHaveAttribute("aria-checked", "true");
    await expect(group.getByRole("radio").first()).toHaveAccessibleName(
      "History",
    );
    await tab("History").click();
    const tiles = page.locator("main .history-tile");
    await expect(tiles).toHaveCount(5, { timeout: 20000 });
    const trigger = page.getByRole("button", {
      name: "Search Professor",
      exact: true,
    });
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(trigger).toBeVisible();
      await expect(group).toHaveClass(
        new RegExp(width === 1440 ? "--lg" : "--sm"),
      );
      const layout = await tiles.evaluateAll((list) => {
        const first = list[0],
          media = first
            .querySelector(".history-thumbnail")
            .getBoundingClientRect(),
          copy = first.querySelector(".history-copy").getBoundingClientRect();
        const tabs = [
          ...document.querySelectorAll(
            '[aria-label="Stylist view"] [role="radio"]',
          ),
        ];
        return {
          columns: list.filter((tile) => tile.offsetTop === first.offsetTop)
            .length,
          side: media.right <= copy.left,
          above: media.bottom <= copy.top + 1,
          overflow: document.documentElement.scrollWidth - innerWidth,
          buttons: tabs.map((tab) => [
            tab.getAttribute("aria-label") || tab.textContent,
            Math.round(tab.getBoundingClientRect().right),
          ]),
        };
      });

      assert.equal(layout.columns, width === 1440 ? 4 : 1);
      assert.ok(width === 1440 ? layout.above : layout.side);
      assert.ok(layout.overflow <= 1);
    }
    await trigger.click();
    const input = page.getByLabel("Search the app", { exact: true });
    await expect(input).toBeFocused();
    await input.fill("Oxford shirt");
    const results = page.getByRole("dialog", { name: "Search Professor" });
    await expect(
      results.getByRole("link", { name: /Wardrobe.*Oxford shirt/ }),
    ).toBeVisible();
    await expect(results.getByRole("alert")).toHaveCount(0);
    await input.fill("seminar number 4");
    await results.getByRole("link", { name: /Seminar number 4/ }).click();
    await expect(page).toHaveURL(origin.origin + "/history/" + records[3].day);
    await expect(
      page.getByRole("list", { name: /Items worn on/ }),
    ).toBeVisible();
    await expect(page.locator('a[href*="chatgpt.com"]')).toHaveCount(0);
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Verify outfit", exact: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Back to History" }).click();
    await expect(tab("History")).toHaveAttribute("aria-checked", "true");
    await page
      .getByRole("button", { name: "Search Professor", exact: true })
      .waitFor();
    await page.keyboard.press("ControlOrMeta+k");
    await input.fill("weather location");
    await expect(
      results.getByRole("link", { name: /Weather location/ }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await page.goto(origin.origin + "/wardrobe/" + garments[0].id + "/edit");
    const condition = page.getByLabel("Condition", { exact: true });
    assert.equal(await condition.evaluate((el) => el.tagName), "SELECT");
    await condition.selectOption({ label: "Excellent" });
    await page
      .getByRole("button", { name: "Save garment", exact: true })
      .click();
    await expect(page).not.toHaveURL(
      origin.origin + "/wardrobe/" + garments[0].id + "/edit",
    );
    await page.goto(origin.origin + "/wardrobe/" + garments[0].id);
    await page.reload();
    await expect(
      page.getByText("Excellent", { exact: true }).first(),
    ).toBeVisible();
    const afternoon = await browser.newContext({
      timezoneId: timeZoneAtHour(15),
      storageState: await context.storageState(),
    });
    const later = await afternoon.newPage();
    await later.goto(origin.origin);
    await expect(
      later.getByRole("radio", { name: "Tomorrow" }),
    ).toHaveAttribute("aria-checked", "true");
    await afternoon.close();
    console.log(
      "Verified mobile and desktop History, four columns, deep links, app search, condition persistence and both automatic Stylist defaults.",
    );
  }
  if (stage === "brand") {
    const target = garments[0];
    checked(
      await admin
        .from("vp_garments")
        .update({ brand: "Brooks Brothers" })
        .eq("owner_id", owner)
        .eq("id", target.id),
    );
    checked(
      await admin
        .from("vp_garments")
        .update({ brand: "Carolina" })
        .eq("owner_id", owner)
        .eq("id", garments[1].id),
    );
    const edit = origin.origin + "/wardrobe/" + target.id + "/edit";
    await page.goto(edit);
    const brand = page.getByRole("combobox", { name: "Brand", exact: true });
    await expect(brand).toHaveValue("Brooks Brothers");
    await brand.click();
    await expect(brand).toHaveValue("Brooks Brothers", { timeout: 1500 });
    await brand.press("End");
    await brand.pressSequentially(" Vintage");
    await expect(brand).toHaveValue("Brooks Brothers Vintage");
    await brand.press("ControlOrMeta+A");
    await brand.pressSequentially("Caro");
    await expect(brand).toHaveValue("Caro");
    assert.ok(
      await brand.evaluate(
        (el, name) => Array.from(el.list.options).some((o) => o.value === name),
        "Carolina",
      ),
    );
    await brand.fill("Carolina");
    await expect(brand).toHaveValue("Carolina");
    await brand.click();
    await brand.press("ControlOrMeta+A");
    await brand.pressSequentially("Green Mill");
    await brand.press("Tab");
    await expect(brand).toHaveValue("Green Mill");
    await page
      .getByRole("button", { name: "Save garment", exact: true })
      .click();
    await expect(page).not.toHaveURL(edit);
    await page.goto(edit);
    await expect(brand).toHaveValue("Green Mill");
    console.log(
      "Verified brand editing one keystroke at a time, filtered existing brands, custom text on blur, and the saved value after reopening.",
    );
  }
  if (stage === "history-search") {
    const store = admin.storage.from("vp-history-imports");
    const file = owner + "/outfits.json";
    checked(
      await store.upload(
        file,
        JSON.stringify([
          {
            title: "Black tie preview",
            day,
            conversation: crypto.randomUUID(),
            kind: "plan",
            pieces: ["Wool tuxedo", "Silk tie"],
            note: "Wedding dinner by the lake.",
          },
        ]),
        { contentType: "application/json" },
      ),
    );
    try {
      await page.goto(origin.origin + "/wardrobe");
      await page
        .getByRole("button", { name: "Search Professor", exact: true })
        .waitFor();
      await page
        .getByRole("button", { name: "Search Professor", exact: true })
        .waitFor();
      await page.keyboard.press("ControlOrMeta+k");
      const dialog = page.getByRole("dialog", { name: "Search Professor" });
      const input = dialog.getByLabel("Search the app");
      await expect(input).toBeFocused();
      await input.fill("wedding dinner");
      await expect(
        dialog.getByRole("status").filter({ hasText: "1 result" }),
      ).toBeVisible({ timeout: 30000 });
      await expect(dialog.getByRole("alert")).toHaveCount(0);
      await input.press("Enter");
      await expect(
        page.getByRole("heading", { name: "Black tie preview" }),
      ).toBeVisible({ timeout: 20000 });
      await expect(page.getByText("Silk tie", { exact: true })).toBeVisible();
      await expect(page.locator('a[href*="chatgpt.com"]')).toHaveCount(0);
      console.log(
        "Verified keyboard focus, cross-page outfit search and imported details without conversation links.",
      );
    } finally {
      checked(await store.remove([file]));
    }
  }
  if (stage === "plan-edits") {
    const date = new Date(day + "T12:00:00Z");
    date.setUTCDate(date.getUTCDate() + 9);
    const original = {
      id: crypto.randomUUID(),
      day: date.toISOString().slice(0, 10),
      occasion: "Garden party",
      ids: [garments[0].id, garments[3].id, garments[4].id],
      additions: ["Linen scarf"],
      additionCategories: { "Linen scarf": "accessory" },
      reason: "Light layers.",
      createdAt: new Date().toISOString(),
    };
    const store = admin.storage.from("vp-history-imports");
    const records = [owner + "/plans/" + original.id + ".json"];
    checked(
      await store.upload(records[0], JSON.stringify(original), {
        contentType: "application/json",
      }),
    );
    try {
      await page.route("**/api/plan-previews*", async (route) =>
        route.fulfill({
          json: {
            url:
              "data:image/png;base64," +
              Buffer.from(await (await sample("front")).arrayBuffer()).toString(
                "base64",
              ),
          },
        }),
      );
      page.on("response", async (response) => {
        if (
          response.url().endsWith("/api/style-studio") &&
          response.request().method() === "POST"
        ) {
          const row = await response.json();
          if (row.suggestion)
            records.push(owner + "/plan-ideas/" + row.id + ".json");
          if (!response.ok()) console.log(response.status(), row.error);
        }
      });
      await page.getByRole("radio", { name: "Future" }).click();
      const pieces = page.getByRole("list", { name: "Planned outfit pieces" });
      const history = page.getByRole("region", { name: "Plan history" });
      const another = page.getByRole("button", { name: "Plan another outfit" });
      await expect(pieces.getByRole("listitem")).toHaveCount(4);
      await expect(another).toHaveText("Plan another outfit");
      await adjust.click();
      const edit = page.getByRole("dialog", { name: "Adjust planned outfit" });
      await edit.getByRole("tab", { name: "Choose pieces" }).click();
      await expect(
        edit.getByRole("button", { name: "Update plan" }),
      ).toBeVisible();
      await edit.getByRole("button", { name: "Cancel" }).click();
      await page
        .getByRole("button", { name: "Alternates", exact: true })
        .click();
      const compare = page.getByRole("dialog", { name: "Alternate items" });
      await compare.getByRole("radio", { name: /Canvas shoes/ }).press("Space");
      await compare.getByRole("button", { name: "Apply changes" }).click();
      await expect(pieces.getByText(garments[10].name)).toBeVisible({
        timeout: 20000,
      });
      await expect(page.getByLabel("Planned date")).toHaveValue(original.day);
      await expect(
        history.getByRole("heading", { name: original.occasion }),
      ).toHaveCount(2);
      await page.setViewportSize({ width: 320, height: 800 });
      const title = page.getByRole("heading", { name: "Outfit planner" });
      await expect(another.locator(".a1-icon")).toBeVisible();
      const t = await title.boundingBox(),
        a = await another.boundingBox();
      assert.ok(
        a.x >= t.x + t.width && a.y < t.y + t.height && t.y < a.y + a.height,
      );
      await page
        .getByRole("button", { name: "Outfit options", exact: true })
        .click();
      await expect(
        page.getByRole("button", { name: "New outfit", exact: true }),
      ).toBeVisible();
      await adjust.click();
      await edit.getByRole("button", { name: "Cancel" }).click();
      const label = "More actions for Linen scarf";
      await pieces.getByRole("button", { name: label }).click();
      await page
        .getByRole("dialog", { name: label })
        .getByRole("button", { name: "Remove", exact: true })
        .click();
      await expect(pieces.getByRole("listitem")).toHaveCount(3, {
        timeout: 20000,
      });
      await page.reload();
      await expect(pieces.getByRole("listitem"))
        .toHaveCount(3, { timeout: 25000 })
        .catch(async (e) => {
          console.log(
            page.url(),
            (await page.locator("main").innerText()).slice(0, 580),
          );
          throw e;
        });
      await history
        .getByRole("button", { name: /View plan/ })
        .last()
        .click();
      await expect(pieces.getByText(garments[4].name)).toBeVisible();
      await expect(pieces.getByText("Linen scarf")).toBeVisible();
      await another.click();
      await expect(page.getByLabel("What are you planning?")).toBeVisible();
      assert.equal((await ws()).outfit.id, base);
      console.log(
        "Verified Future desktop and phone controls, replacements, removal, plan history and daily outfit isolation.",
      );
    } finally {
      checked(await store.remove(records));
    }
  }
  if (stage === "studio" || stage === "fit") {
    async function checkSplit() {
      for (const width of [320, 390, 820, 1365]) {
        await page.setViewportSize({ width, height: 900 });
        await expect(
          page.getByRole("radiogroup", { name: "Stylist view" }),
        ).toHaveClass(
          new RegExp("a1-segmented--" + (width <= 640 ? "sm" : "lg")),
        );
        const boxes = await page
          .locator(".stylist-split-layout:visible > :visible")
          .evaluateAll((els) =>
            els.map((el) => {
              const r = el.getBoundingClientRect();
              return { x: r.x, y: r.y, w: r.width, b: r.bottom };
            }),
          );
        assert.equal(boxes.length, 2, JSON.stringify(boxes));
        const [left, right] = boxes;
        if (width <= 390) {
          assert.ok(left.b <= right.y + 1);
          assert.ok(Math.abs(left.w - right.w) < 2);
        } else {
          assert.ok(Math.abs(left.y - right.y) <= 1);
          assert.ok(Math.abs(left.w / (left.w + right.w) - 0.4) < 0.01);
        }
        const overflow = await page.evaluate(() =>
          [...document.querySelectorAll("main *")]
            .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
            .slice(0, 8)
            .map((el) => [
              el.tagName,
              el.className,
              el.getBoundingClientRect().right,
            ]),
        );
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          width + "px " + JSON.stringify(overflow),
        );
      }
    }
    await page.getByRole("radio", { name: "Fit check" }).click();
    const upload = page.getByLabel("Garment or outfit photo");
    await expect(
      upload.locator('xpath=ancestor::*[contains(@class,"a1-card")][1]'),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "No fit assessment yet" }),
    ).toBeVisible();
    await checkSplit();
    let releaseFit;
    const fitWait = new Promise((resolve) => (releaseFit = resolve));
    const future = new Date(day + "T12:00:00Z");
    future.setUTCDate(future.getUTCDate() + 7);
    const example = {
      day: future.toISOString().slice(0, 10),
      occasion: "Outdoor graduation",
      reason: "A warm layer for the evening.",
      ids: [garments[0].id, garments[1].id, garments[3].id, garments[4].id],
      additions: ["Linen scarf"],
      additionCategories: { "Linen scarf": "accessory" },
    };
    await page.route("**/api/style-studio", async (route) => {
      const body = route.request().postData() ?? "";
      if (body.includes('name="mode"') && body.includes("\r\nfit\r\n")) {
        await fitWait;
        await route.fulfill({
          json: {
            rating: 8,
            works: "The shoulder seams sit evenly.",
            adjustment: "Try the Pine green sweater.",
            swapId: garments[1].id,
            uncertainty: "Check the sleeves while moving.",
          },
        });
      } else if (
        body.includes('name="mode"') &&
        body.includes("\r\nplan\r\n")
      ) {
        const idea = {
          ...example,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        };
        checked(
          await admin.storage
            .from("vp-history-imports")
            .upload(
              owner + "/plan-ideas/" + idea.id + ".json",
              JSON.stringify(idea),
              { contentType: "application/json" },
            ),
        );
        await route.fulfill({ json: { ...idea, suggestion: true } });
      } else await route.continue();
    });
    await upload.setInputFiles({
      name: "fit.png",
      mimeType: "image/png",
      buffer: Buffer.from(await (await sample("front")).arrayBuffer()),
    });
    const notes = page.getByLabel("What would you like feedback on?");
    await notes.fill("How do the shoulders fit?");
    await page.getByRole("button", { name: "Evaluate fit and style" }).click();
    await expect(
      page.getByRole("heading", { name: "Evaluating your photo" }),
    ).toBeVisible();
    await expect(upload).toBeHidden();
    releaseFit();
    const assessment = page.getByRole("region", { name: "Fit assessment" });
    await expect(
      assessment.getByText("The shoulder seams sit evenly."),
    ).toBeVisible();
    await expect(
      assessment.getByRole("link", { name: "Pine green sweater" }),
    ).toHaveAttribute("href", "/wardrobe/" + garments[1].id);
    await expect(
      assessment.getByRole("heading", { name: /Fit rating.*8 out of 10/ }),
    ).toBeVisible();
    const checkedPhoto = assessment.getByRole("img", {
      name: "Fit check photo",
      exact: true,
    });
    await expect(checkedPhoto).toBeVisible();
    const photoUrl = await checkedPhoto.getAttribute("src");
    assert.match(photoUrl, /^blob:/);
    await checkedPhoto.evaluate((el) => el.decode());
    await checkSplit();
    const zoomFit = assessment.getByRole("button", {
      name: "Zoom fit check photo",
    });
    await verifyMenuIcon(zoomFit, 0xe8ff);
    await zoomFit.click();
    const zoomDialog = page.getByRole("dialog", { name: "Fit check photo" });
    await expect(zoomDialog.getByRole("img")).toHaveAttribute("src", photoUrl);
    await zoomDialog.getByRole("button", { name: "Close preview" }).click();
    await assessment.getByRole("button", { name: "Redo fit check" }).click();
    await expect(upload).toBeFocused();
    await expect(checkedPhoto).toHaveCount(0);
    await expect
      .poll(() =>
        page.evaluate(
          (url) =>
            fetch(url).then(
              () => false,
              () => true,
            ),
          photoUrl,
        ),
      )
      .toBe(true);
    await expect(notes).toHaveValue("How do the shoulders fit?");
    assert.equal(await upload.evaluate((el) => el.files[0].name), "fit.png");
    if (stage === "fit") {
      console.log(
        "Verified the photo submitted to Fit check, rating, zoom, garment link, 40/60 layout, mobile stacking, redo and photo URL cleanup.",
      );
    } else {
      await page.getByRole("radio", { name: "Future" }).click();
      await expect(
        page.getByRole("heading", { name: "No outfit planned yet" }),
      ).toBeVisible();
      await checkSplit();
      await page
        .getByLabel("What are you planning?")
        .fill("Outdoor graduation next week");
      const previewRequest = page.waitForRequest(
        (req) =>
          req.url().endsWith("/api/plan-previews") && req.method() === "POST",
      );
      await page.getByRole("button", { name: "Suggest an outfit" }).click();
      const id = (await previewRequest).postDataJSON().id;
      objects.add(owner + "/plan-previews/" + id + ".jpg");
      const list = page.getByRole("list", { name: "Planned outfit pieces" });
      await expect(list.getByRole("listitem")).toHaveCount(5);
      for (const item of [garments[0], garments[1], garments[3], garments[4]])
        await expect(
          list.getByRole("link", { name: item.name }),
        ).toHaveAttribute("href", "/wardrobe/" + item.id);
      await expect(list.getByText("Linen scarf")).toBeVisible();
      await expect(list.getByText(/Suggested addition/)).toBeVisible();
      await checkSplit();
      const history = page.getByRole("region", { name: "Plan history" });
      await expect(history.getByRole("time").first()).toHaveAttribute(
        "datetime",
        example.day,
      );
      await page.reload();
      await expect(page.getByLabel("Planned date")).toHaveValue(example.day);
      await expect(list.getByRole("listitem")).toHaveCount(5);
      await expect(
        history.getByRole("heading", { name: example.occasion }),
      ).toHaveCount(1);
      const artwork = page
        .getByRole("region", { name: "Planned outfit illustration" })
        .getByRole("img", { name: /Illustration of the planned outfit/ });
      await expect
        .poll(
          async () => {
            const state = await api("plan-previews?id=" + id);
            if (state.job?.status === "failed") return state.job.message;
            return state.url ? "ready" : state.job?.status;
          },
          { timeout: 250000, intervals: [2000, 3000, 5000] },
        )
        .toBe("ready");
      await expect(artwork).toBeVisible({ timeout: 15000 });
      await expect
        .poll(() => artwork.evaluate((img) => img.naturalWidth))
        .toBeGreaterThan(500);
      await checkSplit();
      await page.getByRole("button", { name: "Zoom outfit preview" }).click();
      await expect(
        page.getByRole("dialog", { name: "AI-generated outfit preview" }),
      ).toBeVisible();
      await page.getByRole("button", { name: "Close preview" }).click();
      await page.reload();
      await expect(artwork).toBeVisible({ timeout: 16000 });
      await expect(list.getByRole("listitem")).toHaveCount(5);
      await page
        .getByRole("button", { name: "Save plan", exact: true })
        .click();
      await expect(
        page.getByText("Plan saved.", { exact: true }),
      ).toBeVisible();
      await expect(
        history.getByRole("heading", { name: example.occasion }),
      ).toHaveCount(1);
      await page.getByRole("button", { name: "Plan another outfit" }).click();
      await expect(
        page.getByRole("heading", { name: "No outfit planned yet" }),
      ).toBeVisible();
      await page
        .getByRole("button", { name: "View plan for Outdoor graduation" })
        .click();
      await expect(artwork).toBeVisible();
      assert.equal(
        checked(
          await admin
            .from("vp_image_jobs")
            .select("id")
            .eq("owner_id", owner)
            .eq("plan_id", id),
        ).length,
        1,
      );
      checked(
        await admin.storage
          .from("vp-history-imports")
          .remove([
            owner + "/plans/" + id + ".json",
            owner + "/plan-ideas/" + id + ".json",
          ]),
      );
      console.log(
        "Verified 40/60 and mobile layouts, fit results and redo, every owned and suggested plan piece, automatic real illustration, zoom and reuse after saving and reopening.",
      );
    }
  }
  if (stage === "cache") {
    const tomorrow = (await api("workspace?day=tomorrow")).day;
    await api("outfits", "POST", {
      action: "manual",
      day: tomorrow,
      ids: [garments[2].id, garments[9].id, garments[10].id],
    });
    const home = () => page.getByRole("link", { name: "Stylist", exact: true });
    const wardrobe = () =>
      page.getByRole("link", { name: "Wardrobe", exact: true });
    const headline = page.locator(
      "#outfit-heading time[datetime='" + day + "']",
    );
    const pieces = page.getByRole("list", { name: "Outfit pieces" });
    const timeOrigin = await page.evaluate(() => performance.timeOrigin);
    async function trackLoading() {
      await page.evaluate(() => {
        window.seenLoaders = [];
        window.loaderObserver?.disconnect();
        window.loaderObserver = new MutationObserver((records) => {
          for (const record of records)
            for (const n of record.addedNodes) {
              if (n instanceof Element)
                for (const h of [
                  n,
                  ...n.querySelectorAll(".a1-message-empty__title"),
                ]) {
                  if (
                    h.matches(".a1-message-empty__title") &&
                    /Opening Vermont Professor|Opening your wardrobe|Loading your outfit/.test(
                      h.textContent,
                    )
                  )
                    window.seenLoaders.push(h.textContent);
                }
            }
        });
        window.loaderObserver.observe(document.body, {
          childList: true,
          subtree: true,
        });
      });
    }
    const calls = [];
    page.on("request", (r) => {
      if (new URL(r.url()).pathname === "/api/workspace") calls.push(r.url());
    });
    for (const width of [1365, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await wardrobe().click();
      await expect(
        page.getByRole("heading", { name: "Wardrobe", exact: true, level: 1 }),
      ).toBeVisible();
      await trackLoading();
      await home().click();
      await expect(headline).toBeVisible();
      await expect(pieces.getByRole("listitem")).toHaveCount(ids.length);
      await home().click();
      await expect(headline).toBeVisible();
      assert.equal(
        await page.evaluate(() => performance.timeOrigin),
        timeOrigin,
      );
      assert.deepEqual(await page.evaluate(() => window.seenLoaders), []);
    }
    assert.equal(calls.length, 0, "Warm navigation reuses the wardrobe");
    await page.getByRole("radio", { name: "Tomorrow", exact: true }).click();
    await expect(
      page.locator("#outfit-heading time[datetime='" + tomorrow + "']"),
    ).toBeVisible();
    calls.length = 0;
    await page.getByRole("radio", { name: "Today", exact: true }).click();
    await expect(headline).toBeVisible();
    assert.equal(calls.length, 0);
    await page.setViewportSize({ width: 1365, height: 900 });
    await wardrobe().click();
    await expect(
      page.getByRole("heading", { name: "Wardrobe", exact: true, level: 1 }),
    ).toBeVisible();
    await api("outfits", "POST", {
      action: "manual",
      day,
      ids: [garments[2].id, garments[9].id, garments[10].id],
    });
    await page.clock.setFixedTime(new Date(Date.now() + 75000));
    let unblock;
    const gate = new Promise((r) => {
      unblock = r;
    });
    await page.route(
      (u) => u.pathname === "/api/workspace",
      async (r) => {
        await gate;
        await r.continue();
      },
      { times: 1 },
    );
    const request = page.waitForRequest(
      (r) => new URL(r.url()).pathname === "/api/workspace",
    );
    await trackLoading();
    try {
      await home().click();
      await request;
      await expect(headline).toBeVisible();
      await expect(pieces.getByRole("listitem")).toHaveCount(ids.length);
    } finally {
      unblock();
    }
    await expect(pieces.getByRole("listitem")).toHaveCount(3);
    assert.deepEqual(await page.evaluate(() => window.seenLoaders), []);
    await page.getByRole("button", { name: "Settings menu" }).click();
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Sign in", exact: true }),
    ).toBeVisible();
    await expect(headline).toHaveCount(0);
    const secondEmail = "vp-cache-" + crypto.randomUUID() + "@example.com";
    const second = checked(
      await admin.auth.admin.createUser({
        email: secondEmail,
        password,
        email_confirm: true,
      }),
    ).user.id;
    try {
      checked(await admin.from("vp_members").insert({ user_id: second }));
      let allow;
      const hold = new Promise((resolve) => {
        allow = resolve;
      });
      await page.route(
        (u) => u.pathname === "/api/workspace",
        async (route) => {
          await hold;
          await route.continue();
        },
        { times: 1 },
      );
      const loadingSecond = page.waitForRequest(
        (r) => new URL(r.url()).pathname === "/api/workspace",
      );
      await page.getByLabel("Email address").fill(secondEmail);
      await page.getByLabel("Password").fill(password);
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      try {
        await loadingSecond;
        await expect(
          page.getByRole("heading", {
            name: "Opening your wardrobe",
            exact: true,
          }),
        ).toBeVisible();
        await expect(pieces).toHaveCount(0);
      } finally {
        allow();
      }
      await wardrobe().click();
      await expect(page.getByText(/0 pieces · 0 available/)).toBeVisible();
      await expect(
        page.getByText(garments[2].name, { exact: true }),
      ).toHaveCount(0);
    } finally {
      checked(await admin.auth.admin.deleteUser(second));
    }
    console.log(
      "Verified desktop and mobile Stylist returns without a document reload, loading message or duplicate workspace request. A stale outfit stayed visible until its updated pieces arrived.",
    );
  }
  if (stage === "wardrobe-preview") {
    const form = new FormData();
    form.set("name", "Navy crewneck with a ribbed collar");
    form.set("category", "top");
    form.set("color", "Navy");
    form.set("available", "true");
    form.set("photo", await sample("sweater"), "sweater.png");
    const saved = await context.request.post(origin.origin + "/api/garments", {
      headers: { Authorization: "Bearer " + token },
      multipart: form,
    });
    assert.equal(saved.status(), 200);
    const { id } = await saved.json();
    const current = async () => (await ws()).garments.find((g) => g.id === id);
    const initial = await current();
    objects.add(initial.photo_path);
    const jobs = async () =>
      checked(
        await admin
          .from("vp_image_jobs")
          .select("id,status,message")
          .eq("owner_id", owner)
          .eq("garment_id", id),
      );
    const [job] = await jobs();
    assert.ok(job, "A wardrobe save automatically queued a preview");
    objects.add(owner + "/" + id + "/generated/" + job.id + ".jpg");
    await page.goto(origin.origin + "/wardrobe");
    await page.getByLabel("Search wardrobe").fill(initial.name);
    const card = page
      .locator(".wardrobe-card-slot")
      .filter({ hasText: initial.name });
    await expect(card).toBeVisible({ timeout: 16000 });
    await expect
      .poll(
        async () => {
          const [latest] = await jobs();
          return latest.status === "failed" ? latest.message : latest.status;
        },
        { timeout: 240000, intervals: [2500, 4000] },
      )
      .toBe("completed");
    const finished = await current();
    objects.add(finished.generated_path);
    assert.equal(finished.photo_path, initial.photo_path);
    assert.ok(finished.generated_url && finished.photo_url);
    await expect(card.getByText("Creating preview…")).toHaveCount(0, {
      timeout: 20000,
    });
    await card.getByText(finished.name, { exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Suggest illustration edits" }),
    ).toBeVisible();
    await page.goto(origin.origin + "/wardrobe/" + id);
    await page
      .getByRole("button", { name: "View illustration of " + finished.name })
      .click();
    await expect
      .poll(() =>
        page
          .locator(".garment-gallery-lead img")
          .evaluate((img) => img.naturalWidth),
      )
      .toBeGreaterThan(500);
    await page
      .getByRole("button", { name: "View photo 1 of " + finished.name })
      .click();
    assert.equal((await jobs()).length, 1);
    console.log(
      "Verified one automatic wardrobe preview, live status refresh, original cover, full-size generated image, illustration editing and no extra job on reopening.",
    );
  }
  if (stage === "stylist") {
    const tomorrow = await api("workspace?day=tomorrow");
    assert.notEqual(tomorrow.day, day);
    const nextIds = [garments[2].id, garments[9].id, garments[10].id];
    await api("outfits", "POST", {
      action: "manual",
      day: tomorrow.day,
      ids: nextIds,
    });
    let tabs = page.getByRole("radiogroup", { name: "Stylist view" });
    const tab = (name) => tabs.getByRole("radio", { name, exact: true });
    await expect(tabs.getByRole("radio").first()).toHaveAccessibleName(
      "History",
    );
    await expect(tabs.getByRole("radio")).toHaveCount(5);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 390, 820, 1365]) {
      await page.setViewportSize({ width, height: 900 });
      const nav = page.getByRole("navigation", {
        name: width < 600 ? "Primary navigation" : "Main navigation",
      });
      for (const [index, name] of [
        "Stylist",
        "Wardrobe",
        "Wishlist",
      ].entries()) {
        await expect(nav.getByRole("link").nth(index)).toHaveAccessibleName(
          name,
        );
      }
      await expect(tabs).toHaveClass(
        new RegExp("a1-segmented--" + (width <= 640 ? "sm" : "lg")),
      );
      const positions = () =>
        tabs.getByRole("radio").evaluateAll((buttons) =>
          buttons.map((b) => {
            const { x, y, width, height } = b.getBoundingClientRect();
            return { x, y, width, height };
          }),
        );
      await expect(page.locator(".outfit-preview-lead img")).toBeVisible();
      const initial = await positions();
      if (width <= 390) {
        const box = await page
          .locator(".outfit-preview-lead img")
          .boundingBox();
        assert.ok(
          Math.abs(box.x) < 1 && Math.abs(box.width - width) < 1,
          "Full-width daily preview at " + width,
        );
      }
      for (const label of [
        "History",
        "Tomorrow",
        "Future",
        "Fit check",
        "Today",
      ]) {
        await tab(label).click();
        await expect(tab(label)).toHaveAttribute("aria-checked", "true");
        if (label === "Today" || label === "Tomorrow")
          await expect(page.locator("#outfit-heading time")).toHaveAttribute(
            "datetime",
            label === "Today" ? day : tomorrow.day,
          );
        assert.deepEqual(
          await positions(),
          initial,
          "Fixed tab positions at " + width + " on " + label,
        );
        const sizes = await tabs.getByRole("radio").evaluateAll((buttons) =>
          buttons.map((b) => ({
            fits: b.scrollWidth <= b.clientWidth + 1,
            background: getComputedStyle(b).backgroundColor,
          })),
        );
        assert.ok(
          sizes.every(
            (b, i) =>
              b.fits &&
              initial[i].height >= (width <= 640 ? 20 : 44) &&
              initial[i].x >= 0 &&
              initial[i].x + initial[i].width <= width + 1,
          ),
          "Tabs fit at " + width + " on " + label + " " + JSON.stringify(sizes),
        );
        await expect
          .poll(() =>
            tab(label).evaluate((b) => getComputedStyle(b).backgroundColor),
          )
          .not.toBe("rgba(0, 0, 0, 0)");
      }
    }
    await expect(tab("Today")).toHaveAttribute("aria-checked", "true");
    await tab("Tomorrow").click();
    await expect(page.locator("#outfit-heading time")).toHaveAttribute(
      "datetime",
      tomorrow.day,
    );
    await expect(page.getByRole("button", { name: "Wore this" })).toHaveCount(
      0,
    );
    await expect(
      page.getByRole("list", { name: "Outfit pieces" }).getByRole("listitem"),
    ).toHaveCount(nextIds.length);
    await page.reload();
    await expect(tab("Tomorrow")).toHaveAttribute("aria-checked", "true");
    await tab("Today").click();
    await expect(page.locator("#outfit-heading time")).toHaveAttribute(
      "datetime",
      day,
    );
    await expect(
      page.getByRole("list", { name: "Outfit pieces" }).getByRole("listitem"),
    ).toHaveCount(ids.length);
    await tab("Future").click();
    await expect(
      page.getByRole("heading", { name: "Outfit planner" }),
    ).toBeVisible();
    await tab("Future").press("ArrowRight");
    await expect(
      page.getByRole("heading", { name: "Fit check" }),
    ).toBeVisible();
    await page.goBack();
    await expect(tab("Future")).toHaveAttribute("aria-checked", "true");
    await page.goto(origin.origin + "/fit-check");
    await expect(tab("Fit check")).toHaveAttribute("aria-checked", "true");
    await page.goto(origin.origin + "/planner");
    await expect(tab("Future")).toHaveAttribute("aria-checked", "true");

    const afternoon = await browser.newContext({
      timezoneId: timeZoneAtHour(15),
      storageState: await context.storageState(),
      viewport: { width: 1365, height: 900 },
    });
    page = await afternoon.newPage();
    tabs = page.getByRole("radiogroup", { name: "Stylist view" });
    await page.goto(origin.origin);
    await expect(tab("Tomorrow")).toHaveAttribute("aria-checked", "true");
    await expect(
      page.getByRole("heading", { name: /^Tomorrow’s outfit for/ }),
    ).toBeVisible();
    await tab("Today").click();
    await expect(
      page.getByRole("heading", { name: /^Today’s outfit for/ }),
    ).toBeVisible();
    await page.reload();
    await expect(tab("Today")).toHaveAttribute("aria-checked", "true");
    await page.getByRole("link", { name: "Wardrobe", exact: true }).click();
    const cards = page
      .getByRole("list", { name: "Garments" })
      .getByRole("button");
    await expect(cards).toHaveCount(garments.length);
    for (const [width, columns] of [
      [1920, 4],
      [1365, 4],
      [390, 2],
    ]) {
      await page.setViewportSize({ width, height: 900 });
      const rows = await cards.evaluateAll((buttons) => {
        const heights = new Map();
        for (const card of buttons) {
          const rect = card.getBoundingClientRect();
          const key = Math.round(rect.top);
          heights.set(key, [...(heights.get(key) ?? []), rect.height]);
        }
        return [...heights.values()];
      });
      assert.equal(Math.max(...rows.map((row) => row.length)), columns);
      assert.ok(
        rows.every((row) => Math.max(...row) - Math.min(...row) <= 1),
        "Matching card heights at " + width,
      );
    }
    console.log(
      "Verified the five responsive Stylist segments, both local noon defaults, manual day selection, legacy links, browser history and matching Wardrobe card heights.",
    );
  }
  if (stage === "loading") {
    async function checkLoading(match, trigger, title) {
      let release;
      const gate = new Promise((resolve) => {
        release = resolve;
      });
      await page.route(
        match,
        async (route) => {
          await gate;
          await route.continue();
        },
        { times: 1 },
      );
      const navigation = trigger();
      const state = page.getByRole("status").filter({
        has: page.getByRole("heading", {
          name: title,
          exact: true,
          level: 1,
        }),
      });
      try {
        await expect(state.locator(".a1-message-empty--page")).toBeVisible();
        await verifyMenuIcon(state, 0xe5d5);
      } finally {
        release();
      }
      await navigation;
      await expect(state).toHaveCount(0);
    }
    await checkLoading(
      (u) => u.pathname === "/api/workspace" && !u.search,
      () => page.reload(),
      "Opening your wardrobe",
    );
    await page
      .getByRole("button", { name: "Adjust outfit", exact: true })
      .waitFor();
    const tomorrow = (await api("workspace?day=tomorrow")).day;
    await api("outfits", "POST", {
      action: "manual",
      day: tomorrow,
      ids: [garments[2].id, garments[9].id, garments[10].id],
    });
    await checkLoading(
      (u) =>
        u.pathname === "/api/workspace" &&
        u.searchParams.get("day") === "tomorrow",
      () => page.getByRole("radio", { name: "Tomorrow" }).click(),
      "Loading your outfit",
    );
    await expect(page.locator("#outfit-heading time")).toHaveAttribute(
      "datetime",
      tomorrow,
    );
    const wishes = Array.from({ length: 6 }, (_, i) => ({
      id: crypto.randomUUID(),
      owner_id: owner,
      name:
        i === 0 ? "Long wool coat with removable lining" : "Wishlist item " + i,
      category: "layer",
      catalog_state: "wishlist",
      available: false,
    }));
    checked(await admin.from("vp_garments").insert(wishes));
    for (const item of [garments[3], wishes[0]]) {
      const path = owner + "/" + item.id + "/qa.png";
      checked(
        await admin.storage
          .from("vp-garments")
          .upload(path, await sample("front"), { contentType: "image/png" }),
      );
      objects.add(path);
      checked(
        await admin
          .from("vp_garments")
          .update({ photo_path: path })
          .eq("id", item.id),
      );
    }
    await checkLoading(
      (u) =>
        u.pathname === "/api/catalog-items" &&
        u.searchParams.get("list") === "wishlist",
      () => page.goto(origin.origin + "/wishlist"),
      "Loading your wishlist",
    );
    const frames = async (label, total, media) => {
      const list = page.getByRole("list", { name: label }),
        items = list.getByRole("listitem");
      await expect(items).toHaveCount(total);
      const photo = list.locator(".catalog-card-media img").first();
      await photo.evaluate((img) => img.decode());
      assert.equal(
        await photo.evaluate((img) => getComputedStyle(img).objectFit),
        "contain",
      );
      const result = [];
      for (const [width, cols] of [
        [1920, 4],
        [1365, 4],
        [820, 3],
        [390, 2],
        [320, 2],
      ]) {
        await page.setViewportSize({ width, height: 850 });
        const geometry = await list.evaluate((el, selector) => {
          const elements = [...el.querySelectorAll(selector)];
          const rects = elements.map((e) => e.getBoundingClientRect());
          const first = rects[0],
            row = rects.filter((r) => Math.abs(r.y - first.y) < 1);
          return {
            cols: row.length,
            height: first.height,
            width: first.width,
            equal: row.every((r) => Math.abs(r.height - first.height) <= 1),
            pageFits: document.documentElement.scrollWidth <= innerWidth + 1,
          };
        }, media);
        assert.equal(geometry.cols, cols, label + " columns at " + width);
        assert.ok(
          geometry.pageFits &&
            geometry.equal &&
            geometry.height <= geometry.width + 1 &&
            geometry.height <= 241,
          label + " media at " + width + ": " + JSON.stringify(geometry),
        );
        result.push(geometry.height);
      }
      return result;
    };
    const wishFrames = await frames(
      "Your wishlist items",
      wishes.length,
      ".catalog-card-media",
    );
    const trigger = page.getByRole("button", {
      name: "More actions for " + wishes[0].name,
    });
    await trigger.click();
    await expect(
      page
        .getByRole("dialog", { name: "More actions for " + wishes[0].name })
        .getByRole("button", { name: "Search stores" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await page.goto(origin.origin + "/wardrobe");
    const wardrobeFrames = await frames(
      "Garments",
      garments.length,
      ".catalog-card-media",
    );
    assert.ok(
      wardrobeFrames.every((h, i) => Math.abs(h - wishFrames[i]) <= 2),
      "Wishlist and Wardrobe have matching thumbnail heights",
    );
    await checkLoading(
      (u) => u.pathname === "/api/reports",
      () => page.goto(origin.origin + "/reports"),
      "Loading your reports",
    );
    console.log(
      "Verified page-scale loading states, both responsive four-column grids, equal short image frames, complete photos and mobile wishlist menus.",
    );
  }
  if (stage === "alternates") {
    await page.setViewportSize({ width: 390, height: 844 });
    const action = page.getByRole("button", {
      name: "Alternates",
      exact: true,
    });
    const compare = page.getByRole("dialog", { name: "Alternate items" });
    const before = (await ws()).outfit;
    const versions = async () =>
      (await api("outfit-versions?day=" + day)).versions;
    const beforeVersions = await versions();
    const wishlist = async () =>
      (await api("catalog-items?list=wishlist")).items;
    const beforeWishlist = await wishlist();
    let outfitPosts = 0;
    page.on("request", (r) => {
      if (r.url().endsWith("/api/outfits") && r.method() === "POST")
        outfitPosts++;
    });
    await action.click();
    const group = (g) =>
      compare.getByRole("group", { name: "Replace " + g.name, exact: true });
    for (const id of ids) {
      const g = garments.find((g) => g.id === id);
      const count = await group(g).getByRole("radio").count();
      assert.ok(count >= 2 && count <= 3);
    }
    await expect(
      compare
        .getByRole("region", { name: "Top", exact: true })
        .getByRole("group", { name: /^Replace / }),
    ).toHaveCount(2);
    const shirtChoice = group(garments[0]).getByRole("radio", {
      name: /Burgundy cable-knit sweater/,
    });
    await shirtChoice.press("Space");
    await expect(
      group(garments[1]).getByRole("radio", {
        name: /Burgundy cable-knit sweater/,
      }),
    ).toBeDisabled();
    await compare
      .getByRole("button", { name: "Keep " + garments[0].name, exact: true })
      .click();
    await expect(
      compare.getByRole("button", { name: "Apply changes" }),
    ).toBeDisabled();
    await group(garments[3])
      .getByRole("radio", { name: /Chinos/ })
      .press("Space");
    await compare.getByRole("button", { name: "Cancel" }).click();
    assert.deepEqual(
      (await ws()).outfit.vp_outfit_pieces,
      before.vp_outfit_pieces,
    );
    assert.equal((await versions()).length, beforeVersions.length);
    assert.deepEqual(
      (await wishlist()).map((g) => g.id),
      beforeWishlist.map((g) => g.id),
    );
    assert.equal(outfitPosts, 0);
    await action.click();
    await group(garments[3])
      .getByRole("radio", { name: /Chinos/ })
      .press("Space");
    const shoe = group(garments[4])
      .getByRole("radio", { name: /Proposed/ })
      .first();
    await shoe.press("Space");
    const proposed = (await shoe.inputValue()).slice("proposed:".length);
    const audit = await new AxeBuilder({ page })
      .include("dialog[open]")
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    assert.deepEqual(
      audit.violations.map((v) => v.id),
      [],
    );
    const [saved] = await Promise.all([
      page.waitForResponse(
        (r) =>
          r.url().endsWith("/api/outfits") && r.request().method() === "POST",
      ),
      compare.getByRole("button", { name: "Apply changes" }).click(),
    ]);
    assert.equal(saved.status(), 200);
    await expect(compare).toHaveCount(0);
    await expect(page.locator("#outfit-heading")).toBeFocused();
    const newWishlist = (await wishlist()).filter(
      (g) => !beforeWishlist.some((old) => old.id === g.id),
    );
    assert.deepEqual(
      newWishlist.map((g) => g.name),
      [proposed],
    );
    const actual = (await ws()).outfit;
    assert.deepEqual(
      actual.vp_outfit_pieces.map((p) => p.garment_id),
      ids.map((id) =>
        id === garments[3].id
          ? garments[9].id
          : id === garments[4].id
            ? newWishlist[0].id
            : id,
      ),
    );
    assert.equal((await versions()).length, beforeVersions.length + 1);
    const body = saved.request().postDataJSON();
    assert.equal(
      (
        await req("outfits", "POST", {
          ...body,
          request_id: crypto.randomUUID(),
        })
      ).status,
      409,
    );
    await api("outfits", "POST", body);
    assert.equal((await versions()).length, beforeVersions.length + 1);
    console.log(
      "Verified item alternatives by category, separate layered tops, cancellation, exact multi-item swaps, wishlist proposals, version history and safe retries.",
    );
  }
  if (stage === "replacements") {
    const target = garments[3],
      other = garments[9];
    await page
      .getByRole("button", { name: "More actions for " + target.name })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Replace", exact: true })
      .click();
    const replacement = page.getByRole("dialog", {
      name: "Replace " + target.name,
    });
    const suggestions = replacement.getByRole("group", {
      name: "Suggested replacements",
    });
    const selector = replacement.getByLabel("Choose a specific replacement");
    await expect(suggestions.getByRole("radio")).toHaveCount(2);
    const radio = suggestions.getByRole("radio", {
      name: new RegExp(other.name),
    });
    assert.ok(
      (await suggestions.boundingBox()).y < (await selector.boundingBox()).y,
    );
    assert.deepEqual(
      await selector
        .locator("option")
        .evaluateAll((rows) => rows.map((r) => r.value)),
      ["", "stylist", other.id],
    );
    await radio.press("Space");
    await expect(selector).toHaveValue(other.id);
    await selector.selectOption("stylist");
    await expect(radio).not.toBeChecked();
    await selector.selectOption(other.id);
    await expect(radio).toBeChecked();
    await replacement
      .getByRole("button", { name: "Replace this piece" })
      .click();
    await expect(replacement).toHaveCount(0);
    assert.deepEqual(
      (await ws()).outfit.vp_outfit_pieces.map((p) => p.garment_id),
      ids.map((id) => (id === target.id ? other.id : id)),
    );
    console.log(
      "Verified suggested replacements appear first, stay within the garment category, sync with the full selector and replace only that piece.",
    );
  }
  if (stage === "conversation" || stage === "all") {
    await page.setViewportSize({ width: 390, height: 844 });
    await adjust.click();
    const input = dialog.getByLabel("What would you like to change?");
    const footer = dialog
      .locator(".a1-dialog__footer .a1-button-container--end")
      .first();
    const update = footer.getByRole("button", { name: "Update outfit" });
    const checkbox = (name) =>
      dialog.getByRole("checkbox", { name: new RegExp(name) });
    await expect(update).toBeDisabled();
    await input.fill("Use my Burgundy cable-knit sweater and my Canvas shoes.");
    await dialog
      .getByRole("button", { name: "More casual", exact: true })
      .click();
    await expect(input).toHaveValue(
      "Use my Burgundy cable-knit sweater and my Canvas shoes. Make it more casual.",
    );
    await checkbox("Pine green sweater").check();
    await checkbox("Leather boots").check();
    await checkbox("Tan hat").check();
    await checkbox("Tan hat").uncheck();
    await dialog.getByRole("tab", { name: "Choose pieces" }).click();
    await dialog.getByRole("tab", { name: "Describe a change" }).click();
    await expect(checkbox("Pine green sweater")).toBeChecked();
    const violations = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    assert.deepEqual(
      violations.violations.map((v) => v.id),
      [],
    );
    assert.ok(
      await update.evaluate((button) => {
        const r = button.getBoundingClientRect();
        return (
          button.form?.contains(document.querySelector("textarea")) &&
          r.bottom <= window.innerHeight &&
          r.left >= 0
        );
      }),
    );
    const list = page.getByRole("list", { name: "Outfit pieces" });
    let failedRequest;
    await page.route(
      "**/api/outfits",
      async (route) => {
        failedRequest = route.request().postDataJSON().request_id;
        await route.fulfill({
          status: 503,
          json: { error: "Test save interrupted." },
        });
      },
      { times: 1 },
    );
    await update.click();
    await expect(dialog.getByText(/Test save interrupted/)).toBeVisible();
    await expect(input).toHaveValue(
      "Use my Burgundy cable-knit sweater and my Canvas shoes. Make it more casual.",
    );
    await expect(checkbox("Leather boots")).toBeChecked();
    const response = page.waitForResponse(
      (r) =>
        new URL(r.url()).pathname === "/api/outfits" &&
        r.request().method() === "POST",
      { timeout: 85000 },
    );
    await update.click();
    const sent = await response;
    assert.equal(sent.request().postDataJSON().request_id, failedRequest);
    assert.deepEqual(
      sent.request().postDataJSON().swap_ids.sort(),
      [garments[1].id, garments[4].id].sort(),
    );
    assert.equal(sent.status(), 200, await sent.text());
    await expect(dialog).toHaveCount(0, { timeout: 65000 });
    const headline = page.getByRole("heading", { name: /Today’s outfit for/ });
    await expect(headline).toBeFocused();
    await expect(
      list.getByRole("button", { name: "View Canvas shoes", exact: true }),
    ).toBeVisible();
    const revised = (await ws()).outfit;
    const expected = ids.map((id) =>
      id === garments[1].id
        ? garments[2].id
        : id === garments[4].id
          ? garments[10].id
          : id,
    );
    assert.deepEqual(
      revised.vp_outfit_pieces.map((p) => p.garment_id),
      expected,
    );
    await adjust.click();
    await expect(input).toHaveValue("");
    await expect(update).toBeDisabled();
    await expect(checkbox("Pine green sweater")).toHaveCount(0);
    await checkbox("Tan hat").check();
    await update.click();
    await expect(dialog).toHaveCount(0, { timeout: 85000 });
    await expect(headline).toBeFocused();
    await expect(
      list.getByRole("button", { name: "View Wool hat", exact: true }),
    ).toBeVisible();
    const next = (await ws()).outfit;
    assert.deepEqual(
      next.vp_outfit_pieces.map((p) => p.garment_id),
      expected.map((id) => (id === garments[7].id ? garments[8].id : id)),
    );
    await adjust.click();
    await input.fill("An unsent change");
    await footer.getByRole("button", { name: "Cancel" }).focus();
    await page.keyboard.press("Enter");
    await expect(dialog).toHaveCount(0);
    assert.equal((await ws()).outfit.id, next.id);
    const more = page.getByRole("button", {
      name: "More actions for Brown corduroy trousers",
    });
    await verifyMenuIcon(more, 0xe5d4);
    await more.click();
    const pieceMenu = page.getByRole("dialog", {
      name: "More actions for Brown corduroy trousers",
    });
    const replaceAction = pieceMenu.getByRole("button", {
      name: "Replace",
      exact: true,
    });
    await verifyMenuIcon(replaceAction, 0xe8d4);
    await verifyMenuIcon(
      pieceMenu.getByRole("button", { name: "Remove", exact: true }),
      0xe15d,
    );
    await replaceAction.click();
    const trousers = page.getByRole("dialog", {
      name: "Replace Brown corduroy trousers",
      exact: true,
    });
    const optionNames = await trousers
      .getByLabel("Choose a specific replacement")
      .locator("option")
      .allTextContents();
    assert.deepEqual(optionNames, [
      "Choose a replacement",
      "Let the stylist choose",
      "Chinos",
    ]);
    await trousers
      .locator(".a1-dialog__footer")
      .getByRole("button", { name: "Cancel" })
      .click();
    const beforeWrongSwap = next.vp_outfit_pieces.map((p) => p.garment_id);
    const wrongCategory = await req("outfits", "POST", {
      action: "manual",
      day,
      outfit: next.id,
      version: next.adjustment_version,
      request_id: crypto.randomUUID(),
      exclude_piece: garments[3].id,
      ids: beforeWrongSwap.map((id) =>
        id === garments[3].id ? garments[1].id : id,
      ),
    });
    assert.equal(wrongCategory.status, 400);
    assert.equal((await wrongCategory.json()).code, "replacement_category");
    assert.deepEqual(
      (await ws()).outfit.vp_outfit_pieces.map((p) => p.garment_id),
      beforeWrongSwap,
    );
    const invalid = await req("outfits", "POST", {
      action: "adjust",
      day,
      outfit: next.id,
      version: next.adjustment_version,
      request_id: crypto.randomUUID(),
      swap_ids: [garments[9].id],
    });
    assert.equal(invalid.status, 409);
    assert.equal((await invalid.json()).code, "stale_swap_selection");
    console.log(
      "Verified mobile adjustments close on save, show the updated outfit, retain a failed draft for retry and reopen with the latest pieces.",
    );
  }
  if (stage === "selections") {
    await page.setViewportSize({ width: 390, height: 844 });
    await adjust.click();
    await dialog.getByRole("tab", { name: "Choose pieces" }).click();
    const panel = dialog.getByRole("tabpanel", { name: "Choose pieces" });
    await panel.getByRole("button", { name: "Clear selections" }).click();
    for (const [label, item] of [
      ["Footwear", garments[4]],
      ["Hat", garments[8]],
    ]) {
      const chooser = panel.getByRole("combobox", { name: label, exact: true });
      await chooser.fill(item.name);
      await dialog
        .getByRole("option", { name: item.name, exact: true })
        .click();
      await chooser.press("Escape");
    }
    const note = "A casual bookstore visit. Include the white Oxford shirt.";
    await panel
      .getByLabel("Instructions for the stylist (optional)")
      .fill(note);
    await dialog
      .locator(".a1-dialog__footer")
      .getByRole("button", { name: "Save outfit" })
      .click();
    await expect(dialog).toHaveCount(0, { timeout: 85000 });
    const first = (await ws()).outfit;
    const idsOf = (o) => o.vp_outfit_pieces.map((p) => p.garment_id);
    for (const i of [0, 4, 8])
      assert.ok(idsOf(first).includes(garments[i].id), garments[i].name);
    assert.ok(first.vp_outfit_pieces.some((p) => p.category === "bottom"));
    assert.ok(first.occasion.includes(note));
    assert.doesNotMatch(first.explanation, /AI stylist was unavailable/);
    const list = page.getByRole("list", { name: "Outfit pieces" });
    for (const row of await list.getByRole("listitem").all()) {
      await expect(row).toHaveClass(/a1-card/);
      await expect(
        row.getByRole("button", { name: /^More actions for / }),
      ).toBeVisible();
    }
    async function pieceAction(name, action) {
      const label = "More actions for " + name;
      const trigger = list.getByRole("button", { name: label, exact: true });
      await trigger.focus();
      await trigger.press("ArrowDown");
      const menu = page.getByRole("dialog", { name: label, exact: true });
      await expect(menu).toBeVisible();
      await menu.getByRole("button", { name: action, exact: true }).click();
    }
    await pieceAction("Wool hat", "Remove");
    await expect(
      list.getByRole("button", { name: "View Wool hat" }),
    ).toHaveCount(0);
    const removed = (await ws()).outfit;
    assert.deepEqual(
      idsOf(removed),
      idsOf(first).filter((id) => id !== garments[8].id),
    );
    await pieceAction("Leather boots", "Replace");
    const replace = page.getByRole("dialog", { name: "Replace Leather boots" });
    await expect(
      replace.getByRole("option", { name: "Brown corduroy trousers" }),
    ).toHaveCount(0);
    await replace
      .getByLabel("Choose a specific replacement")
      .selectOption(garments[10].id);
    await replace.getByRole("button", { name: "Replace this piece" }).click();
    await expect(replace).toHaveCount(0);
    const swapped = (await ws()).outfit;
    assert.deepEqual(
      idsOf(swapped),
      idsOf(removed).map((id) =>
        id === garments[4].id ? garments[10].id : id,
      ),
    );
    await pieceAction("Canvas shoes", "Remove");
    await expect(
      list.getByRole("button", { name: "View Canvas shoes" }),
    ).toHaveCount(0, { timeout: 85000 });
    const filled = await ws();
    assert.ok(
      filled.outfit.vp_outfit_pieces.some(
        (p) => p.category === "shoes" && p.garment_id !== garments[10].id,
      ),
    );
    assert.ok(
      filled.garments.some((g) => g.id === garments[10].id && g.available),
    );
    assert.equal(filled.wears.length, 0);
    checked(
      await admin
        .from("vp_garments")
        .update({ available: false })
        .eq("owner_id", owner)
        .in("category", ["top", "bottom"]),
    );
    const start = {
      action: "manual",
      day,
      request_id: crypto.randomUUID(),
      ids: [garments[4].id, garments[7].id],
    };
    const started = await api("outfits", "POST", start);
    assert.equal((await api("outfits", "POST", start)).id, started.id);
    const sparse = await ws();
    assert.ok(start.ids.every((id) => idsOf(sparse.outfit).includes(id)));
    const candidate = sparse.proposedItems.find(
      (g) =>
        ["bottom", "one_piece"].includes(g.category) &&
        idsOf(sparse.outfit).includes(g.id),
    );
    assert.ok(
      candidate,
      "A sparse wardrobe gets a proposed bottom or one-piece",
    );
    await page.reload();
    await pieceAction(candidate.name, "Replace");
    const proposalDialog = page.getByRole("dialog", {
      name: "Replace " + candidate.name,
    });
    await proposalDialog
      .getByLabel("Choose a specific replacement")
      .selectOption("stylist");
    await proposalDialog
      .getByLabel("Instructions for the stylist (optional)")
      .fill("Choose a different casual pair in charcoal.");
    await proposalDialog
      .getByRole("button", { name: "Replace this piece" })
      .click();
    await expect(proposalDialog).toHaveCount(0, { timeout: 85000 });
    const alt = await ws();
    assert.ok(!idsOf(alt.outfit).includes(candidate.id));
    assert.ok(
      alt.proposedItems.some(
        (p) => p.category === candidate.category && p.name !== candidate.name,
      ),
    );
    assert.ok(start.ids.every((id) => idsOf(alt.outfit).includes(id)));
    console.log(
      "Verified a hat and footwear anchor the AI outfit, optional instructions reach the stylist, and row actions remove, replace and refill pieces on mobile.",
    );
  }
  if (stage === "illustration") {
    const { verifyIllustrationEditor } = await import("./verify-images.mjs");
    await verifyIllustrationEditor({
      page,
      origin,
      admin,
      owner,
      garment: garments[2],
      objects,
    });
  }
  if (stage === "availability") {
    const updateGarment = async (index, values) =>
      checked(
        await admin
          .from("vp_garments")
          .update(values)
          .eq("owner_id", owner)
          .eq("id", garments[index].id),
      );
    async function adjustCurrent(prompt) {
      const original = (await ws()).outfit;
      const body = {
        action: "adjust",
        day,
        outfit: original.id,
        version: original.adjustment_version,
        request_id: crypto.randomUUID(),
        prompt,
      };
      const saved = await api("outfits", "POST", body);
      assert.equal((await api("outfits", "POST", body)).id, saved.id);
      return ws();
    }
    const selected = (state) =>
      state.outfit.vp_outfit_pieces.map((p) => p.garment_id);
    await api("outfits", "POST", { action: "wear", outfit: base, day });
    await updateGarment(6, { catalog_state: "deleted" });
    const sweater = await adjustCurrent("Burgundy cable-knit sweater");
    assert.deepEqual(
      selected(sweater),
      ids
        .filter((id) => id !== garments[6].id)
        .map((id) => (id === garments[1].id ? garments[2].id : id)),
    );
    await updateGarment(7, { available: false });
    await page.reload();
    await page.getByRole("button", { name: "View Leather boots" }).click();
    const piece = page.getByRole("dialog", { name: "Leather boots" });
    await piece
      .getByLabel("Choose a specific replacement")
      .selectOption(garments[10].id);
    await piece.getByRole("button", { name: "Replace this piece" }).click();
    await expect(piece).toHaveCount(0);
    const manual = await ws();
    assert.deepEqual(
      selected(manual),
      selected(sweater)
        .filter((id) => id !== garments[7].id)
        .map((id) => (id === garments[4].id ? garments[10].id : id)),
    );
    const invalid = await req("outfits", "POST", {
      action: "manual",
      day,
      outfit: manual.outfit.id,
      version: manual.outfit.adjustment_version,
      request_id: crypto.randomUUID(),
      ids: [...selected(manual), garments[7].id],
    });
    const error = await invalid.json();
    assert.equal(invalid.status, 409);
    assert.equal(error.code, "unavailable_garment");
    assert.match(error.error, /Tan hat is marked unavailable/);
    assert.ok(error.reference);
    await updateGarment(3, { available: false });
    const withChinos = await adjustCurrent("Tuck in my shirt");
    assert.deepEqual(selected(withChinos), [
      ...selected(manual).filter((id) => id !== garments[3].id),
      garments[9].id,
    ]);
    await updateGarment(9, { available: false });
    const sparse = await adjustCurrent("Untuck my shirt");
    const proposed = sparse.proposedItems.find((p) => p.category === "bottom");
    assert.ok(proposed);
    assert.deepEqual(selected(sparse), [
      ...selected(withChinos).filter((id) => id !== garments[9].id),
      proposed.id,
    ]);
    assert.deepEqual(
      sparse.wears.find((w) => w.outfit_id === base).pieces.map((p) => p.id),
      ids,
    );
    console.log(
      "Verified AI and manual edits of saved outfits with retired pieces, owned and proposed replacements, named errors, retries and the original wear log.",
    );
  }
  if (stage === "overlaps") {
    await expect(
      page.getByRole("button", { name: "Choose which pieces to keep" }),
    ).toBeVisible();
    await api("outfits", "POST", {
      action: "wear",
      outfit: base,
      day,
      feedback: "Verify selected pieces.",
    });
    await page.reload();
    await page
      .getByRole("link", { name: "Review what you wore in History" })
      .click();
    await expect(
      page.getByRole("dialog", { name: "Verify an outfit" }),
    ).toBeVisible();
    await expect(page).toHaveURL(new RegExp("tab=history&review=" + base));
    const original = (await ws()).outfit;
    await api("outfits", "POST", {
      action: "adjust",
      day,
      outfit: original.id,
      version: original.adjustment_version ?? null,
      request_id: crypto.randomUUID(),
      prompt: "Canvas shoes",
    });
    const state = await ws();
    const result = state.outfit.vp_outfit_pieces.map((p) => p.garment_id);
    assert.deepEqual(
      new Set(result),
      new Set(
        ids.filter((id) => id !== garments[4].id && id !== garments[14].id),
      ),
    );
    assert.deepEqual(
      new Set(
        state.wears.find((w) => w.outfit_id === base).pieces.map((p) => p.id),
      ),
      new Set(ids),
    );
    await page.goto(origin.origin);
    const listed = page.getByRole("list", { name: "Outfit pieces" });
    await expect(
      listed.getByRole("button", { name: "View Canvas shoes" }),
    ).toBeVisible();
    await expect(
      listed.getByRole("button", { name: "View Leather boots" }),
    ).toHaveCount(0);
    console.log(
      "Verified a logged overlap opens its exact wear review, the AI adjustment keeps one shoe and one belt, and history retains the confirmed pieces.",
    );
  }
  if (stage === "controls") {
    const figure = page.locator("figure.outfit-preview-lead");
    const portrait = figure.getByRole("img");
    const group = figure.getByRole("group", { name: "Image controls" });
    const zoom = group.getByRole("button", { name: "Zoom outfit preview" });
    const edit = group.getByRole("button", { name: "Image instructions" });
    const refreshPreview = group.getByRole("button", {
      name: "Refresh preview",
    });
    const actions = page.getByRole("group", { name: "Outfit actions" });
    const bottomNav = page.getByRole("navigation", {
      name: "Primary navigation",
    });
    await portrait.evaluate((img) => img.decode());
    assert.equal(await figure.locator("figcaption").count(), 0);
    await expect(group.getByRole("button")).toHaveCount(3);
    for (const width of [320, 345, 360, 361, 390, 480, 481, 640, 641, 1365]) {
      await page.setViewportSize({ width, height: 800 });
      const mobile = width <= 640;
      await expect(group.getByRole("button")).toHaveCount(mobile ? 1 : 3);
      await page.evaluate(() => window.scrollTo(0, 0));
      // Resizing also changes navigation height. Read all viewport-relative boxes in the same frame.
      const { rect, overlay, inset, buttons } = await figure.evaluate((el) => {
        const group = el.querySelector('[aria-label="Image controls"]');
        const box = (node) => node.getBoundingClientRect().toJSON();
        return {
          rect: box(el.querySelector("img")),
          overlay: box(group),
          inset: parseFloat(getComputedStyle(group).marginRight),
          buttons: Object.fromEntries(
            Array.from(group.querySelectorAll("button"), (b) => [
              b.getAttribute("aria-label"),
              box(b),
            ]),
          ),
        };
      });
      assert.ok(
        overlay &&
          Math.abs(rect.x + rect.width - overlay.x - overlay.width - inset) <
            1 &&
          Math.abs(rect.y + rect.height - overlay.y - overlay.height - inset) <
            1,
        "Image controls sit at the bottom right of the portrait",
      );
      for (const b of mobile ? [zoom] : [zoom, edit, refreshPreview]) {
        const box = buttons[await b.getAttribute("aria-label")];
        assert.ok(
          box &&
            box.x >= rect.x - 1 &&
            box.y >= rect.y - 1 &&
            box.x + box.width <= rect.x + rect.width + 1 &&
            box.y + box.height <= rect.y + rect.height + 1,
          JSON.stringify({
            viewportWidth: width,
            control: await b.getAttribute("aria-label"),
            button: box,
            portrait: rect,
          }),
        );
        await expect(b).toHaveClass(/a1-icon-button--small/);
        assert.deepEqual(
          [box.width, box.height],
          [28, 28],
          "Each portrait control renders at A1's small button size",
        );
        const ink = await b.locator(".a1-icon").evaluate((icon) => {
          const r = document.createRange();
          r.selectNodeContents(icon);
          return r.getBoundingClientRect().width;
        });
        assert.ok(ink > 0 && ink <= box.width, "Loaded a single icon glyph");
      }
      if (width <= 640) {
        assert.ok(
          Math.abs(rect.x) < 1 && Math.abs(rect.width - width) < 1,
          "Mobile portrait fills the screen",
        );
        const date = page.locator("#outfit-heading");
        const menu = page.getByRole("button", {
          name: "Outfit options",
          exact: true,
        });
        const forecast = page.locator("#outfit-forecast");
        const pieces = page.getByRole("list", { name: "Outfit pieces" });
        const positions = await Promise.all(
          [date, menu, forecast, pieces].map((el) => el.boundingBox()),
        );
        const [title, options, weather, items] = positions;
        assert.ok(
          title.x + title.width <= options.x + 1 &&
            Math.abs(
              title.y + title.height / 2 - (options.y + options.height / 2),
            ) < 4,
        );
        assert.ok(
          title.y + title.height <= rect.y &&
            rect.y + rect.height <= weather.y &&
            weather.y + weather.height <= items.y,
        );
        await expect(date).not.toContainText("outfit for");
        await expect(
          forecast.locator('xpath=ancestor::*[contains(@class,"a1-card")][1]'),
        ).toBeVisible();
        assert.ok(
          await page
            .getByRole("radiogroup", { name: "Stylist view" })
            .evaluate((el) => el.getBoundingClientRect().height < 44),
        );
        await verifyMobileOutfitLayout(page);
      } else {
        await expect(bottomNav).toHaveCount(0);
        await expect(page.getByRole("banner")).toBeVisible();
      }
      const overflow = await page.evaluate(() =>
        document.documentElement.scrollWidth <= innerWidth + 1
          ? []
          : [...document.body.querySelectorAll("*")]
              .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
              .slice(0, 12)
              .map((el) => [
                el.tagName,
                el.className,
                Math.round(el.getBoundingClientRect().right),
              ]),
      );
      assert.deepEqual(
        overflow,
        [],
        "Horizontal overflow at " + width + "px: " + JSON.stringify(overflow),
      );
    }
    await zoom.press("Enter");
    const viewer = page.getByRole("dialog", {
      name: "AI-generated outfit preview",
    });
    await viewer.getByRole("button", { name: "Fit image" }).click();
    await page.keyboard.press("Escape");
    await edit.click();
    const editor = page.getByRole("dialog", { name: "Image instructions" });
    await editor
      .getByLabel("What should future outfit previews show?")
      .fill("Use a plain white background.");
    await editor.getByRole("button", { name: "Save instructions" }).click();
    await editor.waitFor({ state: "hidden" });
    await expect(
      page.getByText("Image instructions saved.", { exact: true }),
    ).toBeVisible();
    await refreshPreview.click();
    const picker = page.getByRole("dialog", {
      name: "Preview this outfit on you",
    });
    await picker.getByRole("button", { name: "Cancel" }).click();
    await portrait.scrollIntoViewIfNeeded();
    const photo = await portrait.boundingBox();
    await page.mouse.click(photo.x + 20, photo.y + 65);
    await viewer.waitFor();
    await page.keyboard.press("Escape");
    const audit = await new AxeBuilder({ page })
      .include("figure.outfit-preview-lead")
      .analyze();
    assert.deepEqual(
      audit.violations.map((v) => v.id),
      [],
    );
    console.log(
      "Verified the date and overflow menu, full-width mobile portrait, weather card, pieces and image zoom.",
    );
    await page.setViewportSize({ width: 320, height: 800 });
    await expect(actions.getByRole("button")).toHaveText([
      "Wore this",
      "Alternates",
    ]);
    const options = page.getByRole("button", {
      name: "Outfit options",
      exact: true,
    });
    const menu = page.getByRole("dialog", { name: "Outfit options" });
    async function menuAction(name) {
      await options.click();
      await menu.getByRole("button", { name, exact: true }).click();
    }
    await options.click();
    for (const [index, name] of [
      "Edit image",
      "Refresh image",
      "Adjust outfit",
      "New outfit",
      "Version history",
    ].entries()) {
      await expect(
        menu.getByRole("button").nth(index + 1),
      ).toHaveAccessibleName(name);
    }
    await menu.getByRole("button", { name: "Edit image", exact: true }).click();
    await editor.waitFor();
    await page.keyboard.press("Escape");
    await menuAction("Refresh image");
    await picker.waitFor();
    await picker.getByRole("button", { name: "Cancel" }).click();
    await menuAction("Adjust outfit");
    await dialog.waitFor();
    await page.keyboard.press("Escape");
    await menuAction("Version history");
    await page
      .getByRole("dialog", { name: "Outfit version history" })
      .waitFor();
    await page.keyboard.press("Escape");
    const navAudit = await new AxeBuilder({ page })
      .include(".a1-bottom-drawer")
      .analyze();
    assert.deepEqual(
      navAudit.violations.map((v) => v.id),
      [],
    );
    await actions.getByRole("button", { name: "Wore this" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Confirm wear" })
      .click();
    await expect(
      actions.getByRole("button", { name: "Wore this" }),
    ).toHaveCount(0);
    await options.click();
    await expect(
      menu.getByRole("button", { name: "Version history" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    console.log(
      "Verified the five mobile menu actions, outfit dialogs and fixed bottom navigation.",
    );
  }
  if (stage === "context" || stage === "all") {
    const expected = ids.map((id) =>
      id === garments[1].id ? garments[2].id : id,
    );
    const requestId = crypto.randomUUID();
    const body = {
      action: "adjust",
      day,
      outfit: base,
      request_id: requestId,
      prompt: "Burgundy Sweater",
    };
    const revised = await api("outfits", "POST", body);
    assert.notEqual(revised.id, base);
    let work = await ws();
    assert.deepEqual(
      work.outfit.vp_outfit_pieces.map((p) => p.garment_id),
      expected,
    );
    assert.match(work.outfit.explanation, /burgundy/i);
    assert.equal((await api("outfits", "POST", body)).id, revised.id);
    await api("outfits", "POST", {
      action: "wear",
      day,
      outfit: revised.id,
      feedback: "Keep this outfit.",
    });
    if (image) {
      const ref = crypto.randomUUID(),
        path = owner + "/references/" + ref + "/person.png";
      const old = owner + "/outfits/" + revised.id + "/existing-preview.png";
      for (const f of [path, old]) {
        checked(
          await admin.storage
            .from("vp-garments")
            .upload(f, await sample("front"), { contentType: "image/png" }),
        );
        objects.add(f);
      }
      checked(
        await admin.from("vp_reference_photos").insert({
          id: ref,
          owner_id: owner,
          label: "Wearer",
          view_kind: "full_length",
          photo_path: path,
          is_default: true,
        }),
      );
      checked(
        await admin
          .from("vp_outfits")
          .update({ preview_path: old })
          .eq("id", revised.id),
      );
    }
    await page.reload();
    await adjust.click();
    await dialog
      .getByLabel("What would you like to change?")
      .fill("Burgundy Sweater");
    await dialog.getByRole("button", { name: "Update outfit" }).click();
    await dialog.waitFor({ state: "hidden", timeout: 75000 });
    work = await ws();
    assert.equal(work.outfit.id, revised.id);
    assert.deepEqual(
      work.outfit.vp_outfit_pieces.map((p) => p.garment_id),
      expected,
    );
    assert.equal(work.wears.length, 1);
    assert.equal(work.wears[0].outfit_id, revised.id);
    const stale = await req("outfits", "POST", {
      ...body,
      outfit: revised.id,
      version: requestId,
      request_id: crypto.randomUUID(),
    });
    assert.equal(stale.status, 409);
    const err = await stale.json();
    assert.equal(err.code, "stale_outfit");
    assert.equal(err.reference, stale.headers.get("x-wardrobe-request-id"));
    assert.match(err.error, /reopen/i);
    if (image) {
      await expect
        .poll(
          async () => {
            const result = checked(
              await admin
                .from("vp_image_jobs")
                .select("status,message")
                .eq("owner_id", owner)
                .eq("id", work.outfit.adjustment_version)
                .single(),
            );
            if (result.status === "failed") throw Error(result.message);
            return result.status;
          },
          { timeout: 270000, intervals: [2000] },
        )
        .toBe("completed");
      const after = await ws();
      assert.equal((await fetch(after.outfit.preview_url)).status, 200);
      assert.ok(
        !new URL(after.outfit.preview_url).pathname.endsWith(
          "/existing-preview.png",
        ),
      );
      await page
        .getByRole("img", { name: /Full-length AI preview/ })
        .evaluate((img) => img.decode());
    }
    console.log(
      "Verified the single sweater swap, preview-only correction on the same saved wear, and actionable conflict details.",
    );
  }
  if (stage === "new" || stage === "all") {
    if (stage === "new")
      await page.setViewportSize({ width: 320, height: 800 });
    const original = (await ws()).outfit;
    const count = checked(
      await admin
        .from("vp_ai_usage")
        .select("id")
        .eq("owner_id", owner)
        .eq("model", "gpt-4.1-mini"),
    ).length;
    const pending = page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/outfits") &&
        r.request().postDataJSON()?.action === "new",
    );
    await page.getByRole("button", { name: "New outfit", exact: true }).click();
    const response = await pending;
    assert.ok(response.ok(), await response.text());
    const work = await ws();
    assert.notEqual(work.outfit.id, original.id);
    assert.match(work.outfit.occasion, /^Everyday outfit for/);
    const dbOutfit = checked(
      await admin
        .from("vp_outfits")
        .select("adjustment_from,adjustment_prompt")
        .eq("id", work.outfit.id)
        .single(),
    );
    assert.deepEqual(dbOutfit, {
      adjustment_from: null,
      adjustment_prompt: null,
    });
    assert.equal(
      (await api("outfits", "POST", response.request().postDataJSON())).id,
      work.outfit.id,
    );
    assert.equal(
      checked(
        await admin
          .from("vp_ai_usage")
          .select("id")
          .eq("owner_id", owner)
          .eq("model", "gpt-4.1-mini"),
      ).length,
      count + 1,
    );
    console.log(
      "Verified that New outfit makes one fresh suggestion and can safely retry.",
    );
  }
  if (stage === "tabs" || stage === "all") {
    const before = (await ws()).outfit;
    await adjust.click();
    await dialog
      .getByLabel("What would you like to change?")
      .fill("Keep this draft");
    const tab = dialog.getByRole("tab", { name: "Choose pieces" });
    await tab.click();
    const panel = dialog.getByRole("tabpanel", { name: "Choose pieces" });
    const chooser = panel.getByRole("combobox", { name: "Hat", exact: true });
    const target =
      garments[
        [7, 8].find(
          (i) =>
            !before.vp_outfit_pieces.some(
              (p) => p.garment_id === garments[i].id,
            ),
        ) ?? 7
      ];
    await chooser.fill(target.name);
    const option = dialog
      .getByRole("listbox")
      .getByRole("option", { name: target.name, exact: true });
    await option.click();
    await chooser.press("Escape");
    await dialog.getByRole("tab", { name: "Describe a change" }).click();
    assert.equal(
      await dialog.getByLabel("What would you like to change?").inputValue(),
      "Keep this draft",
    );
    await tab.click();
    assert.deepEqual(
      (
        await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze()
      ).violations.map((v) => v.id),
      [],
    );
    await dialog
      .locator(".a1-dialog__footer")
      .getByRole("button", { name: "Save outfit" })
      .click();
    await dialog.waitFor({ state: "hidden" });
    await expect(
      page.getByRole("heading", { name: /Today’s outfit for/ }),
    ).toBeFocused();
    await expect(
      page
        .getByRole("list", { name: "Outfit pieces" })
        .getByRole("button", { name: "View " + target.name, exact: true }),
    ).toBeVisible();
    const after = (await ws()).outfit;
    assert.equal(after.source, "manual");
    assert.deepEqual(
      after.vp_outfit_pieces.map((p) => p.garment_id),
      [...before.vp_outfit_pieces.map((p) => p.garment_id), target.id],
    );
    console.log(
      "Verified preselected pieces, multiple hats, manual saving, accessible tabs and draft preservation.",
    );
  }
  if (stage === "layout" || stage === "all") {
    if (!(await ws()).outfit.explanation) {
      const o = (await ws()).outfit;
      checked(
        await admin
          .from("vp_outfits")
          .update({ explanation: "Description after the pieces." })
          .eq("id", o.id),
      );
      await page.reload();
    }
    for (const width of [390, 640, 641, 820, 1365]) {
      await page.setViewportSize({ width, height: 850 });
      await page.getByRole("heading", { name: /Today’s outfit for/ }).waitFor();
      const forecast = page.locator("#outfit-forecast");
      await forecast.waitFor();
      assert.match(await forecast.innerText(), /Fort Mill/);
      assert.equal(await forecast.locator("a,button").count(), 0);
      const rows = page
        .getByRole("list", { name: "Outfit pieces" })
        .getByRole("listitem");
      const saved = (await ws()).outfit.vp_outfit_pieces;
      await expect(rows).toHaveCount(saved.length);
      for (const [i, piece] of saved.entries()) {
        await expect(rows.nth(i)).toContainText(
          garments.find((g) => g.id === piece.garment_id).name,
        );
      }
      if (process.argv.includes("--compact")) {
        const gap = await rows
          .first()
          .locator(".outfit-piece-label")
          .evaluate(
            (label) =>
              label.children[1].getBoundingClientRect().top -
              label.children[0].getBoundingClientRect().bottom,
          );
        assert.ok(Math.abs(gap) < 1);
      }
      const ordered = await page.evaluate(() => {
        const r = document;
        const [h, f, p, d] = [
          r.querySelector("#outfit-heading"),
          r.querySelector("#outfit-forecast"),
          r.querySelector('[aria-label="Outfit pieces"]'),
          r.querySelector(".outfit-reason blockquote"),
        ];
        return [h, f, p].every(
          (e, i) =>
            !!(
              e.compareDocumentPosition([f, p, d][i]) &
              Node.DOCUMENT_POSITION_FOLLOWING
            ),
        );
      });
      if (process.argv.includes("--ratio")) {
        const bounds = await page
          .locator(".stylist-split-layout")
          .evaluate((grid) =>
            Array.from(grid.children, (child) => {
              const { width, top, bottom } = child.getBoundingClientRect();
              return { width, top, bottom };
            }),
          );
        assert.equal(bounds.length, 2);
        if (width > 640)
          assert.ok(
            Math.abs(
              bounds[0].width / (bounds[0].width + bounds[1].width) - 0.4,
            ) < 0.002,
          );
        else assert.ok(bounds[1].top >= bounds[0].bottom);
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
      }
      assert.ok(ordered);
      assert.equal(
        await page.getByRole("button", { name: /weather location/ }).count(),
        0,
      );
    }
    console.log(
      "Verified the text-only forecast below the headline and the description below the items on mobile and desktop.",
    );
  }
  if (stage === "versions" || stage === "all") {
    const oldPath = owner + "/outfits/" + base + "/original-look.png";
    checked(
      await admin.storage
        .from("vp-garments")
        .upload(oldPath, await sample("front"), { contentType: "image/png" }),
    );
    objects.add(oldPath);
    checked(
      await admin
        .from("vp_outfits")
        .update({ preview_path: oldPath })
        .eq("owner_id", owner)
        .eq("id", base),
    );
    if (stage === "versions") {
      const replacement = ids.map((id) =>
        id === garments[1].id ? garments[2].id : id,
      );
      const edit = await api("outfits", "POST", {
        action: "manual",
        day,
        outfit: base,
        version: null,
        request_id: crypto.randomUUID(),
        ids: replacement,
      });
      await api("outfits", "POST", {
        action: "new",
        day,
        outfit: edit.id,
        version: edit.id,
        request_id: crypto.randomUUID(),
      });
    }
    const before = (await ws()).outfit;
    await page.reload();
    const openVersions = page.getByRole("button", {
      name: "Version history",
      exact: true,
    });
    await openVersions.click();
    const history = page.getByRole("dialog", {
      name: "Outfit version history",
    });
    const versions = (await api("outfit-versions?day=" + day)).versions;
    assert.ok(versions.length >= 3);
    assert.equal(versions.at(-1).version_id, base);
    checked(
      await admin
        .from("vp_garments")
        .update({ available: false })
        .eq("owner_id", owner)
        .eq("id", garments[1].id),
    );
    const unavailable = await req("outfit-versions", "POST", {
      day,
      target: base,
      outfit: before.id,
      version: before.adjustment_version ?? null,
      request_id: crypto.randomUUID(),
    });
    const unavailableDetails = await unavailable.json();
    assert.equal(unavailable.status, 409);
    assert.equal(unavailableDetails.code, "version_pieces_unavailable");
    assert.ok(unavailableDetails.error.includes(garments[1].name));
    checked(
      await admin
        .from("vp_garments")
        .update({ available: true })
        .eq("owner_id", owner)
        .eq("id", garments[1].id),
    );
    await expect(history.getByRole("listitem")).toHaveCount(versions.length);
    await expect(history.getByText("Current", { exact: true })).toHaveCount(1);
    await history
      .getByRole("img", {
        name: "Outfit illustration for version 1",
        exact: true,
      })
      .evaluate((img) => img.decode());
    const violations = await new AxeBuilder({ page })
      .include("dialog[open]")
      .analyze();
    assert.deepEqual(
      violations.violations.map((v) => v.id),
      [],
    );
    const restoration = page.waitForRequest(
      (r) =>
        r.method() === "POST" &&
        new URL(r.url()).pathname === "/api/outfit-versions",
    );
    await history
      .getByRole("button", { name: "Restore version 1", exact: true })
      .click();
    const restoreBody = (await restoration).postDataJSON();
    await history.waitFor({ state: "hidden" });
    await expect(
      page.getByRole("status").filter({ hasText: "Restored version 1." }),
    ).toBeVisible();
    const after = (await ws()).outfit;
    assert.notEqual(after.id, before.id);
    assert.deepEqual(
      after.vp_outfit_pieces.map((p) => p.garment_id),
      ids,
    );
    assert.equal(
      new URL(after.preview_url).pathname,
      new URL(versions.at(-1).preview_url).pathname,
    );
    assert.equal(
      (await api("outfit-versions", "POST", restoreBody)).id,
      after.id,
    );
    const stale = await req("outfit-versions", "POST", {
      ...restoreBody,
      request_id: crypto.randomUUID(),
    });
    assert.equal(stale.status, 409);
    assert.equal((await stale.json()).code, "stale_outfit");
    await openVersions.click();
    await expect(history.getByRole("listitem")).toHaveCount(
      versions.length + 1,
    );
    await expect(history.getByRole("listitem").first()).toContainText(
      "Restored version 1",
    );
    await expect(history.getByRole("listitem").first()).toContainText(
      "Current",
    );
    await page.keyboard.press("Escape");
    const outsider = checked(
      await user
        .from("vp_outfit_versions")
        .select("version_id")
        .neq("owner_id", owner)
        .limit(1),
    );
    assert.equal(outsider.length, 0);
    if (stage === "versions") {
      checked(
        await admin
          .from("vp_garments")
          .delete()
          .eq("owner_id", owner)
          .eq("id", garments[1].id),
      );
      await page.reload();
      const pieces = page.getByRole("list", { name: "Outfit pieces" });
      await expect(pieces.getByRole("listitem")).toHaveCount(ids.length);
      await expect(
        pieces.getByText(garments[1].name, { exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Wore this" }),
      ).toBeDisabled();
    }
    console.log(
      "Verified private outfit version history, exact garment and image restoration, persistence, retry safety and a stale restore.",
    );
  }
} finally {
  await browser.close();
  if (owner) {
    for (let i = 0; i < 115; i++) {
      const busy = checked(
        await admin
          .from("vp_image_jobs")
          .select("id")
          .eq("owner_id", owner)
          .in("status", ["queued", "running"]),
      );
      if (!busy.length) break;
      await new Promise((r) => setTimeout(r, 2000));
    }
    for (const table of ["vp_outfits", "vp_outfit_versions"]) {
      for (const row of checked(
        await admin.from(table).select("preview_path").eq("owner_id", owner),
      ))
        if (row.preview_path) objects.add(row.preview_path);
    }
    if (objects.size)
      checked(await admin.storage.from("vp-garments").remove([...objects]));
    checked(await admin.auth.admin.deleteUser(owner));
  }
}
