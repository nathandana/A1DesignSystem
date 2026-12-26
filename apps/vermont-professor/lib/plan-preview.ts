import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { garmentDetails } from "./garment-details.ts";
import { suggestedRole } from "./garment-role.ts";
import {
  generateWardrobeImage,
  checkImageStorage as check,
} from "./openai-images.ts";
import { previewDirection } from "./outfit-previews.ts";
import { previewImageGroup } from "./preview-inputs.ts";
import type { Plan } from "./studio.ts";
import type { Garment, Slot } from "./wardrobe.ts";

type PreviewPiece = {
  name: string;
  category: Slot;
  color?: string;
  brand?: string;
  materials?: string[];
  photo?: string;
};
export type PlanSnapshot = { occasion: string; pieces: PreviewPiece[] };

export function planSnapshot(plan: Plan, garments: Garment[]): PlanSnapshot {
  const catalog = new Map(garments.map((g) => [g.id, g]));
  return {
    occasion: plan.occasion,
    pieces: [
      ...plan.ids.flatMap((id) => {
        const g = catalog.get(id);
        return g
          ? [
              {
                name: g.name,
                category: g.category,
                color: g.color,
                brand: g.brand,
                materials: garmentDetails(g).materials,
                photo: g.photo_path || g.generated_path || undefined,
              },
            ]
          : [];
      }),
      ...plan.additions.map((name) => ({
        name,
        category: plan.additionCategories?.[name] ?? suggestedRole(name),
      })),
    ],
  };
}

export function planImagePath(owner: string, planId: string) {
  return owner + "/plan-previews/" + planId + ".jpg";
}

export async function renderPlanPreview(
  db: SupabaseClient,
  owner: string,
  planId: string,
  jobId: string,
  plan: PlanSnapshot,
) {
  const [member, reference] = await Promise.all([
    db
      .from("vp_members")
      .select("preview_instructions")
      .eq("user_id", owner)
      .single(),
    db
      .from("vp_reference_photos")
      .select("photo_path")
      .eq("owner_id", owner)
      .order("is_default", { ascending: false })
      .order("created_at")
      .limit(1)
      .maybeSingle(),
  ]);
  check(member.error);
  check(reference.error);
  const store = db.storage.from("vp-garments");
  async function input(path: string, label: string) {
    const file = await store.download(path, { cacheNonce: randomUUID() });
    return file.data ? [{ photo: file.data, label }] : [];
  }
  const inputs = reference.data
    ? await input(
        reference.data.photo_path,
        "the wearer reference for likeness and proportions",
      )
    : [];
  const wearer = inputs.length > 0;
  const withPhotos = plan.pieces.filter((p) => p.photo);
  for (let i = 0; i < withPhotos.length && inputs.length < 16; i += 6) {
    const photos = (
      await Promise.all(
        withPhotos.slice(i, i + 6).map((p) => input(p.photo!, p.name)),
      )
    ).flat();
    inputs.push(
      ...(await previewImageGroup(photos)).slice(0, 16 - inputs.length),
    );
  }
  const prompt = [
    wearer
      ? "Create one full-length front-facing portrait of the reference wearer dressed in the planned outfit. Include head and footwear. Preserve their apparent age and appearance. Dress them in the named layers in their natural order."
      : "Create a single realistic overhead flat lay of this planned outfit. Arrange each piece on one surface so its shape, color and layering are clear.",
    previewDirection(member.data?.preview_instructions, plan.occasion),
    "Use all and only the pieces in this list, including suggested additions. Match the garment reference photos. Keep underwear naturally under clothing on a person. No text or captions.",
    ...inputs.map((p, i) => "Image " + (i + 1) + " shows " + p.label + "."),
    JSON.stringify(plan.pieces.map(({ photo: _photo, ...details }) => details)),
  ].join("\n");
  const bytes = await generateWardrobeImage(
    db,
    owner,
    prompt,
    inputs.map((p) => p.photo),
  );
  const path = planImagePath(owner, planId);
  const upload = await store.upload(path, bytes, {
    contentType: "image/jpeg",
    upsert: false,
  });
  if (
    upload.error &&
    String(upload.error.statusCode) !== "409" &&
    !/already exists/i.test(upload.error.message)
  )
    check(upload.error);
  check(
    (
      await db
        .from("vp_image_jobs")
        .update({ status: "completed", updated_at: new Date().toISOString() })
        .eq("owner_id", owner)
        .eq("id", jobId)
        .eq("status", "running")
    ).error,
  );
}
