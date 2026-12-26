import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { exportWardrobe, restoreWardrobe } from "./backup.mjs";
import { verifyReferences } from "./verify-references.mjs";
import { timeZoneAtHour } from "./verification-time.mjs";

// Each run provisions two disposable A1 identities and removes only its own fixtures.
const origin = new URL(process.env.VP_VERIFY_URL || "http://127.0.0.1:5219");
assert.ok(
  [
    "localhost",
    "127.0.0.1",
    "professor.a1design.app",
    "a1design-professor.netlify.app",
  ].includes(origin.hostname) ||
    /^[a-z0-9-]+--a1design-professor\.netlify\.app$/.test(origin.hostname),
);
const service = process.env.SUPABASE_URL;
const auth = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(
  service,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  auth,
);
const anonKey = process.env.SUPABASE_ANON_KEY;
const runId = crypto.randomUUID();
const accounts = [];
const photoPaths = new Set();
const scratch = await mkdtemp(path.join(tmpdir(), "vp-verify-"));
const zone = timeZoneAtHour(8);
const day = new Intl.DateTimeFormat("sv-SE", { timeZone: zone }).format(
  new Date(),
);
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO9Wn0kAAAAASUVORK5CYII=",
  "base64",
);
function result(r) {
  assert.ifError(r.error);
  return r.data;
}
async function user(label) {
  const email = "vp-pilot-" + runId + "-" + label + "@example.com",
    password = crypto.randomUUID() + "Aa9!";
  const identity = result(
    await admin.auth.admin.createUser({ email, password, email_confirm: true }),
  ).user;
  accounts.push(identity.id);
  const client = createClient(service, anonKey, auth);
  const session = result(
    await client.auth.signInWithPassword({ email, password }),
  ).session;
  return {
    id: identity.id,
    email,
    password,
    client,
    token: session.access_token,
  };
}
async function call(route, token, body, method, timeZone = zone) {
  const headers = { "X-Wardrobe-Time-Zone": timeZone };
  if (token) headers.Authorization = "Bearer " + token;
  if (body && !(body instanceof FormData))
    headers["Content-Type"] = "application/json";
  const response = await fetch(new URL("/api/" + route, origin), {
    headers,
    method: method || (body ? "POST" : "GET"),
    body:
      body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });
  const payload = await response
    .json()
    .catch(() => ({ error: "Unexpected non-JSON response" }));
  return { status: response.status, payload };
}
async function ok(route, token, body, method) {
  const reply = await call(route, token, body, method);
  assert.equal(reply.status, 200, route + " " + (reply.payload?.error || ""));
  return reply.payload;
}
function garmentForm(name, category, photo = false) {
  const form = new FormData();
  // Seed records without paid artwork or asynchronous writes during the budget test.
  form.set("preview", "skip");
  for (const [key, v] of Object.entries({
    name,
    category,
    color: "",
    note: "Test fixture",
    available: "true",
  }))
    form.set(key, v);
  if (photo)
    form.set("photo", new Blob([png], { type: "image/png" }), "test.png");
  return form;
}
try {
  const owner = await user("member"),
    other = await user("other");
  result(await admin.from("vp_members").insert({ user_id: owner.id }));
  const opened = "workspace?day=" + day;
  assert.equal((await call(opened)).status, 401);
  assert.equal((await call(opened, other.token)).status, 403);
  assert.equal((await call("wear-history")).status, 401);
  assert.equal((await call("wear-history", other.token)).status, 403);
  assert.equal(
    (
      await call("outfits", other.token, {
        action: "suggest",
        day,
        occasion: "Test",
      })
    ).status,
    403,
  );
  let ws = await ok(opened, owner.token);
  assert.equal(ws.garments.length, 0);
  assert.equal(ws.previewInstructions, "");
  const previewRules = {
    previous: "",
    instructions: "Use a plain white background.",
  };
  assert.equal(
    (await call("preview-instructions", other.token, previewRules, "PUT"))
      .status,
    403,
  );
  await ok("preview-instructions", owner.token, previewRules, "PUT");
  assert.equal(
    (await ok(opened, owner.token)).previewInstructions,
    previewRules.instructions,
  );
  assert.equal(
    (
      await call(
        "preview-instructions",
        owner.token,
        { previous: "", instructions: "Stale correction" },
        "PUT",
      )
    ).status,
    409,
  );
  const ids = {};
  for (const [name, slot] of [
    ["Test shirt", "top"],
    ["Test trousers", "bottom"],
    ["Test shoes", "shoes"],
    ["Test jacket", "layer"],
    ["Test knit", "top"],
  ]) {
    const form = garmentForm(name, slot, name === "Test shirt");
    if (name === "Test shirt") {
      form.set("brand", "Field Mill");
      form.set("rating", "2.5");
    }
    if (name === "Test knit") form.set("rating", "5");
    const { id } = await ok("garments", owner.token, form);
    ids[name] = id;
    if (name === "Test shirt") {
      const { photo_path } = result(
        await admin
          .from("vp_garments")
          .select("photo_path")
          .eq("id", id)
          .single(),
      );
      photoPaths.add(photo_path);
    }
  }
  await ok(
    "workspace",
    owner.token,
    { profile: "Comfortable heritage clothes for a walk to work." },
    "PATCH",
  );
  ws = await ok(opened, owner.token);
  const shirt = ws.garments.find((g) => g.id === ids["Test shirt"]);
  assert.equal(shirt.brand, "Field Mill");
  assert.equal(shirt.rating, 2.5);
  assert.equal(ws.garments.length, 5);
  assert.match(ws.profile, /walk to work/);
  const downloaded = await fetch(shirt.photo_url);
  assert.equal(downloaded.status, 200);
  assert.deepEqual(Buffer.from(await downloaded.arrayBuffer()), png);
  assert.deepEqual(
    result(
      await other.client
        .from("vp_garments")
        .select("id")
        .eq("owner_id", owner.id),
    ),
    [],
  );
  assert.ok(
    (
      await other.client.storage
        .from("vp-garments")
        .createSignedUrl(shirt.photo_path, 60)
    ).error,
  );
  assert.ok(
    (
      await other.client.rpc("vp_confirm_wear", {
        p_outfit: crypto.randomUUID(),
        p_day: day,
        p_feedback: "",
      })
    ).error,
  );
  const budget = {
    p_owner: owner.id,
    p_model: "verification",
    p_reserve: 1000,
    p_limit: 1000,
  };
  const attempts = await Promise.all([
    admin.rpc("vp_reserve_usage", budget),
    admin.rpc("vp_reserve_usage", budget),
  ]);
  assert.equal(attempts.map(result).filter(Boolean).length, 1);
  result(
    await admin
      .from("vp_ai_usage")
      .update({ cost_micro_usd: 0, status: "verification" })
      .eq("owner_id", owner.id)
      .eq("model", "verification"),
  );
  if (process.argv.includes("--live-ai")) {
    await ok("outfits", owner.token, {
      action: "suggest",
      day,
      occasion:
        "A dry, cool walk to the office. Please include my Field Mill shirt.",
    });
    ws = await ok(opened, owner.token);
    assert.equal(ws.outfit.source, "stylist");
    assert.ok(ws.outfit.explanation.length > 0);
    assert.ok(
      ws.outfit.vp_outfit_pieces.some((p) => p.garment_id === shirt.id),
    );
    assert.ok(
      ws.outfit.vp_outfit_pieces.every((p) =>
        Object.values(ids).includes(p.garment_id),
      ),
    );
    const usages = result(
      await admin
        .from("vp_ai_usage")
        .select("input_tokens,output_tokens,cost_micro_usd")
        .eq("owner_id", owner.id)
        .eq("status", "completed"),
    );
    assert.ok(
      usages[0].input_tokens > 0 &&
        usages[0].output_tokens > 0 &&
        usages[0].cost_micro_usd > 0,
    );
  }
  const selection = [shirt.id, ids["Test trousers"], ids["Test shoes"]];
  assert.equal(
    (
      await call("outfits", owner.token, {
        action: "manual",
        day,
        ids: [...selection, crypto.randomUUID()],
      })
    ).status,
    409,
  );
  const outfit = await ok("outfits", owner.token, {
    action: "manual",
    day,
    ids: selection,
    occasion: "Test office",
  });
  assert.equal((await ok(opened, owner.token)).wears.length, 0);
  const log = {
    action: "wear",
    outfit: outfit.id,
    day,
    feedback: "Fit was comfortable.",
  };
  const [first, second] = await Promise.all([
    ok("outfits", owner.token, log),
    ok("outfits", owner.token, log),
  ]);
  assert.equal(first.id, second.id);
  const edit = garmentForm("Renamed test shirt", "top");
  edit.set("id", shirt.id);
  edit.set("updated_at", shirt.updated_at);
  edit.set("available", "false");
  await ok("garments", owner.token, edit);
  assert.equal((await call("garments", owner.token, edit)).status, 409);
  assert.equal(
    (
      await call("outfits", owner.token, {
        action: "manual",
        day,
        ids: selection,
      })
    ).status,
    409,
  );
  ws = await ok(opened, owner.token);
  const renamed = ws.garments.find((g) => g.id === shirt.id);
  assert.equal(renamed.brand, "Field Mill");
  assert.equal(renamed.rating, 2.5);
  assert.equal(ws.wears.length, 1);
  assert.ok(
    ws.wears[0].pieces.some(
      (p) => p.id === shirt.id && p.name === "Test shirt",
    ),
  );
  if (process.argv.includes("--live-images")) {
    const { verifyImages } = await import("./verify-images.mjs");
    await verifyImages({ admin, owner, other, ok, call, opened, photoPaths });
  }
  const importPreferences = async (extraColumns, extras) => {
    const csv = [
      "Item ID,Original item description,Category,Status" + extraColumns,
      "QA-PREF,Test cotton cap,Hats,Owned" + extras[0],
      "QA-HALF,Test wool scarf,Accessories,Owned" + extras[1],
    ].join("\n");
    const form = new FormData();
    form.set(
      "inventory",
      new Blob([csv], { type: "text/csv" }),
      "inventory.csv",
    );
    return ok("catalog-import", owner.token, form);
  };
  const preferenceColumns = ",Brand,Garment affinity";
  assert.equal(
    (
      await importPreferences(preferenceColumns, [
        ",Mill,4 Favorite",
        ",,Unassessed",
      ])
    ).added,
    2,
  );
  let imported = (await ok(opened, owner.token)).garments;
  const cap = imported.find((g) => g.code === "QA-PREF");
  const scarf = imported.find((g) => g.code === "QA-HALF");
  assert.deepEqual(
    [cap.brand, cap.rating, scarf.brand, scarf.rating],
    ["Mill", 4, null, null],
  );
  const correct = garmentForm(cap.name, cap.category);
  correct.set("id", cap.id);
  correct.set("updated_at", cap.updated_at);
  correct.set("brand", "My mill");
  correct.set("rating", "5.5");
  assert.equal((await call("garments", owner.token, correct)).status, 400);
  correct.set("rating", "");
  await ok("garments", owner.token, correct);
  assert.equal(
    (
      await importPreferences(preferenceColumns, [
        ",Other mill,5 Signature",
        ",Weavers,3.5",
      ])
    ).matched,
    2,
  );
  await importPreferences("", ["", ""]);
  imported = (await ok(opened, owner.token)).garments;
  const editedCap = imported.find((g) => g.id === cap.id);
  const updatedScarf = imported.find((g) => g.id === scarf.id);
  assert.deepEqual([editedCap.brand, editedCap.rating], ["My mill", null]);
  assert.deepEqual([updatedScarf.brand, updatedScarf.rating], ["Weavers", 3.5]);
  await verifyReferences({
    admin,
    owner,
    other,
    ok,
    call,
    opened,
    day,
    photoPaths,
    ids,
    outfitId: outfit.id,
  });
  const before = result(await admin.rpc("vp_export", { p_owner: owner.id }));
  const dest = path.join(scratch, "backup");
  await exportWardrobe(admin, owner.id, dest);
  for (const g of before.garments)
    if (g.photo_path) photoPaths.add(g.photo_path);
  // Also exercise the format from before brand and rating were separate columns.
  const archivePath = path.join(dest, "wardrobe.json");
  const archiveFile = JSON.parse(await readFile(archivePath, "utf8"));
  const legacyScarf = archiveFile.archive.garments.find(
    (g) => g.id === scarf.id,
  );
  delete legacyScarf.brand;
  delete legacyScarf.rating;
  await writeFile(archivePath, JSON.stringify(archiveFile));
  result(await admin.storage.from("vp-garments").remove([...photoPaths]));
  result(await admin.from("vp_members").delete().eq("user_id", owner.id));
  await restoreWardrobe(admin, owner.id, dest);
  assert.deepEqual(
    result(await admin.rpc("vp_export", { p_owner: owner.id })),
    before,
  );
  const photo = result(
    await admin.storage
      .from("vp-garments")
      .download(shirt.photo_path, { cacheNonce: crypto.randomUUID() }),
  );
  assert.deepEqual(Buffer.from(await photo.arrayBuffer()), png);
  if (!process.argv.includes("--live-preview")) {
    const restoredToday = (await ok(opened, owner.token)).outfit;
    assert.ok(restoredToday && !restoredToday.preview_url);
    const visits = await Promise.all(
      Array.from({ length: 5 }, () =>
        ok("outfit-previews", owner.token, {
          automatic: true,
          outfit: restoredToday.id,
        }),
      ),
    );
    assert.equal(new Set(visits.map((visit) => visit.job.id)).size, 1);
    const queued = result(
      await admin
        .from("vp_image_jobs")
        .select("id")
        .eq("outfit_id", restoredToday.id)
        .eq("owner_id", owner.id),
    );
    assert.equal(queued.length, 1);
  }
  const morning = await ok("workspace", owner.token);
  assert.equal(morning.day, day);
  assert.equal(morning.outfit.day, day);
  // Seed the actual afternoon's next date, even when the two test zones
  // are on opposite sides of midnight. A wearable morning record is unrelated.
  const afternoonZone = timeZoneAtHour(12);
  const targetDay = (
    await call(
      "workspace?day=tomorrow",
      owner.token,
      undefined,
      "GET",
      afternoonZone,
    )
  ).payload.day;
  const scheduled = await call(
    "outfits",
    owner.token,
    {
      action: "manual",
      day: targetDay,
      ids: [ids["Test knit"], ids["Test trousers"], ids["Test shoes"]],
      occasion: "Tomorrow at work",
    },
    "POST",
    afternoonZone,
  );
  assert.equal(scheduled.status, 200, scheduled.payload.error);
  const afternoon = await call(
    "workspace",
    owner.token,
    undefined,
    "GET",
    afternoonZone,
  );
  assert.equal(afternoon.status, 200);
  const planned = afternoon.payload.outfit;
  assert.ok(planned && planned.day > afternoon.payload.today);
  assert.equal(planned.day, afternoon.payload.day);
  assert.equal(planned.id, scheduled.payload.id);
  const suggestion = await call(
    "daily-outfit",
    owner.token,
    { day: planned.day },
    "POST",
    afternoonZone,
  );
  assert.equal(suggestion.status, 200);
  assert.equal(suggestion.payload.id, planned.id);
  const earlyWear = await call(
    "outfits",
    owner.token,
    { action: "wear", outfit: planned.id, day: planned.day },
    "POST",
    afternoonZone,
  );
  assert.equal(earlyWear.status, 400);
  if (process.argv.includes("--browser")) {
    if (process.argv.includes("--live-image-ui")) {
      result(
        await admin
          .from("vp_ai_usage")
          .delete()
          .eq("owner_id", owner.id)
          .eq("model", "verification-preview-budget"),
      );
    }
    if (
      process.argv.includes("--live-preview") &&
      !process.argv.includes("--live-image-ui") &&
      !process.argv.includes("--live-images")
    ) {
      result(
        await admin.from("vp_ai_usage").insert({
          owner_id: owner.id,
          model: "verification-browser-budget",
          reserved_micro_usd: 1_000_000_000,
        }),
      );
    }
    const { verifyBrowser } = await import("./verify-browser.mjs");
    await verifyBrowser(origin.origin, owner, zone);
  }
  console.log(
    "Verified private reference uploads, defaults, replacement, deletion, account isolation and photo archive recovery.",
  );
  console.log(
    "Verified brand and half-star imports, manual changes, clearing, repeat imports and legacy restore.",
  );
  console.log(
    "Verified A1 login, account isolation, private photos, outfit selection, spending reservations, wear history and a full data/photo restore.",
  );
  if (process.argv.includes("--live-ai"))
    console.log(
      "Verified a live OpenAI recommendation and its recorded usage.",
    );
} finally {
  if (accounts.length) {
    for (const [table, column] of [
      ["vp_reference_photos", "photo_path"],
      ["vp_outfits", "preview_path"],
      ["vp_retired_photos", "path"],
    ]) {
      for (const row of result(
        await admin
          .from(table)
          .select("owner_id," + column)
          .in("owner_id", accounts),
      )) {
        if (row[column]?.startsWith(row.owner_id + "/"))
          photoPaths.add(row[column]);
      }
    }
    const photos = result(
      await admin
        .from("vp_garments")
        .select("owner_id,photo_path,generated_path")
        .in("owner_id", accounts),
    );
    for (const { owner_id, photo_path, generated_path } of photos) {
      for (const path of [photo_path, generated_path])
        if (path?.startsWith(owner_id + "/")) photoPaths.add(path);
    }
  }
  if (photoPaths.size)
    result(await admin.storage.from("vp-garments").remove([...photoPaths]));
  for (const id of accounts) result(await admin.auth.admin.deleteUser(id));
  await rm(scratch, { recursive: true, force: true });
}
