import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import { sample } from "./verify-references.mjs";
import { setTimeout as wait } from "node:timers/promises";
const origin = new URL(process.env.VP_VERIFY_URL || "http://127.0.0.1:5219");
assert.ok(
  ["127.0.0.1", "localhost", "professor.a1design.app"].includes(
    origin.hostname,
  ) || /^[a-z0-9-]+--a1design-professor\.netlify\.app$/.test(origin.hostname),
);
const folder = process.env.VP_ARTIFACT_DIR || "test-results/roadmap";
await mkdir(folder, { recursive: true });
const db = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } },
  ),
  anon = () =>
    createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
      auth: { persistSession: false },
    });
const ids = [],
  clients = [],
  email = "vp-quiz-" + crypto.randomUUID() + "@example.com",
  password = crypto.randomUUID() + "tQ8!",
  checked = (r) => {
    assert.ifError(r.error);
    return r.data;
  };
const browser = await chromium.launch({ channel: "chrome", headless: true });
const guestContext = await browser.newContext({
  viewport: { width: 390, height: 844 },
});
const page = await guestContext.newPage();
const photos = await sharp({
  create: { width: 32, height: 48, channels: 3, background: "#557066" },
})
  .png()
  .toBuffer();
const day = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/New_York",
  }).format(new Date()),
  future = new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10);
async function user(label, meta) {
  const e =
    label === "quiz" ? email : "vp-" + crypto.randomUUID() + "@example.com";
  const u = checked(
    await db.auth.admin.createUser({
      email: e,
      password,
      email_confirm: true,
      user_metadata: meta,
    }),
  ).user;
  ids.push(u.id);
  return { u, e };
}
async function sign(e) {
  const c = anon();
  const { session } = checked(
    await c.auth.signInWithPassword({ email: e, password }),
  );
  clients.push(c);
  return session.access_token;
}
async function call(route, token, body, method) {
  const isForm = body instanceof FormData;
  const r = await fetch(new URL("/api/" + route, origin), {
    method: method || (body ? "POST" : "GET"),
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      "X-Wardrobe-Time-Zone": "UTC",
      ...(!isForm && body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });
  return { status: r.status, payload: await r.json() };
}
async function ok(route, t, b, m) {
  const { status, payload } = await call(route, t, b, m);
  assert.equal(
    status,
    200,
    route + " " + JSON.stringify(payload).slice(0, 420),
  );
  return payload;
}
const form = (pairs) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(pairs)) f.set(k, v);
  return f;
};
async function clearStorage(bucket, prefix) {
  const storage = db.storage.from(bucket);
  const listed = checked(await storage.list(prefix, { limit: 1000 }));
  for (const v of listed ?? []) {
    if (v.id) checked(await storage.remove([prefix + "/" + v.name]));
    else await clearStorage(bucket, prefix + "/" + v.name);
  }
}
try {
  await page.goto(origin.origin + "/onboarding");
  await page.getByRole("heading", { name: "Who are you styling?" }).waitFor();
  await expect(page.getByLabel("Email address")).toHaveCount(0);
  await page.getByText("Child", { exact: true }).click();
  await page.getByText("A mix", { exact: true }).click();
  await expect(
    page.getByRole("radio", { name: "Child", exact: true }),
  ).toBeChecked();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  for (const [i, label] of ["Casual", "Relaxed", "Soft", "Checks"].entries()) {
    await page.getByRole("radio", { name: label, exact: true }).check();
    if (i === 0) {
      await page.screenshot({ path: folder + "/quiz-phone.png" });
      const scan = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      assert.deepEqual(
        scan.violations.map((v) => v.id),
        [],
      );
    }
    await page
      .getByRole("button", {
        name: i === 3 ? "See my style brief" : "Continue",
        exact: true,
      })
      .click();
  }
  await page
    .getByLabel("Your style brief")
    .fill("Comfortable, colorful clothes for school and movement.");
  await page.reload();
  await expect(page.getByLabel("Your style brief")).toHaveValue(/school/);
  await page.getByRole("button", { name: "Continue to account" }).click();
  let own;
  await page.route("**/auth/v1/signup**", async (route) => {
    const body = route.request().postDataJSON();
    assert.equal(body.data.vp_style_quiz.age, "Child");
    assert.deepEqual(body.data.vp_style_quiz.scores, {
      formality: 2,
      silhouette: 4,
      contrast: 2,
      pattern: 4,
    });
    own = await user("quiz", body.data);
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(own.u),
    });
  });
  await page.getByLabel("Email address").fill(email);
  await page.locator("input[name=password]").fill(password);
  await page
    .getByRole("button", { name: "Create account and save style" })
    .click();
  await page.getByRole("heading", { name: "Check your email" }).waitFor();
  const token = await sign(email),
    other = await user("other", {}),
    otherToken = await sign(other.e);
  assert.equal((await call("workspace?day=" + day, token)).status, 403);
  checked(
    await db.from("vp_members").insert(ids.map((user_id) => ({ user_id }))),
  );
  const ws = () => ok("workspace?day=" + day, token);
  const state = await ws();
  assert.equal(state.quiz.range, "A mix");
  assert.equal(state.quiz.age, "Child");
  assert.doesNotMatch(state.profile, /menswear/i);
  console.log(
    "Guest quiz precedes sign-up, survives reload, and persists to a real private account across sessions. Email delivery simulated.",
  );
  const c = await ok("wardrobe-categories", token, { name: "Field days" });
  assert.equal(
    (await ok("wardrobe-categories", token, { name: "field days" })).id,
    c.id,
  );
  const source = form({
    inventory: new File(
      [
        [
          "Item ID,Original item description,Category,Status,Material",
          "T-01,Field jacket,Outerwear & Tailoring,Owned,70% cotton / 30% wool",
        ].join("\n"),
      ],
      "inventory.csv",
      { type: "text/csv" },
    ),
  });
  await ok("catalog-import", token, source);
  let g = (await ws()).garments[0];
  assert.equal(g.category, "outerwear");
  const edit = form({
    id: g.id,
    updated_at: g.updated_at,
    name: g.name,
    category: "outerwear",
    available: "true",
    collection: c.id,
    details: JSON.stringify({
      materials: ["Cotton", "Yak"],
      subcategory: "Field jacket",
      tags: ["Outdoor", "School"],
    }),
  });
  await ok("garments", token, edit);
  await ok("catalog-import", token, source);
  g = (await ws()).garments[0];
  assert.equal(g.source_details.collection.id, c.id);
  assert.deepEqual(g.source_details.wearer.materials, ["Cotton", "Yak"]);
  const p1 = crypto.randomUUID(),
    p2 = crypto.randomUUID();
  const add = (key) =>
    form({
      garment: g.id,
      action: "add",
      photo_id: key,
      photo: new File([photos], "sample.png", { type: "image/png" }),
    });
  await ok("garment-photos", token, add(p1));
  await ok("garment-photos", token, add(p2));
  await ok("garment-photos", token, add(p2));
  g = (await ws()).garments[0];
  assert.equal(g.photos.length, 2);
  assert.equal((await fetch(g.photos[1].url)).status, 200);
  await ok(
    "garment-photos",
    token,
    form({ garment: g.id, action: "primary", photo_id: p2 }),
  );
  assert.equal((await ws()).garments[0].photo_path, g.photos[1].path);
  assert.equal(
    (
      await call(
        "garment-photos",
        otherToken,
        form({ garment: g.id, action: "remove", photo_id: p1 }),
      )
    ).status,
    404,
  );
  const idsBySlot = {};
  for (const [category, name] of [
    ["top", "Blue cotton tee"],
    ["bottom", "Straight jeans"],
    ["shoes", "White sneakers"],
  ])
    idsBySlot[category] = (
      await ok("garments", token, form({ name, category, available: "true" }))
    ).id;
  const idsInPlan = Object.values(idsBySlot),
    plan = {
      day: future,
      occasion: "School trip",
      reason: "Light layers for the trip.",
      ids: [idsBySlot.top, idsBySlot.shoes],
      additions: ["Rain poncho", "Walking shoes"],
    },
    planId = crypto.randomUUID();
  const completed = await ok("style-studio", token, {
    action: "save-plan",
    id: planId,
    plan,
  });
  assert.deepEqual(new Set(completed.ids), new Set(idsInPlan));
  assert.deepEqual(completed.additions, ["Rain poncho"]);
  await ok("style-studio", token, { action: "schedule", id: planId });
  await ok("style-studio", token, { action: "schedule", id: planId });
  assert.equal(
    (await ok("workspace?day=" + future, token)).outfit.vp_outfit_pieces.length,
    3,
  );
  assert.equal(
    (await ok("style-studio?collection=plans", otherToken)).length,
    0,
  );
  const correction = crypto.randomUUID();
  await ok("style-studio", token, {
    action: "correct",
    id: correction,
    prompt: "School trip",
    answer: "Try a second layer.",
    preferred: "I like a removable layer.",
    approvedForTraining: true,
  });
  assert.equal(
    (await ok("style-studio?collection=corrections", token))[0]
      .approvedForTraining,
    true,
  );
  await ok(
    "weather-location",
    token,
    {
      coordinates: { latitude: 35.001, longitude: -81.026 },
      timezone: "America/New_York",
    },
    "PUT",
  );
  assert.equal((await ws()).forecastLocation.latitude, 35);
  const demoHistory = [
    {
      day,
      title: "Sample fit",
      kind: "fit_check",
      conversation: crypto.randomUUID(),
      note: "Wearer compared layers.",
      pieces: ["Jacket", "Tee"],
      photo: "sample.png",
    },
  ];
  const imports = db.storage.from("vp-history-imports");
  checked(
    await db.storage
      .from("vp-garments")
      .upload(own.u.id + "/history-preview/sample.png", photos, {
        contentType: "image/png",
      }),
  );
  checked(
    await imports.upload(
      own.u.id + "/outfits.json",
      JSON.stringify(demoHistory),
      { contentType: "application/json" },
    ),
  );
  checked(
    await imports.upload(
      own.u.id + "/wishlist.json",
      JSON.stringify([
        {
          id: "sample",
          name: "Rain shell",
          material: "Nylon",
          color: "Blue",
          price: "$30",
          size: "",
          note: "",
        },
      ]),
      { contentType: "application/json" },
    ),
  );
  assert.equal((await call("wear-history?source=chatgpt")).status, 401);
  assert.equal((await ok("wear-history?source=chatgpt", otherToken)).length, 0);
  assert.equal((await ok("wishlist-preview", otherToken)).items.length, 0);
  const h = await ok("wear-history?source=chatgpt", token);
  assert.equal(h.length, 1);
  assert.equal("conversation" in h[0], false);
  assert.equal((await fetch(h[0].imageUrl)).status, 200);
  assert.ok(
    (
      await clients[1].storage
        .from("vp-history-imports")
        .download(own.u.id + "/outfits.json")
    ).error,
  );
  const signedPage = await browser.newPage({
    timezoneId: "America/New_York",
    viewport: { width: 1365, height: 860 },
  });
  await signedPage.goto(origin.origin + "/wardrobe/" + g.id);
  await signedPage.getByLabel("Email address").fill(email);
  await signedPage.getByLabel("Password", { exact: false }).fill(password);
  await signedPage
    .getByRole("button", { name: "Sign in", exact: true })
    .click();
  await signedPage
    .getByRole("heading", { name: g.name, exact: true })
    .waitFor();
  await expect(
    signedPage.getByRole("button", { name: /View photo \d/ }),
  ).toHaveCount(2);
  await signedPage.getByRole("button", { name: /View photo 1/ }).click();
  await signedPage.getByRole("button", { name: "Use as cover" }).click();
  await signedPage.getByText("Cover photo updated.").waitFor();
  await signedPage.screenshot({
    path: folder + "/garment-desktop.png",
    fullPage: true,
  });
  const savedGallery = () =>
    ws().then((w) => w.garments.find((item) => item.id === g.id).photos);
  await signedPage.getByLabel("Choose garment photos").setInputFiles(
    ["back", "label"].map((name) => ({
      name: name + ".png",
      mimeType: "image/png",
      buffer: photos,
    })),
  );
  await signedPage
    .getByRole("button", { name: "Add photos", exact: true })
    .click();
  await signedPage.getByText("2 photos added.").waitFor();
  assert.equal((await savedGallery()).length, 4);
  await signedPage.goto(origin.origin + "/wardrobe");
  await signedPage
    .getByRole("button", { name: "Create category", exact: true })
    .click();
  await signedPage.getByLabel("Category name").fill("Trip layers");
  await signedPage
    .getByRole("button", { name: "Save category", exact: true })
    .click();
  await signedPage.getByText(/Trip layers is ready/).waitFor();
  await signedPage
    .getByRole("button", {
      name: new RegExp("Preview garment.*" + g.name, "i"),
    })
    .click();
  await signedPage
    .getByRole("link", { name: "Edit garment", exact: true })
    .click();
  await expect(signedPage).toHaveURL(new RegExp("/wardrobe/" + g.id + "/edit"));
  await expect(signedPage.getByRole("dialog")).toHaveCount(0);
  await signedPage.reload();
  await signedPage.getByText("Trip layers", { exact: true }).last().click();
  await signedPage
    .getByRole("button", { name: "Save garment", exact: true })
    .click();
  await signedPage.getByRole("dialog").waitFor({ state: "hidden" });
  await expect(signedPage.getByLabel("Search wardrobe")).toBeVisible();
  let moved = (await ws()).garments.find((item) => item.id === g.id);
  assert.equal(moved.source_details.collection.name, "Trip layers");
  assert.equal(moved.category, "outerwear");
  await signedPage
    .getByLabel("Category", { exact: true })
    .selectOption({ label: "Trip layers" });
  await expect(
    signedPage.getByRole("list", { name: "Garments" }).getByRole("listitem"),
  ).toHaveCount(1);
  const alternative = (
    await ok(
      "garments",
      token,
      form({ name: "Red tee", category: "top", available: "true" }),
    )
  ).id;
  await ok("outfits", token, {
    action: "manual",
    day,
    occasion: "School day",
    ids: idsInPlan,
  });
  await signedPage.goto(origin.origin + "/?tab=today");
  await signedPage
    .getByRole("button", { name: "View Blue cotton tee", exact: true })
    .click();
  await signedPage.getByRole("link", { name: "Edit wardrobe record" }).click();
  await expect(signedPage).toHaveURL(/edit[?]from=today/);
  await signedPage.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(signedPage).toHaveURL(origin.origin + "/?tab=today");
  await signedPage
    .getByRole("button", { name: "View Blue cotton tee", exact: true })
    .click();
  await signedPage
    .getByLabel("Choose a specific replacement")
    .selectOption(alternative);
  await signedPage
    .getByRole("button", { name: "Replace this piece", exact: true })
    .click();
  await signedPage
    .getByRole("button", { name: "View Red tee", exact: true })
    .waitFor();
  const actual = (await ws()).outfit.vp_outfit_pieces
    .sort((a, b) => a.position - b.position)
    .map((p) => p.garment_id);
  assert.deepEqual(
    actual,
    idsInPlan.map((id) => (id === idsBySlot.top ? alternative : id)),
  );
  assert.ok(
    (await ok("outfit-versions?day=" + day, token)).versions.length >= 2,
  );
  await signedPage.goto(origin.origin + "/history");
  await signedPage.getByRole("link", { name: new RegExp(h[0].title) }).click();
  await signedPage.getByRole("heading", { name: "From ChatGPT" }).waitFor();
  await expect(signedPage.locator('a[href*="chatgpt.com"]')).toHaveCount(0);
  await signedPage.goto(origin.origin + "/wishlist");
  await signedPage.getByRole("heading", { name: "Wishlist items" }).waitFor();
  await signedPage.getByRole("heading", { name: "Rain shell" }).waitFor();
  await ok(
    "garment-photos",
    token,
    form({ garment: g.id, action: "remove", photo_id: p2 }),
  );
  assert.equal(
    (await ws()).garments.find((item) => item.id === g.id).photos.length,
    3,
  );
  console.log(
    "Verified category moves, outerwear, material overrides after reimport, private gallery upload/retry/cover/removal, planning, corrections, weather and isolated worksheet/history previews.",
  );
  const savedOnlyId = crypto.randomUUID();
  const savedOnlyPath = own.u.id + "/" + savedOnlyId + "/generated/test.png";
  checked(
    await db.storage
      .from("vp-garments")
      .upload(savedOnlyPath, photos, { contentType: "image/png" }),
  );
  const savedOnly = checked(
    await db
      .from("vp_garments")
      .insert({
        id: savedOnlyId,
        owner_id: own.u.id,
        name: "Saved detail sweater",
        category: "top",
        generated_path: savedOnlyPath,
      })
      .select("id")
      .single(),
  );
  await signedPage.goto(origin.origin + "/wardrobe");
  const thumbnail = signedPage.getByRole("button", {
    name: /Saved detail sweater/i,
  });
  await thumbnail.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      thumbnail
        .locator(".garment-visual img")
        .evaluate((img) => img.naturalWidth),
    )
    .toBe(32);
  await thumbnail.click();
  const savedDialog = signedPage.getByRole("dialog", {
    name: "Saved detail sweater",
  });
  await expect
    .poll(() =>
      savedDialog
        .locator(".garment-quick-image img")
        .evaluate((img) => img.naturalWidth),
    )
    .toBe(32);
  const imageSize = await savedDialog
      .locator(".garment-quick-image img")
      .boundingBox(),
    column = await savedDialog.locator("dl").boundingBox();
  assert.ok(
    Math.abs(column.width - imageSize.width) <= 2 && imageSize.height > 180,
  );
  await savedDialog.getByRole("link", { name: "Open full details" }).click();
  await expect
    .poll(() =>
      signedPage
        .locator(".gallery-current")
        .evaluate((img) => img.naturalWidth),
    )
    .toBe(32);
  await signedPage
    .getByRole("link", { name: "Edit garment", exact: true })
    .click();
  await signedPage
    .getByLabel("Garment name", { exact: false })
    .fill("Unsaved edit");
  await signedPage.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(
    signedPage.getByRole("heading", {
      name: "Saved detail sweater",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    signedPage.getByRole("button", { name: "Remove selected photo" }),
  ).toHaveCount(0);
  assert.ok(signedPage.url().endsWith("/wardrobe/" + savedOnly.id));
  console.log(
    "Verified the existing saved garment image loads in the Wardrobe overview, quick dialog and full details when no uploaded photo exists.",
  );
  if (process.argv.includes("--ai")) {
    const draft = await ok(
      "style-studio",
      token,
      form({
        mode: "garment",
        prompt: "A blue cotton long-sleeve tee. The label says cotton.",
      }),
    );
    assert.equal(draft.category, "top");
    assert.ok(draft.materials.some((v) => /cotton/i.test(v)));
    const aiPlan = await ok(
      "style-studio",
      token,
      form({
        mode: "plan",
        prompt:
          "Plan an active family day outdoors, including ice skating, a zip line and a farm visit.",
        day: future,
      }),
    );
    const catalog = new Map(
      (await ws()).garments.map((g) => [g.id, g.category]),
    );
    const roles = [
      ...aiPlan.ids.map((id) => catalog.get(id)),
      ...Object.values(aiPlan.additionCategories),
    ];
    assert.ok(
      roles.includes("one_piece") ||
        (roles.includes("top") && roles.includes("bottom")),
    );
    assert.equal(roles.filter((r) => r === "shoes").length, 1);
    const advice = await ok(
      "style-studio",
      token,
      form({
        mode: "fit",
        prompt: "Which fit details can you judge from this fabric sample?",
        photo: new File([photos], "cloth.png", { type: "image/png" }),
      }),
    );
    assert.ok(advice.uncertainty || advice.adjustment);
    assert.ok(
      advice.rating === null ||
        (Number.isInteger(advice.rating) &&
          advice.rating >= 1 &&
          advice.rating <= 10),
    );
    console.log(
      "Live model returned a reviewable garment draft, dated plan and photo-based fit advice.",
    );
  }
  if (process.argv.includes("--views")) {
    const front = await sample("front"),
      side = await sample("side"),
      mainRef = crypto.randomUUID(),
      extraRef = crypto.randomUUID();
    for (const [id, label, view, img] of [
      [mainRef, "Full length", "full_length", front],
      [extraRef, "Side", "side", side],
    ]) {
      await ok(
        "reference-photos",
        token,
        form({
          action: "add",
          id,
          label,
          view_kind: view,
          photo: new File([img], "reference.png", { type: "image/png" }),
        }),
      );
    }
    const basePath = own.u.id + "/outfits/" + planId + "/fixture-front.png";
    checked(
      await db.storage
        .from("vp-garments")
        .upload(basePath, front, { contentType: "image/png" }),
    );
    checked(
      await db
        .from("vp_outfits")
        .update({ preview_path: basePath })
        .eq("owner_id", own.u.id)
        .eq("id", planId),
    );
    for (const angle of ["side", "back", "comparison"]) {
      const id = crypto.randomUUID();
      await ok("outfit-previews", token, {
        outfit: planId,
        request_id: id,
        references: angle === "comparison" ? [mainRef, extraRef] : [mainRef],
        angle,
      });
      let job;
      const deadline = Date.now() + 260000;
      do {
        await wait(3000);
        job = checked(
          await db
            .from("vp_image_jobs")
            .select("status,message")
            .eq("owner_id", own.u.id)
            .eq("id", id)
            .single(),
        );
      } while (
        ["running", "queued"].includes(job.status) &&
        Date.now() < deadline
      );
      assert.equal(
        job.status,
        "completed",
        angle + " preview " + (job.message || job.status),
      );
      const data = await ok("outfit-previews?views=1&outfit=" + planId, token);
      assert.equal((await fetch(data.views[angle])).status, 200);
      assert.deepEqual(
        (await ok("outfit-previews?views=1&outfit=" + planId, otherToken))
          .views,
        {},
      );
      console.log("Verified a private live " + angle + " outfit preview.");
    }
    assert.equal(
      checked(
        await db
          .from("vp_outfits")
          .select("preview_path")
          .eq("owner_id", own.u.id)
          .eq("id", planId)
          .single(),
      ).preview_path,
      basePath,
    );
  }
} finally {
  await browser.close();
  for (const id of ids) {
    for (const b of ["vp-garments", "vp-history-imports"])
      await clearStorage(b, id);
    checked(await db.auth.admin.deleteUser(id));
  }
}
