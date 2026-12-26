import { garmentCondition } from "../../../lib/garment-condition";
import { startGarmentPreview } from "../../../lib/new-garment-preview";
import { garmentPhotos } from "../../../lib/garment-photos";
import { privateRecord } from "../../../lib/private-records";
import { uuidField, type CustomCategory } from "../../../lib/wardrobe";
import { storageCategory } from "../../../lib/categories";
import { detailOverrides, uniqueTerms } from "../../../lib/garment-details";
import type { Garment } from "../../../lib/wardrobe";
import { bucket, check, endpoint, usageClient } from "../../../lib/server";
import {
  AppError,
  dateField,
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
      ...(form.has("date_added") && {
        date_added: dateField(form.get("date_added")),
      }),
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
    let previous: Pick<
      Garment,
      "photo_path" | "updated_at" | "source_details"
    > | null = null;
    if (editing) {
      const existing = await db
        .from("vp_garments")
        .select("photo_path,updated_at,source_details")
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
    const metadata = form.has("details")
      ? JSON.parse(String(form.get("details")))
      : null;
    const details: { source_details?: NonNullable<Garment["source_details"]> } =
      metadata
        ? {
            source_details: {
              ...previous?.source_details,
              category_override: category,
              wearer: detailOverrides(
                { name, category, source_details: previous?.source_details },
                {
                  materials: uniqueTerms(metadata.materials),
                  tags: uniqueTerms(metadata.tags),
                  subcategory: field(
                    metadata.subcategory,
                    "the subcategory",
                    100,
                  ),
                },
              ),
            },
          }
        : category === "outerwear" ||
            previous?.source_details?.category_override
          ? {
              source_details: {
                ...previous?.source_details,
                category_override: category,
              },
            }
          : {};
    if (form.has("size_override") || form.has("condition"))
      details.source_details = {
        ...previous?.source_details,
        ...details.source_details,
        ...(form.has("size_override")
          ? {
              size_override: field(
                form.get("size_override"),
                "the garment size",
                100,
              ),
            }
          : {}),
        ...(form.has("condition")
          ? {
              condition: garmentCondition(
                form.get("condition"),
                previous?.source_details?.condition,
              ),
            }
          : {}),
      };
    if (form.has("collection")) {
      const collectionId = form.get("collection");
      const collection = collectionId
        ? await privateRecord<CustomCategory>(
            owner,
            "categories/" + uuidField(collectionId) + ".json",
          )
        : null;
      if (collectionId && !collection)
        throw new AppError(400, "Choose a custom category from your wardrobe.");
      details.source_details = {
        ...previous?.source_details,
        ...details.source_details,
        collection,
      };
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
    let path =
      uploaded ||
      (form.get("remove_photo") === "true"
        ? null
        : previous?.photo_path || null);
    if (previous && (uploaded || form.get("remove_photo") === "true")) {
      let gallery = garmentPhotos(previous);
      if (form.get("remove_photo") === "true")
        gallery = gallery.filter((p) => p.path !== previous.photo_path);
      if (uploaded)
        gallery.push({
          id: crypto.randomUUID(),
          path: uploaded,
          label: "Garment photo",
        });
      if (!path) path = gallery[0]?.path ?? null;
      details.source_details = {
        ...previous.source_details,
        ...details.source_details,
        gallery,
      };
    }
    const shopping = !editing && form.get("destination") === "shopping";
    const wishlist =
      shopping || (!editing && form.get("destination") === "wishlist");
    const writer =
      Object.hasOwn(details, "source_details") ||
      form.has("date_added") ||
      wishlist
        ? usageClient()
        : db;
    const fields = {
      name,
      ...(!editing && wishlist
        ? {
            catalog_state: "wishlist",
            ...(shopping && { shopping_at: new Date().toISOString() }),
          }
        : {}),
      ...preferences,
      ...details,
      category: storageCategory(category),
      color,
      note,
      available: available === "true",
      photo_path: path,
    };
    const result = previous
      ? await writer
          .from("vp_garments")
          .update(fields)
          .eq("id", id)
          .eq("owner_id", owner)
          .eq("updated_at", previous.updated_at)
          .select("id,updated_at")
          .maybeSingle()
      : await writer
          .from("vp_garments")
          .insert({ ...fields, id, owner_id: owner })
          .select("id,updated_at")
          .single();
    if (result.error || !result.data) {
      if (uploaded) await db.storage.from(bucket).remove([uploaded]);
      check(result.error);
      throw new AppError(409, "The garment changed. Reopen it and try again.");
    }
    if (
      form.get("remove_photo") === "true" &&
      previous?.photo_path &&
      previous.photo_path !== path
    )
      await db.storage.from(bucket).remove([previous.photo_path]);
    if (!editing && (wishlist || form.get("preview") !== "skip"))
      await startGarmentPreview(request, owner, result.data);
    return { id };
  });
}
