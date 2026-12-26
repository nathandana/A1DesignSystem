import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { Readable, Writable } from "node:stream";
import { setTimeout as wait } from "node:timers/promises";
import { decodeJPEGFromStream, encodePNGToStream, make } from "pureimage";

// Original, nonidentifying test drawings for the real provider and private Storage checks.
export async function sample(view) {
  const image = make(240, 360),
    c = image.getContext("2d");
  c.fillStyle = "#f0e9df";
  c.fillRect(0, 0, 240, 360);
  if (view === "sweater") {
    c.fillStyle = "#51687a";
    c.beginPath();
    for (const [i, point] of [
      [85, 60],
      [104, 70],
      [137, 70],
      [155, 60],
      [202, 100],
      [220, 225],
      [190, 230],
      [157, 150],
      [157, 275],
      [82, 275],
      [82, 150],
      [50, 230],
      [20, 225],
      [38, 101],
    ].entries())
      i ? c.lineTo(...point) : c.moveTo(...point);
    c.closePath();
    c.fill();
  } else if (view === "trousers") {
    c.fillStyle = "#594838";
    c.fillRect(69, 40, 102, 76);
    c.fillRect(69, 112, 44, 203);
    c.fillRect(127, 112, 44, 203);
  } else {
    c.fillStyle = "#b28e69";
    c.beginPath();
    c.arc(120, 52, 26, 0, Math.PI * 2);
    c.fill();
    c.fillRect(112, 72, 16, 20);
    c.fillStyle = "#51687a";
    c.fillRect(view === "side" ? 100 : 80, 90, view === "side" ? 40 : 80, 105);
    c.fillStyle = "#594838";
    c.fillRect(85, 195, 30, 118);
    c.fillRect(124, 195, 30, 118);
    c.fillStyle = "#322f30";
    c.fillRect(76, 313, 39, 18);
    c.fillRect(124, 313, 39, 18);
  }
  const chunks = [];
  await encodePNGToStream(
    image,
    new Writable({
      write(chunk, _encoding, next) {
        chunks.push(chunk);
        next();
      },
    }),
  );
  return new Blob(chunks, { type: "image/png" });
}

export async function verifyReferences({
  admin,
  owner,
  other,
  ok,
  call,
  opened,
  day,
  photoPaths,
  ids,
  outfitId,
}) {
  const front = await sample("front"),
    side = await sample("side");
  const library = async () => (await ok(opened, owner.token)).references;
  function form(action, id, fields = {}, upload) {
    const body = new FormData();
    for (const [k, v] of Object.entries({ action, id, ...fields }))
      body.set(k, v);
    if (upload) body.set("photo", upload, "reference.png");
    return body;
  }
  async function add(label, view_kind, upload) {
    const id = crypto.randomUUID();
    const body = form("add", id, { label, view_kind }, upload);
    await ok("reference-photos", owner.token, body);
    return { id, body };
  }
  async function pathFor(id) {
    const r = await owner.client
      .from("vp_reference_photos")
      .select("photo_path")
      .eq("id", id)
      .single();
    assert.ifError(r.error);
    return r.data.photo_path;
  }
  const live = process.argv.includes("--live-preview");
  if (live) {
    // Give the test outfit two visible garments, exercising the grouped garment input.
    const wardrobe = (await ok(opened, owner.token)).garments;
    for (const [name, photo] of [
      ["Test knit", await sample("sweater")],
      ["Test trousers", await sample("trousers")],
    ]) {
      const g = wardrobe.find((g) => g.id === ids[name]);
      const edit = new FormData();
      for (const k of [
        "id",
        "updated_at",
        "name",
        "category",
        "color",
        "note",
        "available",
      ])
        edit.set(k, String(g[k]));
      edit.set("photo", photo, "sample.png");
      await ok("garments", owner.token, edit);
    }
    const initialOutfit = await ok("outfits", owner.token, {
      action: "manual",
      day,
      ids: [ids["Test knit"], ids["Test trousers"], ids["Test shoes"]],
      occasion: "A cool day",
    });
    outfitId = initialOutfit.id;
  } else {
    // Non-billable smoke runs exercise the normal budget gate of this disposable account.
    assert.ifError(
      (
        await admin.from("vp_ai_usage").insert({
          owner_id: owner.id,
          model: "verification-preview-budget",
          reserved_micro_usd: 1_000_000_000,
        })
      ).error,
    );
  }
  async function complete(outfit, expectedJob, expectedPaths, label) {
    const deadline = Date.now() + 265000;
    for (;;) {
      const { job } = await ok("outfit-previews?outfit=" + outfit, owner.token);
      assert.equal(job.id, expectedJob);
      if (!live && job.status === "failed") {
        assert.match(job.message, /spending limit/);
        return;
      }
      assert.notEqual(job.status, "failed", job.message);
      if (job.status === "completed") break;
      assert.ok(Date.now() < deadline, "Preview did not complete");
      await wait(2500);
    }
    assert.ok(live, "This smoke run should respect the test account budget");
    const ws = await ok(opened, owner.token);
    assert.equal(ws.outfit.id, outfit);
    const bytes = Buffer.from(
      await (await fetch(ws.outfit.preview_url)).arrayBuffer(),
    );
    const portrait = await decodeJPEGFromStream(Readable.from([bytes]));
    assert.deepEqual([portrait.width, portrait.height], [1024, 1536]);
    const snapshot = await admin
      .from("vp_image_jobs")
      .select("reference_paths")
      .eq("id", expectedJob)
      .single();
    assert.ifError(snapshot.error);
    assert.deepEqual(snapshot.data.reference_paths, expectedPaths);
    photoPaths.add(ws.outfit.preview_path);
    if (process.env.VP_ARTIFACT_DIR) {
      await mkdir(process.env.VP_ARTIFACT_DIR, { recursive: true });
      await writeFile(
        join(
          process.env.VP_ARTIFACT_DIR,
          "synthetic-preview-" + label + ".jpg",
        ),
        bytes,
        { mode: 0o600 },
      );
    }
    console.log("Verified the saved outfit preview for " + label + ".");
  }
  const first = await add("QA front portrait", "full_length", front);
  const a = await pathFor(first.id);
  await ok("reference-photos", owner.token, first.body);
  assert.equal(await pathFor(first.id), a);
  const firstJob = (await ok("outfit-previews?outfit=" + outfitId, owner.token))
    .job;
  assert.ok(
    firstJob,
    "Adding the first photo should start today's existing outfit",
  );
  const repeated = await Promise.all(
    Array.from({ length: 4 }, () =>
      ok("outfit-previews", owner.token, { outfit: outfitId, automatic: true }),
    ),
  );
  assert.ok(repeated.every((r) => r.ready || r.job?.id === firstJob.id));
  const firstAttempts = await admin
    .from("vp_image_jobs")
    .select("id")
    .eq("owner_id", owner.id)
    .eq("outfit_id", outfitId);
  assert.ifError(firstAttempts.error);
  assert.equal(firstAttempts.data.length, 1);
  await complete(outfitId, firstJob.id, [a], "first-reference");
  const second = await add("QA side portrait", "side", side);
  let refs = await library();
  assert.equal(refs.length, 2);
  assert.equal(refs[0].id, first.id);
  assert.equal(refs[0].is_default, true);
  assert.deepEqual(
    Buffer.from(await (await fetch(refs[0].photo_url)).arrayBuffer()),
    Buffer.from(await front.arrayBuffer()),
  );
  assert.equal(
    (await call("reference-photos", other.token, first.body)).status,
    403,
  );
  assert.ifError(
    (await admin.from("vp_members").insert({ user_id: other.id })).error,
  );
  try {
    assert.deepEqual((await ok(opened, other.token)).references, []);
    assert.ok(
      (await other.client.storage.from("vp-garments").createSignedUrl(a, 60))
        .error,
    );
    assert.equal(
      (await call("reference-photos", other.token, form("default", first.id)))
        .status,
      409,
    );
    assert.equal(
      (
        await call("outfit-previews", other.token, {
          outfit: outfitId,
          references: [first.id],
          request_id: crypto.randomUUID(),
        })
      ).status,
      404,
    );
    const original = await admin.rpc("vp_export", { p_owner: other.id });
    assert.ifError(original.error);
    const legacy = { ...original.data, version: 1 };
    delete legacy.references;
    assert.ifError(
      (await admin.from("vp_members").delete().eq("user_id", other.id)).error,
    );
    assert.ifError(
      (await admin.rpc("vp_restore", { p_owner: other.id, p_archive: legacy }))
        .error,
    );
    assert.deepEqual((await ok(opened, other.token)).references, []);
  } finally {
    assert.ifError(
      (await admin.from("vp_members").delete().eq("user_id", other.id)).error,
    );
  }
  assert.equal(
    (
      await call("outfit-previews", owner.token, {
        outfit: outfitId,
        references: [],
        request_id: crypto.randomUUID(),
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await call("outfit-previews", owner.token, {
        outfit: outfitId,
        references: [crypto.randomUUID()],
        request_id: crypto.randomUUID(),
      })
    ).status,
    404,
  );
  await ok("reference-photos", owner.token, form("default", second.id));
  refs = await library();
  assert.equal(refs[0].id, second.id);
  const old = await pathFor(second.id);
  const replace = form(
    "edit",
    second.id,
    {
      label: "QA side portrait",
      view_kind: "side",
      updated_at: refs[0].updated_at,
    },
    side,
  );
  await ok("reference-photos", owner.token, replace);
  assert.equal(
    (await call("reference-photos", owner.token, replace)).status,
    409,
  );
  const replaced = await pathFor(second.id);
  assert.notEqual(replaced, old);
  const third = await add("QA temporary", "other", side);
  await ok("reference-photos", owner.token, form("default", third.id));
  const trash = (await library())[0];
  assert.equal(trash.id, third.id);
  const trashPath = await pathFor(third.id);
  await ok(
    "reference-photos",
    owner.token,
    form("remove", third.id, { updated_at: trash.updated_at }),
  );
  refs = await library();
  assert.equal(refs.length, 2);
  assert.equal(refs[0].id, first.id);
  assert.equal(refs.filter((p) => p.is_default).length, 1);
  for (const path of [old, trashPath]) {
    const files = await admin.storage
      .from("vp-garments")
      .list(path.slice(0, path.lastIndexOf("/")));
    assert.ifError(files.error);
    assert.ok(!files.data.some((f) => f.name === path.split("/").at(-1)));
  }
  photoPaths.add(a);
  photoPaths.add(replaced);
  const laterDay = new Date(
    new Date(day + "T12:00:00Z").getTime() + 2 * 86400000,
  )
    .toISOString()
    .slice(0, 10);
  const future = await ok("outfits", owner.token, {
    action: "manual",
    day: laterDay,
    ids: [ids["Test knit"], ids["Test trousers"], ids["Test shoes"]],
  });
  assert.equal(
    (await ok("outfit-previews?outfit=" + future.id, owner.token)).job,
    null,
  );
  if (!live) return;
  const change = process.argv.includes("--live-ai")
    ? { action: "suggest", occasion: "A colder day. Include the jacket." }
    : {
        action: "manual",
        occasion: "A colder day",
        ids: [
          ids["Test knit"],
          ids["Test trousers"],
          ids["Test shoes"],
          ids["Test jacket"],
        ],
      };
  const next = await ok("outfits", owner.token, { ...change, day });
  const nextJob = (await ok("outfit-previews?outfit=" + next.id, owner.token))
    .job;
  assert.ok(
    nextJob && nextJob.id !== firstJob.id,
    "Saving a new combination must start its own preview",
  );
  await complete(next.id, nextJob.id, [a], "new-outfit");
  const reopened = await ok("outfit-previews", owner.token, {
    automatic: true,
    outfit: next.id,
  });
  assert.equal(reopened.ready, true);
  const attempts = await admin
    .from("vp_image_jobs")
    .select("id")
    .eq("owner_id", owner.id)
    .eq("outfit_id", next.id);
  assert.ifError(attempts.error);
  assert.equal(attempts.data.length, 1);
  if (process.argv.includes("--compare-views")) {
    const request = {
      outfit: next.id,
      references: [first.id, second.id],
      request_id: crypto.randomUUID(),
    };
    const manual = await ok("outfit-previews", owner.token, request);
    assert.equal(
      (await ok("outfit-previews", owner.token, request)).job.id,
      manual.job.id,
    );
    await complete(next.id, manual.job.id, [a, replaced], "two-views");
  }
}
