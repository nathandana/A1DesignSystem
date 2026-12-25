import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";

const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
function photoPaths(archive) {
  return new Set(
    [
      ...archive.garments.flatMap((g) => [g.photo_path, g.generated_path]),
      ...(archive.references ?? []).map((r) => r.photo_path),
      ...archive.outfits.map((o) => o.preview_path),
      ...(archive.outfit_versions ?? []).map((v) => v.preview_path),
    ].filter(Boolean),
  );
}
function value(result) {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}
export async function exportWardrobe(db, owner, folder) {
  const archive = value(await db.rpc("vp_export", { p_owner: owner }));
  if (!archive) throw new Error("Choose an enrolled A1 owner.");
  await mkdir(folder, { mode: 0o700 });
  const assets = [];
  for (const object of photoPaths(archive)) {
    const blob = value(
      await db.storage
        .from("vp-garments")
        .download(object, { cacheNonce: randomUUID() }),
    );
    const bytes = Buffer.from(await blob.arrayBuffer());
    const filename = "photo-" + assets.length;
    await writeFile(path.join(folder, filename), bytes, {
      mode: 0o600,
      flag: "wx",
    });
    assets.push({
      filename,
      object,
      mime: blob.type,
      sha256: digest(bytes),
    });
  }
  await writeFile(
    path.join(folder, "wardrobe.json"),
    JSON.stringify({ archive, assets }, null, 2),
    { mode: 0o600, flag: "wx" },
  );
}
export async function restoreWardrobe(db, owner, folder) {
  const { archive, assets } = JSON.parse(
    await readFile(path.join(folder, "wardrobe.json"), "utf8"),
  );
  if (![1, 2, 3].includes(archive.version) || archive.member?.user_id !== owner)
    throw new Error("Choose the A1 owner of this archive.");
  const existing = value(await db.rpc("vp_export", { p_owner: owner }));
  if (
    existing &&
    ["garments", "outfits", "usage", "references"].some(
      (k) => existing[k]?.length,
    )
  )
    throw new Error("The target wardrobe already contains data.");
  const expected = photoPaths(archive);
  if (expected.size !== assets.length)
    throw new Error("Incomplete photo manifest.");
  const photos = [];
  for (const [index, asset] of assets.entries()) {
    if (
      asset.filename !== "photo-" + index ||
      !asset.object.startsWith(owner + "/") ||
      !expected.delete(asset.object)
    )
      throw new Error("Unexpected photo in archive.");
    const bytes = await readFile(path.join(folder, asset.filename));
    if (digest(bytes) !== asset.sha256)
      throw new Error("A photo is incomplete.");
    photos.push({ asset, bytes });
  }
  const storage = db.storage.from("vp-garments");
  for (const { asset, bytes } of photos) {
    const stored = await storage.upload(asset.object, bytes, {
      contentType: asset.mime,
      upsert: false,
    });
    if (
      stored.error &&
      Number(stored.error.statusCode) !== 409 &&
      !["Duplicate", "ResourceAlreadyExists", "KeyAlreadyExists"].includes(
        stored.error.code,
      )
    ) {
      throw new Error(stored.error.message);
    }
    // A deleted photo can briefly remain cached at its old URL. Verify the
    // current object before restoring any garment that references its path.
    const verified = value(
      await storage.download(asset.object, { cacheNonce: randomUUID() }),
    );
    if (digest(Buffer.from(await verified.arrayBuffer())) !== asset.sha256)
      throw new Error("The storage photo does not match the archive.");
  }
  value(await db.rpc("vp_restore", { p_owner: owner, p_archive: archive }));
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [, , mode, folder] = process.argv;
  const owner = process.env.VP_OWNER_ID;
  if (!owner || !folder || !["export", "restore"].includes(mode))
    throw new Error(
      "Use VP_OWNER_ID and supply export or restore followed by a private folder path.",
    );
  const db = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  await (mode === "export" ? exportWardrobe : restoreWardrobe)(
    db,
    owner,
    folder,
  );
  console.log("Wardrobe " + mode + " completed.");
}
