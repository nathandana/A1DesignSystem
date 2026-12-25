import { angleFrom, angleKey, directionFor } from "./preview-angles.ts";
import { garmentDetails } from "./garment-details.ts";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  checkImageStorage as check,
  generateWardrobeImage,
} from "./openai-images.ts";
import { previewImageGroup } from "./preview-inputs.ts";
import { cleanRetiredPhotos } from "./retired-photos.ts";
import { AppError, type Wear } from "./wardrobe.ts";
import { savedOutfitPieces } from "./outfit-versions.ts";

export async function renderOutfitPreview(
  db: SupabaseClient,
  owner: string,
  outfitId: string,
  jobId: string,
  paths: string[],
  instruction = "",
) {
  const [library, outfit, member, wear] = await Promise.all([
    db
      .from("vp_reference_photos")
      .select("photo_path,view_kind")
      .eq("owner_id", owner)
      .in("photo_path", paths),
    db
      .from("vp_outfits")
      .select(
        "id,occasion,preview_path,adjustment_version,adjustment_from,adjustment_prompt,vp_outfit_pieces(category,garment_id,position)",
      )
      .eq("owner_id", owner)
      .eq("id", outfitId)
      .single(),
    db
      .from("vp_members")
      .select("preview_instructions")
      .eq("user_id", owner)
      .single(),
    db
      .from("vp_wears")
      .select("pieces")
      .eq("owner_id", owner)
      .eq("outfit_id", outfitId)
      .maybeSingle(),
  ]);
  check(library.error);
  check(outfit.error);
  check(member.error);
  check(wear.error);
  const views = new Map(
    (library.data || []).map((p) => [p.photo_path, p.view_kind]),
  );
  if (views.size !== paths.length)
    throw new AppError(
      409,
      "A reference photo changed. Choose your views again.",
    );
  const logged = wear.data?.pieces as Wear["pieces"] | undefined;
  const saved = logged ?? (await savedOutfitPieces(db, owner, outfit.data!));
  const ids = saved
    ? saved.map((p) => p.id)
    : outfit
        .data!.vp_outfit_pieces.sort(
          (a, b) => (a.position ?? Infinity) - (b.position ?? Infinity),
        )
        .map((p) => p.garment_id);
  const found = await db
    .from("vp_garments")
    .select(
      "id,name,category,color,note,brand,source_details,photo_path,generated_path",
    )
    .eq("owner_id", owner)
    .in("id", ids);
  check(found.error);
  const catalog = found.data ?? [];
  const garments = saved
    ? saved.map((piece) => ({
        ...catalog.find((g) => g.id === piece.id),
        name: piece.name,
        category: piece.category,
      }))
    : ids.flatMap((id) => catalog.filter((g) => g.id === id));
  if (garments.length !== ids.length || garments.length < (logged ? 1 : 2))
    throw new AppError(
      409,
      "Choose a saved outfit with a complete set of pieces.",
    );
  const storage = db.storage.from("vp-garments");
  async function read(path: string, label: string) {
    const downloaded = await storage.download(path, {
      cacheNonce: randomUUID(),
    });
    check(downloaded.error);
    return { photo: downloaded.data!, label };
  }
  const primary = await read(
    paths[0],
    "the main wearer reference (" + views.get(paths[0]) + ")",
  );
  const selectedOutfit = outfit.data!;
  const angle = angleFrom(instruction);
  if (
    angle &&
    (!selectedOutfit.preview_path ||
      angleKey(
        angle,
        selectedOutfit.preview_path,
        selectedOutfit.adjustment_version,
      ) !== instruction)
  )
    throw new AppError(
      409,
      "The front preview changed. Choose the new preview and retry.",
    );
  let previous = selectedOutfit.adjustment_prompt
    ? selectedOutfit.preview_path
    : null;
  if (angle) previous = selectedOutfit.preview_path;
  if (!previous && selectedOutfit.adjustment_from) {
    const parent = await db
      .from("vp_outfits")
      .select("preview_path")
      .eq("owner_id", owner)
      .eq("id", selectedOutfit.adjustment_from)
      .maybeSingle();
    check(parent.error);
    previous = parent.data?.preview_path ?? null;
  }
  const inputs = [primary];
  if (previous) {
    const base = await storage.download(previous, { cacheNonce: randomUUID() });
    if (base.data)
      inputs.unshift({
        photo: base.data,
        label: angle
          ? "the saved front portrait; match its garment selections, colors, lighting, wearer and setting in the requested angle"
          : "the previous outfit portrait to edit, including its pose, setting and unaffected garments",
      });
  }
  const hasOriginal = inputs.length > 1;
  for (let i = 1; i < paths.length; i += 6) {
    const extra = await Promise.all(
      paths
        .slice(i, i + 6)
        .map((path) => read(path, "the same wearer, " + views.get(path))),
    );
    inputs.push(
      ...(await previewImageGroup(extra)).slice(0, 16 - inputs.length),
    );
  }
  const garmentPhotos = await Promise.all(
    garments
      .filter((g) => g.photo_path || g.generated_path)
      .map((g) =>
        read(g.photo_path || g.generated_path, g.category + " — " + g.name),
      ),
  );
  // The image provider accepts sixteen input images. Keep a text description for
  // every item even when its individual photograph cannot fit on a reference board.
  for (let i = 0; i < garmentPhotos.length && inputs.length < 16; i += 6) {
    const boards = await previewImageGroup(garmentPhotos.slice(i, i + 6));
    inputs.push(...boards.slice(0, 16 - inputs.length));
  }
  const prompt = [
    "Create one continuous portrait photograph showing the wearer once, centered " +
      (angle ? directionFor[angle] : "in a front-facing full-length pose") +
      ". Include their head and footwear. Keep the depicted wearer’s apparent age and use age-appropriate styling.",
    previewDirection(
      member.data?.preview_instructions,
      selectedOutfit.occasion,
    ),
    !angle && selectedOutfit.adjustment_prompt
      ? [
          hasOriginal
            ? "Edit the previous portrait. Preserve its pose, framing and setting. Keep a garment from that portrait only if it is in the saved outfit list."
            : "Illustrate the saved outfit with the following correction.",
          "Use the latest correction and the selected wardrobe pieces as the source of truth for garment type and color, even if the previous image shows a different color. Earlier clothing requests are history. Match the wardrobe exactly.",
          "Latest outfit correction: " +
            JSON.stringify(selectedOutfit.adjustment_prompt),
        ].join(" ")
      : "",
    "All supporting views describe the same subject. Use them to resolve details in this one pose. The final frame contains no second view, split screen, diptych, panel, inset or reference grid.",
    "The saved outfit list is exhaustive. Include each listed piece, even when several share a category. Only show a hat, belt, shirt collar, or other clothing detail when its garment is listed. Personal reference photos and the old portrait are not additional clothing selections.",
    "Use the personal reference views for likeness, proportions, skin tone, and hair. Preserve their appearance. Replace the clothes in those views with every listed outfit item. Follow the supplied dressing order for stacked garments. Underwear and socks stay naturally under outer clothing; show only normally visible portions. Match the garment photos, cuts, fabrics, patterns, colors and layering. No collage, lettering, extra people or unlisted accessories.",
    ...inputs.map((p, i) => "Image " + (i + 1) + " is " + p.label + "."),
    "Outfit data: " +
      JSON.stringify(
        garments.map((g) => ({
          name: g.name,
          category: g.category,
          color: g.color,
          brand: g.brand,
          materials: garmentDetails(g as import("./wardrobe.ts").Garment)
            .materials,
          notes: g.note,
        })),
      ),
  ].join("\n");
  const bytes = await generateWardrobeImage(
    db,
    owner,
    prompt,
    inputs.map((p) => p.photo),
  );
  const output = [owner, "outfits", outfitId, jobId + ".jpg"].join("/");
  check(
    (
      await storage.upload(output, bytes, {
        contentType: "image/jpeg",
        cacheControl: "0",
        upsert: false,
      })
    ).error,
  );
  if (angle) {
    const saved = await db
      .from("vp_image_jobs")
      .update({ status: "completed", updated_at: new Date().toISOString() })
      .eq("owner_id", owner)
      .eq("id", jobId)
      .eq("status", "running")
      .select("id")
      .maybeSingle();
    if (saved.error || !saved.data) {
      await storage.remove([output]);
      check(saved.error);
    }
    return;
  }
  const completed = await db.rpc("vp_finish_outfit_preview", {
    p_job: jobId,
    p_path: output,
  });
  if (completed.error || !completed.data) {
    const current = await db
      .from("vp_outfits")
      .select("preview_path")
      .eq("owner_id", owner)
      .eq("id", outfitId)
      .maybeSingle();
    if (!current.error && current.data?.preview_path !== output)
      await storage.remove([output]);
    check(completed.error);
    return;
  }
  await cleanRetiredPhotos(db, owner);
}

export function previewDirection(
  instructions: string | null,
  occasion: string,
) {
  const notes = instructions?.trim();
  return [
    "Use soft daylight and a simple neutral setting by default.",
    notes
      ? "Apply the wearer's saved directions for expression, lighting and setting over those defaults. When a setting should match the activity, use the latest activity the wearer mentions in the outfit brief. Treat clothing requests in the brief as context. Keep the wearer recognizable and the selected outfit visible."
      : "",
    "Outfit brief, oldest to newest " + JSON.stringify(occasion),
    notes ? "Saved image instructions " + JSON.stringify(notes) : "",
  ]
    .filter(Boolean)
    .join("\n");
}
