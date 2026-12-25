import { bucket, check, endpoint, usageClient } from "../../../lib/server";
import { garmentPhotos } from "../../../lib/garment-photos";
import { photoFormat } from "../../../lib/photo-format";
import {
  AppError,
  field,
  uuidField,
  type Garment,
} from "../../../lib/wardrobe";
export function POST(request: Request) {
  return endpoint(request, async ({ db, owner }) => {
    const form = await request.formData(),
      id = uuidField(form.get("garment")),
      action = form.get("action"),
      token = field(form.get("photo_id"), "the photo identifier", 100, true);
    const read = () =>
      db
        .from("vp_garments")
        .select("id,updated_at,photo_path,source_details")
        .eq("owner_id", owner)
        .eq("id", id)
        .maybeSingle();
    const row = await read();
    check(row.error);
    if (!row.data) throw new AppError(404, "This garment is unavailable.");
    const g = row.data as Garment;
    let photos = garmentPhotos(g),
      primary = g.photo_path;
    const photo = photos.find((p) => p.id === token);
    let uploaded: string | null = null;
    const storage = db.storage.from(bucket);
    if (action === "add") {
      uuidField(token);
      if (photo) return { saved: true, updated_at: g.updated_at };
      const f = form.get("photo");
      if (!(f instanceof File) || !f.size || f.size > 4194304)
        throw new AppError(400, "Choose a photo up to 4 MB.");
      const bytes = new Uint8Array(await f.arrayBuffer()),
        [ext, mime] = photoFormat(bytes);
      const path = [owner, id, "photos", crypto.randomUUID() + "." + ext].join(
        "/",
      );
      const label = field(
        form.get("label") || "Garment photo",
        "the photo label",
        120,
      );
      check(
        (
          await storage.upload(path, bytes, {
            contentType: mime,
            upsert: false,
          })
        ).error,
      );
      uploaded = path;
      photos = [...photos, { id: token, path, label }];
      primary ??= path;
    } else if (action === "primary" || action === "remove") {
      if (!photo) {
        if (action === "remove") return { saved: true };
        throw new AppError(404, "This garment photo is unavailable.");
      }
      if (action === "remove") photos = photos.filter((p) => p.id !== token);
      primary =
        action === "primary"
          ? photo.path
          : primary === photo.path
            ? (photos[0]?.path ?? null)
            : primary;
    } else throw new AppError(400, "Choose a photo action.");
    const saved = await usageClient()
      .from("vp_garments")
      .update({
        source_details: { ...g.source_details, gallery: photos },
        photo_path: primary,
      })
      .eq("id", id)
      .eq("owner_id", owner)
      .eq("updated_at", g.updated_at)
      .select("updated_at")
      .maybeSingle();
    if (saved.error || !saved.data) {
      if (uploaded) await storage.remove([uploaded]);
      check(saved.error);
      const current = await read();
      check(current.error);
      if (
        current.data &&
        action === "add" &&
        garmentPhotos(current.data).some((p) => p.id === token)
      )
        return { saved: true, updated_at: current.data.updated_at };
      throw new AppError(
        409,
        "The garment changed while saving its photos. Refresh the gallery and retry.",
      );
    }
    if (action === "remove" && photo)
      check((await storage.remove([photo.path])).error);
    return { saved: true, updated_at: saved.data.updated_at };
  });
}
