import { bucket, check, endpoint } from "../../../lib/server";
import { photoFormat } from "../../../lib/photo-format";
import { cleanRetiredPhotos } from "../../../lib/retired-photos";
import { startPreviewAfterSave } from "../../../lib/daily-preview";
import {
  AppError,
  field,
  referenceViews,
  uuidField,
} from "../../../lib/wardrobe";

export function POST(request: Request) {
  return endpoint(request, async (session) => {
    const { db, owner } = session;
    const form = await request.formData();
    const id = uuidField(form.get("id"));
    const action = field(form.get("action"), "the photo action", 10, true);
    if (!["add", "edit", "default", "remove"].includes(action))
      throw new AppError(400, "Choose a photo action.");
    const editing = action === "add" || action === "edit";
    const label = editing
      ? field(form.get("label"), "the photo name", 100, true)
      : null;
    const kind = editing
      ? field(form.get("view_kind"), "the photo view", 16, true)
      : null;
    if (kind && !Object.hasOwn(referenceViews, kind))
      throw new AppError(400, "Choose a photo view.");
    const version = ["edit", "remove"].includes(action)
      ? field(form.get("updated_at"), "the saved photo version", 40, true)
      : null;
    const file = form.get("photo");
    if (action === "add" && (!(file instanceof File) || !file.size))
      throw new AppError(400, "Choose a reference photo to upload.");
    let staged: string | null = null;
    const storage = db.storage.from(bucket);
    if (editing && file instanceof File && file.size) {
      if (file.size > 4194304)
        throw new AppError(400, "Choose a photo smaller than 4 MB.");
      const [ext, mime] = photoFormat(
        new Uint8Array(await file.slice(0, 12).arrayBuffer()),
      );
      staged = [owner, "references", id, crypto.randomUUID() + "." + ext].join(
        "/",
      );
      check(
        (
          await storage.upload(staged, file, {
            contentType: mime,
            cacheControl: "0",
            upsert: false,
          })
        ).error,
      );
    }
    const result = await db.rpc("vp_change_reference", {
      p_id: id,
      p_action: action,
      p_label: label,
      p_kind: kind,
      p_path: staged,
      p_version: version,
    });
    if (staged && result.data !== staged) {
      // A lost response can follow a successful commit. Never delete the live upload.
      const current = await db
        .from("vp_reference_photos")
        .select("photo_path")
        .eq("owner_id", owner)
        .eq("id", id)
        .maybeSingle();
      if (!current.error && current.data?.photo_path !== staged)
        await storage.remove([staged]);
    }
    if (result.error?.code === "22023")
      throw new AppError(
        409,
        "This reference photo changed. Reopen it and try again.",
      );
    check(result.error);
    await cleanRetiredPhotos(db, owner);
    await startPreviewAfterSave(request, session);
    return { id };
  });
}
