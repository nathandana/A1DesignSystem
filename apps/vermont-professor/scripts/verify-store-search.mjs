import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const target = new URL(process.env.VP_VERIFY_URL);
assert.ok(
  target.protocol === "https:" &&
    /^(?:professor\.a1design\.app|[a-z0-9-]+--a1design-professor\.netlify\.app)$/.test(
      target.hostname,
    ),
);
const connection = (key) =>
  createClient(process.env.SUPABASE_URL, key, {
    auth: { persistSession: false },
  });
const db = connection(process.env.SUPABASE_SERVICE_ROLE_KEY);
const checked = (r) => {
  assert.ifError(r.error);
  return r.data;
};
const accounts = [];
const password = crypto.randomUUID() + "A2!";
async function member() {
  const email = "vp-store-check-" + crypto.randomUUID() + "@example.com";
  const { user } = checked(
    await db.auth.admin.createUser({ email, password, email_confirm: true }),
  );
  accounts.push(user.id);
  checked(await db.from("vp_members").insert({ user_id: user.id }));
  const { session } = checked(
    await connection(process.env.SUPABASE_ANON_KEY).auth.signInWithPassword({
      email,
      password,
    }),
  );
  return { id: user.id, email, token: session.access_token };
}
function api(path, token, body) {
  return fetch(new URL("/api/" + path, target), {
    method: body ? "POST" : "GET",
    headers: {
      ...(token && { Authorization: "Bearer " + token }),
      "Content-Type": "application/json",
    },
    body: body && JSON.stringify(body),
  });
}
const browser = await chromium.launch({ channel: "chrome" });
try {
  const owner = await member(),
    other = await member();
  const prefPath = "style-studio?collection=shopping";
  async function prefs(account) {
    const res = await api(prefPath, account.token);
    assert.equal(res.status, 200);
    return res.json();
  }
  const first = await prefs(owner);
  assert.deepEqual(first.stores, ["Poshmark", "eBay", "Amazon"]);
  const item = checked(
    await db
      .from("vp_garments")
      .insert({
        owner_id: owner.id,
        name: "Better Sweater fleece jacket",
        brand: "Patagonia",
        category: "layer",
        available: false,
        catalog_state: "wishlist",
      })
      .select("id")
      .single(),
  );
  const request = {
    id: item.id,
    query: "Better Sweater jacket",
    kind: "new",
    store: "Patagonia",
  };
  assert.equal((await api("store-search", null, request)).status, 401);
  assert.equal((await api("store-search", other.token, request)).status, 404);
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await page.goto(new URL("/settings#shopping-preferences", target).href);
  await page.getByLabel("Email address").fill(owner.email);
  await page.locator("input[name=password]").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("checkbox", { name: "Poshmark", exact: true }),
  ).toBeChecked();
  await expect(
    page.getByRole("checkbox", { name: "Amazon", exact: true }),
  ).toBeChecked();
  await page.getByText("eBay", { exact: true }).click();
  await page.getByText("Depop", { exact: true }).click();
  await page.getByRole("button", { name: "Add custom store" }).click();
  await page.getByLabel("Store name", { exact: true }).fill("Patagonia");
  await page
    .getByLabel("Website domain (optional)", { exact: true })
    .fill("https://www.patagonia.com/");
  await page.getByLabel("What this store sells").selectOption("new");
  await page.getByLabel("Preferred condition").selectOption("New");
  await page.getByRole("button", { name: "Save shopping preferences" }).click();
  await page
    .getByText(/^(?:Shopping preferences saved|Store preferences saved)[.]/)
    .last()
    .waitFor({ timeout: 65000 });
  const saved = await prefs(owner);
  assert.deepEqual(
    new Set(saved.stores),
    new Set(["Amazon", "Poshmark", "Depop", "Patagonia"]),
  );
  assert.deepEqual(
    saved.customStores.map(({ name, domain, kind, channel }) => ({
      name,
      domain,
      kind,
      channel,
    })),
    [
      {
        name: "Patagonia",
        domain: "patagonia.com",
        kind: "new",
        channel: "online",
      },
    ],
  );
  const { customStores, ...legacy } = saved;
  const oldSave = await api("style-studio", owner.token, {
    action: "shopping",
    preferences: legacy,
  });
  assert.equal(oldSave.status, 200);
  assert.deepEqual((await oldSave.json()).customStores, customStores);
  await page.reload();
  await expect(
    page.getByRole("checkbox", { name: "eBay", exact: true }),
  ).not.toBeChecked();
  await expect(page.getByLabel("Store name", { exact: true })).toHaveValue(
    "Patagonia",
  );
  assert.deepEqual((await prefs(other)).stores, first.stores);
  await expect(page).toHaveURL(/\/settings\/shopping-preferences$/);
  await page.getByRole("link", { name: "All settings" }).click();
  const sections = page.getByRole("navigation", { name: "Settings sections" });
  await expect(sections.getByRole("link")).toHaveCount(7);
  const destinations = await sections.getByRole("link").allTextContents();
  for (const title of destinations) {
    await sections
      .getByRole("link", { name: title.trim(), exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: title.trim(), level: 1, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("main").getByRole("heading", { level: 1 }),
    ).toHaveCount(1);
    await page.goBack();
    await expect(sections).toBeVisible();
  }
  await sections.getByRole("link", { name: "Measurements and sizes" }).click();
  await page
    .getByRole("button", { name: "Edit measurements and sizes" })
    .click();
  const sizes = page.getByRole("dialog", {
    name: "Edit measurements and sizes",
  });
  await sizes.getByLabel("Shirt neck size", { exact: true }).selectOption("16");
  await sizes.getByLabel("Shirt size", { exact: true }).selectOption("L");
  await sizes
    .getByLabel("Jacket size", { exact: true })
    .selectOption({ label: "Enter a custom value…" });
  await sizes.getByLabel("Custom jacket size").fill("Tailor 4, short");
  await sizes.getByLabel("Sizing section").selectOption("Footwear");
  await sizes.getByLabel("Shoe size", { exact: true }).selectOption("10");
  await sizes.getByLabel("Shoe width", { exact: true }).selectOption("EE");
  await sizes.getByLabel("Shoe sizing system").selectOption("US men's");
  await sizes.getByLabel("Sizing section").selectOption("Body measurements");
  await sizes.getByLabel("Neck circumference (in)", { exact: true }).fill("16");
  await sizes.getByLabel("Measurement units").selectOption("cm");
  await expect(
    sizes.getByLabel("Neck circumference (cm)", { exact: true }),
  ).toHaveValue("40.64");
  await sizes
    .getByRole("button", { name: "Save measurements and sizes" })
    .click();
  await page
    .getByText("Measurements and sizes saved.", { exact: true })
    .waitFor();
  assert.equal(
    (await (await api("sizing", owner.token)).json()).measurements.neck,
    40.64,
  );
  const storedSizes = (await (await api("sizing", owner.token)).json()).sizes;
  assert.equal(storedSizes.shirt, "L");
  assert.equal(storedSizes.jacket, "Tailor 4, short");
  assert.deepEqual((await (await api("sizing", other.token)).json()).sizes, {});
  await page.reload();
  await page
    .getByRole("button", { name: "Edit measurements and sizes" })
    .click();
  await expect(sizes.getByLabel("Shirt size", { exact: true })).toHaveValue(
    "L",
  );
  await expect(sizes.getByLabel("Custom jacket size")).toHaveValue(
    "Tailor 4, short",
  );
  await sizes.getByLabel("Custom jacket size").clear();
  await sizes.getByLabel("Custom jacket size").pressSequentially("M tailored");
  await expect(sizes.getByLabel("Custom jacket size")).toHaveValue(
    "M tailored",
  );
  const sizeAudit = await new AxeBuilder({ page })
    .include('dialog[open], [role="dialog"]')
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  assert.deepEqual(
    sizeAudit.violations.map((v) => v.id),
    [],
  );
  await sizes.getByRole("button", { name: "Cancel" }).click();
  if (process.argv.includes("--live")) {
    const advice = await api("style-studio", owner.token, {
      action: "shopping_chat",
      prompt:
        "Add brown hiking boots to Shopping using my usual shoe size and width.",
    });
    assert.equal(advice.status, 200);
    const boot = (await advice.json()).items[0];
    assert.match(boot.size, /10/);
    assert.match([boot.size, boot.note].join(" "), /EE/);
    await page.goto(new URL("/settings/shopping-preferences", target).href);
    await page
      .getByLabel("Shopping request", { exact: true })
      .fill(
        "Add Goodwill on Main Street as my local in-person thrift store, and remove Amazon. Keep all other preferences.",
      );
    await page.getByRole("button", { name: "Apply shopping request" }).click();
    await page
      .getByText("Review the suggested preferences before saving.")
      .waitFor({ timeout: 65000 });
    await page
      .getByRole("button", { name: "Save shopping preferences" })
      .click();
    await expect
      .poll(
        async () =>
          (await prefs(owner)).customStores.some(
            (s) => /Goodwill/i.test(s.name) && s.channel === "physical",
          ),
        { timeout: 65000 },
      )
      .toBe(true);
    const natural = await prefs(owner);
    assert.ok(!natural.stores.includes("Amazon"));
    assert.ok(natural.stores.includes("Patagonia"));
    assert.equal(natural.condition, "New");
    await page.goto(new URL("/shopping", target).href);
    await page.getByRole("button", { name: "Search all stores" }).click();
    const general = page.getByRole("dialog", { name: "Search stores" });
    await general.getByLabel("Item condition").selectOption("resale");
    await general.getByLabel("Search for").fill("Find me brown loafers");
    await expect(
      general.getByText(/Shoe size 10.*Shoe width EE/),
    ).toBeVisible();
    await expect(
      general.getByRole("link", { name: /Goodwill/i }),
    ).toHaveAttribute("href", /google.com\/maps/);
    await expect(
      general.getByRole("link", { name: "Poshmark", exact: true }),
    ).toHaveAttribute("href", /EE/);
    await general
      .getByRole("switch", { name: "Use my saved sizes" })
      .press("Space");
    await expect(
      general.getByRole("link", { name: "Poshmark", exact: true }),
    ).not.toHaveAttribute("href", /EE/);
    assert.equal(
      (
        await api("style-studio", owner.token, {
          action: "shopping",
          preferences: saved,
        })
      ).status,
      200,
    );
  }
  const garment = checked(
    await db
      .from("vp_garments")
      .insert({
        owner_id: owner.id,
        name: "Everyday green cardigan",
        category: "layer",
        available: true,
      })
      .select("id")
      .single(),
  );
  await page.goto(new URL("/wardrobe/" + garment.id, target).href);
  await page.getByRole("button", { name: "Shop for an upgrade" }).click();
  await page
    .getByLabel("What do you like about this garment?")
    .fill("The moss green color");
  await page
    .getByLabel("What would you improve?")
    .fill("A softer wool and stronger cuffs");
  await page.getByRole("button", { name: "Save upgrade request" }).click();
  const upgradeLink = page.getByRole("link", { name: "your shopping list" });
  await expect(upgradeLink).toHaveAttribute("href", /tab=shopping#item-/);
  const childId = (await upgradeLink.getAttribute("href")).split("item-")[1];
  const retry = {
    action: "request-upgrade",
    id: garment.id,
    likes: "The moss green color",
    improve: "A softer wool and stronger cuffs",
  };
  const concurrent = await Promise.all([
    api("catalog-items", owner.token, retry),
    api("catalog-items", owner.token, retry),
  ]);
  for (const response of concurrent) {
    assert.equal(response.status, 200);
    assert.equal((await response.json()).id, childId);
  }
  assert.equal((await api("catalog-items", other.token, retry)).status, 404);
  const original = checked(
    await db
      .from("vp_garments")
      .select("catalog_state,available,source_details")
      .eq("id", garment.id)
      .single(),
  );
  assert.equal(original.catalog_state, "wardrobe");
  assert.ok(
    original.available &&
      original.source_details.wearer.tags.includes("Upgrade candidate"),
  );
  await upgradeLink.click();
  const card = page.getByRole("listitem").filter({
    has: page.getByRole("link", { name: "Everyday green cardigan" }),
  });
  await expect(card).toHaveCount(1);
  await expect(card.getByText("Shirt size L", { exact: true })).toBeVisible();
  await expect(
    card.getByText("A softer wool and stronger cuffs"),
  ).toBeVisible();
  checked(
    await db.from("vp_garments").insert({
      owner_id: owner.id,
      category: "top",
      name: "Original tee",
      source_details: { wearer: { tags: ["upgrade candidate"] } },
    }),
  );
  const tagged = await (
    await api("catalog-items?list=shopping", owner.token)
  ).json();
  assert.ok(
    tagged.items.some((g) => g.source_details.original_name === "Original tee"),
  );
  console.log(
    "Verified saved sizes, measurement conversion, linked upgrade requests, repeated submissions, tagging and account isolation.",
  );
  await page.goto(new URL("/wishlist", target).href);
  await page
    .getByRole("listitem")
    .filter({ hasText: "Better Sweater fleece jacket" })
    .getByRole("button", { name: /More actions for/ })
    .click();
  await page
    .getByRole("dialog", { name: /More actions for/ })
    .getByRole("button", { name: "Search stores", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "Search stores" });
  await expect(dialog.getByLabel("Item condition")).toHaveValue("new");
  await expect(
    dialog.getByRole("link", { name: "Amazon", exact: true }),
  ).toHaveAttribute("href", /www\.amazon\.com\/s\?k=/);
  await expect(
    dialog.getByRole("link", { name: "Poshmark", exact: true }),
  ).toHaveCount(0);
  await dialog.getByLabel("Search in").selectOption("Patagonia");
  const scan = await new AxeBuilder({ page })
    .include('dialog[open], [role="dialog"]')
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  assert.deepEqual(
    scan.violations.map((v) => v.id),
    [],
  );
  if (process.argv.includes("--live")) {
    async function find() {
      const response = page.waitForResponse(
        (r) =>
          r.url().endsWith("/api/store-search") &&
          r.request().method() === "POST",
        { timeout: 60000 },
      );
      await dialog.getByRole("button", { name: "Find listings" }).click();
      const received = await response;
      const found = await received.json();
      assert.equal(received.status(), 200, found.error);
      return found;
    }
    let found = await find();
    if (!found.listings.length) {
      await expect(
        dialog.getByText(/No matching product listings were found/),
      ).toBeVisible();
      const useSizes = dialog.getByRole("switch", {
        name: "Use my saved sizes",
      });
      if ((await useSizes.count()) && (await useSizes.isChecked()))
        await useSizes.press("Space");
      await dialog.getByLabel("Search for").fill("Patagonia Nano Puff Jacket");
      found = await find();
    }
    assert.ok(
      found.listings.length > 0,
      "Expected a live individual Patagonia listing.",
    );
    assert.ok(
      found.listings.every(
        (v) =>
          v.store === "Patagonia" &&
          /(^|\.)patagonia\.com$/.test(new URL(v.url).hostname),
      ),
    );
    await expect(
      dialog
        .getByRole("link", { name: found.listings[0].title, exact: true })
        .first(),
    ).toBeVisible();
    const usage = checked(
      await db
        .from("vp_ai_usage")
        .select("reserved_micro_usd,cost_micro_usd,status")
        .eq("owner_id", owner.id)
        .eq("model", "gpt-5.4-mini")
        .order("created_at", { ascending: false })
        .limit(1)
        .single(),
    );
    assert.equal(usage.status, "completed");
    assert.ok(
      usage.cost_micro_usd >= 10000 &&
        usage.cost_micro_usd <= usage.reserved_micro_usd,
    );
    console.log(
      "Verified " +
        found.listings.length +
        " live product links from the custom retailer and settlement of the search fee.",
    );
  }
  await dialog.getByLabel("Item condition").selectOption("resale");
  await expect(
    dialog.getByRole("link", { name: "Poshmark", exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("link", { name: "Depop", exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("link", { name: "Amazon", exact: true }),
  ).toHaveCount(0);
  assert.equal(
    (
      await api("store-search", owner.token, {
        ...request,
        store: "eBay",
        kind: "resale",
      })
    ).status,
    409,
  );
  const clear = await api("style-studio", owner.token, {
    action: "shopping",
    preferences: { ...saved, stores: [], customStores: [] },
  });
  assert.equal(clear.status, 200);
  await page.reload();
  await page
    .getByRole("listitem")
    .filter({ hasText: "Better Sweater fleece jacket" })
    .getByRole("button", { name: /More actions for/ })
    .click();
  await page
    .getByRole("dialog", { name: /More actions for/ })
    .getByRole("button", { name: "Search stores", exact: true })
    .click();
  await dialog
    .getByText("Choose stores for this condition in Shopping preferences.")
    .waitFor();
  await expect(
    dialog.getByRole("button", { name: "Find listings" }),
  ).toHaveCount(0);
  console.log(
    "Verified mobile store settings, optional suggestions, custom stores, legacy saves, account isolation, condition filters, pricing, accessibility and empty selection.",
  );
} finally {
  await browser.close();
  for (const id of accounts) {
    await db.storage
      .from("vp-history-imports")
      .remove([id + "/shopping-preferences.json", id + "/sizing.json"]);
    checked(await db.auth.admin.deleteUser(id));
  }
}
