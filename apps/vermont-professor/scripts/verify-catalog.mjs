import { verifyGarmentCare } from "./verify-garment-care.mjs";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { chromium, expect } from "@playwright/test";
import { exportWardrobe, restoreWardrobe } from "./backup.mjs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { sample } from "./verify-references.mjs";
const target = new URL(process.env.VP_VERIFY_URL);
assert.ok(
  target.protocol === "https:" &&
    /^(?:professor\.a1design\.app|[a-z0-9-]+--a1design-professor\.netlify\.app)$/.test(
      target.hostname,
    ),
);
const opts = { auth: { persistSession: false } },
  client = (key) => createClient(process.env.SUPABASE_URL, key, opts),
  db = client(process.env.SUPABASE_SERVICE_ROLE_KEY),
  day = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/New_York",
  }).format(new Date());
const checked = (r) => {
    assert.ifError(r.error);
    return r.data;
  },
  password = crypto.randomUUID() + "Qa1!",
  users = [];
async function member() {
  const email = "vp-list-" + crypto.randomUUID() + "@example.com";
  const u = checked(
    await db.auth.admin.createUser({ email, password, email_confirm: true }),
  ).user;
  users.push(u.id);
  checked(await db.from("vp_members").insert({ user_id: u.id }));
  const c = client(process.env.SUPABASE_ANON_KEY);
  return {
    email,
    id: u.id,
    token: checked(await c.auth.signInWithPassword({ email, password })).session
      .access_token,
  };
}
async function call(w, route, body) {
  const form = body instanceof FormData;
  const r = await fetch(new URL("/api/" + route, target), {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + w.token,
      "X-Wardrobe-Time-Zone": "America/New_York",
      ...(!form && body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? (form ? body : JSON.stringify(body)) : undefined,
  });
  return { status: r.status, data: await r.json() };
}
async function ok(w, route, body) {
  const r = await call(w, route, body);
  assert.equal(
    r.status,
    200,
    route + " " + JSON.stringify(r.data).slice(0, 550),
  );
  return r.data;
}
const form = (fields) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};
async function clean(bucket, prefix) {
  const store = db.storage.from(bucket);
  const rows = checked(await store.list(prefix, { limit: 1000 }));
  for (const row of rows) {
    const path = prefix + "/" + row.name;
    if (row.id) checked(await store.remove([path]));
    else await clean(bucket, path);
  }
}
const browser = await chromium.launch({ channel: "chrome" });
try {
  const me = await member(),
    other = await member(),
    ws = () => ok(me, "workspace?day=" + day);
  const baseIds = [];
  for (const [name, category] of [
    ["White shirt", "top"],
    ["Navy trousers", "bottom"],
    ["Brown boots", "shoes"],
  ])
    baseIds.push(
      (await ok(me, "garments", form({ name, category, available: "true" })))
        .id,
    );
  const base = await ok(me, "outfits", {
    action: "manual",
    day,
    occasion: "Museum visit",
    ids: baseIds,
  });
  const edit = {
    action: "adjust",
    day,
    outfit: base.id,
    request_id: crypto.randomUUID(),
    version: null,
    prompt:
      "Add an emerald dragonfly brooch. I do not own one. Keep every other piece.",
  };
  const result = await ok(me, "outfits", edit);
  assert.equal((await ok(me, "outfits", edit)).id, result.id);
  let state = await ws();
  const proposal = state.proposedItems.find((g) =>
    /brooch|dragonfly/i.test(g.name),
  );
  assert.ok(proposal, "A named missing piece is saved with the outfit");
  assert.equal(
    state.garments.some((g) => g.id === proposal.id),
    false,
  );
  assert.equal(
    state.outfit.vp_outfit_pieces.filter((p) => p.garment_id === proposal.id)
      .length,
    1,
  );
  assert.deepEqual(
    state.outfit.vp_outfit_pieces
      .filter((p) => p.garment_id !== proposal.id)
      .map((p) => p.garment_id),
    baseIds,
  );
  const wish = () => ok(me, "catalog-items?list=wishlist"),
    shop = () => ok(me, "catalog-items?list=shopping");
  assert.equal(
    (await wish()).items.filter((x) => x.id === proposal.id).length,
    1,
  );
  assert.equal(
    (await ok(other, "catalog-items?list=wishlist")).items.length,
    0,
  );
  assert.equal(
    (
      await call(other, "catalog-items", {
        action: "wardrobe",
        id: proposal.id,
      })
    ).status,
    404,
  );
  assert.ok(
    (await call(me, "outfits", { action: "wear", day, outfit: result.id }))
      .status >= 400,
  );
  console.log(
    "A live stylist adjustment added the named unowned garment to the outfit and wishlist once, retained each owned piece, and kept the proposal out of wear history.",
  );
  const cat = await ok(me, "wardrobe-categories", { name: "Alterations" }),
    added = "2026-10-01";
  const editForm = form({
    id: proposal.id,
    updated_at: proposal.updated_at,
    name: proposal.name,
    category: "accessory",
    collection: cat.id,
    available: "false",
    date_added: added,
    details: JSON.stringify({
      materials: ["Brass"],
      subcategory: "Brooch",
      tags: ["Needs tailoring", "Under evaluation", "Custom test tag"],
    }),
  });
  await ok(me, "garments", editForm);
  const image = await sample("sweater");
  await ok(
    me,
    "garment-photos",
    form({
      garment: proposal.id,
      action: "add",
      photo_id: crypto.randomUUID(),
      photo: new File([image], "item.png", { type: "image/png" }),
    }),
  );
  const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
    }),
    page = await ctx.newPage();
  await page.goto(target.origin + "/wishlist");
  await page.getByLabel("Email address").fill(me.email);
  await page.locator("input[name=password]").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  let tile = page.getByRole("listitem").filter({
    has: page.getByRole("heading", { name: proposal.name, exact: true }),
  });
  const more = "More actions for " + proposal.name;
  const menu = page.getByRole("dialog", { name: more });
  await tile.getByRole("button", { name: more }).click();
  await menu.getByRole("button", { name: "Add to shopping list" }).click();
  await page.getByText("Added to Shopping.", { exact: true }).waitFor();
  await tile.getByRole("button", { name: more }).click();
  await expect(
    menu.getByRole("button", { name: "On shopping list" }),
  ).toBeDisabled();
  await page.goto(target.origin + "/shopping");
  tile = page.getByRole("listitem").filter({
    has: page.getByRole("heading", { name: proposal.name, exact: true }),
  });
  await tile.getByText("Bought", { exact: true }).click();
  await expect(tile.getByRole("checkbox")).toBeChecked();
  await expect.poll(async () => (await shop()).items[0].bought).toBe(true);
  await tile.getByRole("button", { name: more }).click();
  await menu
    .getByRole("button", { name: "Add to wardrobe", exact: true })
    .click();
  await page.getByText("Added to Wardrobe.", { exact: true }).waitFor();
  let owned = (await ws()).garments.find((g) => g.id === proposal.id);
  assert.equal(owned.date_added, added);
  assert.equal(owned.source_details.collection.id, cat.id);
  assert.ok(owned.source_details.wearer.tags.includes("Custom test tag"));
  assert.equal((await fetch(owned.photo_url)).status, 200);
  assert.equal((await shop()).items.length, 0);
  assert.equal((await wish()).items.length, 0);
  await ok(me, "outfits", {
    action: "wear",
    outfit: result.id,
    day,
    feedback: "Comfortable.",
  });
  await page.goto(target.origin + "/wardrobe/" + owned.id);
  await page.getByRole("button", { name: "Move to wishlist" }).click();
  await page.waitForURL("**/wishlist");
  await page.getByRole("button", { name: more }).click();
  await menu
    .getByRole("button", { name: "Add to wardrobe", exact: true })
    .click();
  await page.getByText("Added to Wardrobe.", { exact: true }).waitFor();
  await page.goto(target.origin + "/wardrobe/" + owned.id);
  await page.getByRole("button", { name: "Delete item", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete item", exact: true })
    .click();
  await page.waitForURL("**/wardrobe");
  state = await ws();
  assert.equal(
    state.garments.some((g) => g.id === owned.id),
    false,
  );
  assert.ok(state.wears.some((w) => w.pieces.some((p) => p.id === owned.id)));
  assert.deepEqual((await wish()).items, []);
  console.log(
    "Verified wishlist to shopping, persistent purchase state, promotion to Wardrobe, return to Wishlist, deletion and retained historical wear. Date, category, tags, photos and identity survived transfers.",
  );
  const tagId = await verifyGarmentCare({
    me,
    other,
    garment: baseIds[0],
    day,
    ok,
    call,
    page,
    target,
  });
  await ok(me, "sizing", {
    unit: "in",
    sizes: { shirt: "L" },
    measurements: { chest: 106.68 },
    notes: "Prefer room through the shoulders.",
  });
  await page.goto(target.origin + "/shopping");
  await page.getByRole("link", { name: "Evaluate an item" }).click();
  await expect(page).toHaveURL(target.origin + "/shopping/evaluate");
  const evaluator = page.getByRole("main");
  await evaluator.getByLabel("Item photo").setInputFiles({
    name: "knit.png",
    mimeType: "image/png",
    buffer: Buffer.from(await image.arrayBuffer()),
  });
  await evaluator
    .getByLabel("Price, label or fit questions")
    .fill("The item is a blue sweater. The tag says size M, asking price $15.");
  await evaluator.getByRole("button", { name: "Evaluate photo" }).click();
  const metric = (label) =>
    evaluator
      .locator("dl > div")
      .filter({ has: page.getByText(label, { exact: true }) })
      .getByRole("definition");
  const recommendation = metric("Purchase recommendation");
  await expect(recommendation).toHaveText(/^(?:Buy|Skip) this item\. \S/, {
    timeout: 90000,
  });
  const decision = await recommendation.locator("strong").innerText();
  await expect(metric("Purchase score")).toHaveText(/^(?:10|[0-9]) out of 10$/);
  await expect(metric("Identification confidence")).toHaveText(
    /^(?:100|[1-9]?[0-9])% · .+/,
  );
  await expect(evaluator.getByText(/Shirt size L/).first()).toBeVisible();
  await evaluator.getByRole("button", { name: "Add to wardrobe" }).click();
  const review = page.getByRole("dialog", { name: "Add garment" });
  await review.getByLabel("Garment name").fill("Evaluator blue sweater");
  await review.getByRole("button", { name: "Save garment" }).click();
  await page.getByText("Added to Wardrobe.", { exact: true }).waitFor();
  const evaluated = (await ws()).garments.find(
    (g) => g.name === "Evaluator blue sweater",
  );
  assert.ok(evaluated.note.includes(decision));
  assert.ok(
    evaluated.photo_url &&
      evaluated.date_added &&
      evaluated.source_details.wearer.tags.includes("Under evaluation"),
  );
  console.log(
    "Verified live photo evaluation and reviewing and saving the evaluated item, photo, date and tags to Wardrobe.",
  );
  const scratch = await mkdtemp(path.join(tmpdir(), "vp-archive-"));
  try {
    const reportId = crypto.randomUUID();
    await ok(me, "reports", {
      id: reportId,
      title: "Archive check",
      kind: "bug",
      details: "Verify private report round trip.",
      page: "/wardrobe",
    });
    const dir = path.join(scratch, "backup");
    await exportWardrobe(db, me.id, dir);
    checked(await db.from("vp_members").delete().eq("user_id", me.id));
    for (const b of ["vp-history-imports", "vp-garments"])
      await clean(b, me.id);
    await restoreWardrobe(db, me.id, dir);
    const care = await ok(me, "garment-care?id=" + baseIds[0]);
    assert.equal(care.tags[0].id, tagId);
    assert.equal(care.stats.sinceWash, 1);
    assert.equal(care.record.interval_wears, 2);
    assert.equal((await fetch(care.tags[0].url)).status, 200);
    assert.equal((await ok(me, "sizing")).sizes.shirt, "L");
    assert.equal((await ok(me, "reports")).reports[0].id, reportId);
    const restored = (await ws()).garments.find((g) => g.id === evaluated.id);
    assert.ok(restored.photo_url);
    assert.equal(restored.date_added, evaluated.date_added);
    assert.equal((await shop()).items.length, 0);
    assert.ok(
      (await ws()).wears.some((w) =>
        w.pieces.some((p) => p.id === proposal.id),
      ),
    );
    console.log(
      "Verified a private backup and restore of item states, tags, photo bytes, historical wear, and member reports.",
    );
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
} finally {
  await browser.close();
  for (const u of users) {
    for (const b of ["vp-history-imports", "vp-garments"]) await clean(b, u);
    checked(await db.auth.admin.deleteUser(u));
  }
}
