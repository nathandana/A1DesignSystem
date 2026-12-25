import { bucket, check, endpoint } from "../../../lib/server";
import {
  AppError,
  field,
  ratingField,
  slots,
  type Slot,
} from "../../../lib/wardrobe";

import { photoFormat } from "../../../lib/photo-format";

export function POST(request: Request) {
  return endpoint(request, async ({ db, owner }) => {
    const form = await request.formData();
    const editing = form.has("id");
    const id = editing
      ? field(form.get("id"), "the garment identifier", 36, true)
      : crypto.randomUUID();
    const name = field(form.get("name"), "the garment name", 100, true);
    const preferences = {
      ...(form.has("brand") && {
        brand: field(form.get("brand"), "the brand", 120) || null,
      }),
      ...(form.has("rating") && { rating: ratingField(form.get("rating")) }),
    };
    const category = field(
      form.get("category"),
      "the category",
      12,
      true,
    ) as Slot;
    const color = field(form.get("color") ?? "", "the color", 100);
    const note = field(form.get("note") ?? "", "the garment note", 1200);
    const available = form.get("available");
    if (
      !slots.includes(category) ||
      !["true", "false"].includes(String(available))
    )
      throw new AppError(400, "Choose a category and availability.");
    let previous: { photo_path: string | null; updated_at: string } | null =
      null;
    if (editing) {
      const existing = await db
        .from("vp_garments")
        .select("photo_path,updated_at")
        .eq("owner_id", owner)
        .eq("id", id)
        .maybeSingle();
      check(existing.error);
      previous = existing.data;
      if (!previous) throw new AppError(404, "This garment is unavailable.");
      if (previous.updated_at !== form.get("updated_at"))
        throw new AppError(
          409,
          "The garment changed. Close and reopen it to use the latest version.",
        );
    }
    const photo = form.get("photo");
    let uploaded: string | null = null;
    if (photo instanceof File && photo.size > 0) {
      if (photo.size > 4194304)
        throw new AppError(400, "Choose a photo smaller than 4 MB.");
      const bytes = new Uint8Array(await photo.arrayBuffer());
      const [ext, contentType] = photoFormat(bytes);
      uploaded = [owner, id, crypto.randomUUID() + "." + ext].join("/");
      const result = await db.storage
        .from(bucket)
        .upload(uploaded, bytes, { contentType, upsert: false });
      check(result.error);
    }
    const path =
      uploaded ||
      (form.get("remove_photo") === "true"
        ? null
        : previous?.photo_path || null);
    const fields = {
      name,
      ...preferences,
      category,
      color,
      note,
      available: available === "true",
      photo_path: path,
    };
    const result = previous
      ? await db
          .from("vp_garments")
          .update(fields)
          .eq("id", id)
          .eq("owner_id", owner)
          .eq("updated_at", previous.updated_at)
          .select("id")
          .maybeSingle()
      : await db
          .from("vp_garments")
          .insert({ ...fields, id, owner_id: owner })
          .select("id")
          .single();
    if (result.error || !result.data) {
      if (uploaded) await db.storage.from(bucket).remove([uploaded]);
      check(result.error);
      throw new AppError(409, "The garment changed. Reopen it and try again.");
    }
    if (previous?.photo_path && previous.photo_path !== path)
      await db.storage.from(bucket).remove([previous.photo_path]);
    return { id };
  });
}
