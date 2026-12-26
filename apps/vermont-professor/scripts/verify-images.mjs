import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { expect } from "@playwright/test";
import { sample } from "./verify-references.mjs";

export async function verifyIllustrationEditor({
  page,
  origin,
  admin,
  owner,
  garment,
  objects,
}) {
  const prefix = owner + "/" + garment.id + "/";
  const cover = prefix + "original.png",
    illustration = prefix + "generated/first.png";
  const photo = await sample("sweater"),
    bucket = admin.storage.from("vp-garments");
  for (const path of [cover, illustration]) {
    assert.ifError(
      (await bucket.upload(path, photo, { contentType: "image/png" })).error,
    );
    objects.add(path);
  }
  assert.ifError(
    (
      await admin
        .from("vp_garments")
        .update({ photo_path: cover, generated_path: illustration })
        .eq("owner_id", owner)
        .eq("id", garment.id)
    ).error,
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(new URL("/wardrobe", origin).href);
  await page
    .getByRole("button", {
      name: new RegExp("Preview garment.*" + garment.name),
    })
    .click();
  const quick = page.getByRole("dialog", { name: garment.name });
  const trigger = quick.getByRole("button", {
    name: "Suggest illustration edits",
  });
  await trigger.click();
  await expect(
    quick.getByRole("img", { name: "Illustration of " + garment.name }),
  ).toHaveAttribute("src", /generated\/first.png/);
  const update = quick.getByRole("button", { name: "Update illustration" });
  await expect(update).toBeDisabled();
  const instruction =
    "Keep the shape and color. Make the knitted cuffs ribbed.";
  await quick
    .getByLabel("What should change in this illustration?")
    .fill(instruction);
  const submitted = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/garment-images") &&
      r.request().method() === "POST",
  );
  await update.click();
  const response = await submitted;
  assert.equal(response.status(), 200);
  const { job } = await response.json();
  const next = prefix + "generated/" + job.id + ".jpg";
  objects.add(next);
  await quick.getByRole("link", { name: "Open full details" }).click();
  const gallery = page.locator(".gallery-current").first();
  await expect(gallery).toHaveAttribute("src", /original\.png/);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page
    .getByRole("button", { name: "Suggest illustration edits" })
    .click();
  await expect(gallery).toHaveAttribute("src", new RegExp(job.id), {
    timeout: 220000,
  });
  await gallery.evaluate((img) => img.decode());
  const record = await admin
    .from("vp_garments")
    .select("generated_path,photo_path")
    .eq("owner_id", owner)
    .eq("id", garment.id)
    .single();
  assert.ifError(record.error);
  assert.deepEqual(record.data, { generated_path: next, photo_path: cover });
  const work = await admin
    .from("vp_image_jobs")
    .select("id,status,instruction")
    .eq("owner_id", owner)
    .eq("garment_id", garment.id);
  assert.ifError(work.error);
  assert.deepEqual(work.data, [
    { id: job.id, status: "completed", instruction },
  ]);
  const original = await bucket.download(cover);
  assert.ifError(original.error);
  assert.deepEqual(
    Buffer.from(await original.data.arrayBuffer()),
    Buffer.from(await photo.arrayBuffer()),
  );
  console.log(
    "Verified a correction from the mobile wardrobe preview, the updated illustration on the full page, a single completed image job and preservation of the original cover photo.",
  );
}
export async function verifyImages({
  admin,
  owner,
  other,
  ok,
  call,
  opened,
  photoPaths,
}) {
  const csv = new FormData();
  csv.set(
    "inventory",
    new Blob(
      [
        "Item ID,Original item description,Category,Status,Color\nQA-CAP,Verification wool cap,Hats,Owned,Gray\nQA-BELT,Verification belt,Accessories,Owned,Tan\nQA-OLD,Returned shoes,Footwear,Returned,Black",
      ],
      { type: "text/csv" },
    ),
    "inventory.csv",
  );
  assert.equal((await call("catalog-import", other.token, csv)).status, 403);
  assert.deepEqual(await ok("catalog-import", owner.token, csv), {
    added: 2,
    matched: 0,
    skipped: 1,
  });
  assert.deepEqual(await ok("catalog-import", owner.token, csv), {
    added: 0,
    matched: 2,
    skipped: 1,
  });
  const cap = (await ok(opened, owner.token)).garments.find(
    (g) => g.code === "QA-CAP",
  );
  async function render(instruction, photo) {
    const form = new FormData(),
      id = crypto.randomUUID();
    form.set("garment_id", cap.id);
    form.set("request_id", id);
    form.set("instruction", instruction);
    if (photo) form.set("reference", photo, "reference.jpg");
    assert.equal((await call("garment-images", other.token, form)).status, 403);
    const submitted = await ok("garment-images", owner.token, form);
    assert.equal(submitted.job.id, id);
    assert.equal((await ok("garment-images", owner.token, form)).job.id, id);
    const deadline = Date.now() + 260_000;
    for (;;) {
      const { job } = await ok("garment-images?garment=" + cap.id, owner.token);
      if (job?.status === "completed") break;
      assert.notEqual(job?.status, "failed", job?.message);
      assert.ok(
        Date.now() < deadline,
        "Hosted image job did not complete; last state " + job?.status,
      );
      await wait(2500);
    }
    const g = (await ok(opened, owner.token)).garments.find(
      (g) => g.id === cap.id,
    );
    assert.ok(g.generated_path.endsWith(id + ".jpg"));
    photoPaths.add(g.generated_path);
    const response = await fetch(g.generated_url);
    assert.equal(response.status, 200);
    const blob = await response.blob();
    assert.ok(blob.size > 1000);
    assert.ok(
      (
        await other.client.storage
          .from("vp-garments")
          .createSignedUrl(g.generated_path, 60)
      ).error,
    );
    return { g, blob };
  }
  const first = await render("", null);
  const second = await render(
    "Keep the cap shape, change the wool to charcoal herringbone.",
    null,
  );
  assert.notEqual(second.g.generated_path, first.g.generated_path);
  const edit = new FormData();
  for (const k of [
    "id",
    "name",
    "category",
    "color",
    "note",
    "updated_at",
    "available",
  ])
    edit.set(k, String(second.g[k]));
  edit.set("photo", first.blob, "original.jpg");
  await ok("garments", owner.token, edit);
  const last = await render("", first.blob);
  assert.ok(last.g.photo_path);
  photoPaths.add(last.g.photo_path);
  const original = await fetch(last.g.photo_url);
  assert.deepEqual(
    Buffer.from(await original.arrayBuffer()),
    Buffer.from(await first.blob.arrayBuffer()),
  );
  const refs = await admin.storage
    .from("vp-garments")
    .list([owner.id, cap.id, "references"].join("/"));
  assert.ifError(refs.error);
  assert.equal(refs.data.length, 0);
  console.log(
    "Verified hosted OpenAI generation, text-only editing, photo-only editing, private illustrations, original-photo preservation and repeat imports.",
  );
}
