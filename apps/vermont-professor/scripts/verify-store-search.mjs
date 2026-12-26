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
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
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
    .getByText("Shopping preferences saved.", { exact: true })
    .waitFor();
  const saved = await prefs(owner);
  assert.deepEqual(
    new Set(saved.stores),
    new Set(["Amazon", "Poshmark", "Depop", "Patagonia"]),
  );
  assert.deepEqual(saved.customStores, [
    { name: "Patagonia", domain: "patagonia.com", kind: "new" },
  ]);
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
  await page.goto(new URL("/wishlist", target).href);
  await page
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
      .remove([id + "/shopping-preferences.json"]);
    checked(await db.auth.admin.deleteUser(id));
  }
}
