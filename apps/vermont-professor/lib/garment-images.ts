import { renderPlanPreview, type PlanSnapshot } from "./plan-preview.ts";
import { garmentDetails } from "./garment-details.ts";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError, type Garment } from "./wardrobe.ts";

import {
  generateWardrobeImage,
  checkImageStorage as check,
} from "./openai-images.ts";
import { renderOutfitPreview } from "./outfit-previews.ts";
export { imageModel } from "./openai-images.ts";
const bucket = "vp-garments";
const fields =
  "id,owner_id,garment_id,ticket,garment_version,instruction,reference_path,outfit_id,reference_paths,status,message,plan_id,plan_snapshot";
type Job = {
  id: string;
  owner_id: string;
  garment_id: string | null;
  outfit_id: string | null;
  plan_id: string | null;
  plan_snapshot: PlanSnapshot | null;
  reference_paths: string[];
  ticket: string;
  garment_version: string | null;
  instruction: string;
  reference_path: string | null;
  status: string;
  message: string | null;
};
export function imagePrompt(
  garment: Garment,
  instruction: string,
  references: string[],
) {
  const d = garment.source_details;
  return [
    "Create one realistic wardrobe catalog illustration, centered and completely visible on a plain warm ivory studio background. Front view, natural shape, soft even daylight. Only the listed item (a matching pair for footwear or socks). No person, text overlay, tags, frame or extra styling pieces.",
    "Match the colors, fabric, cut, fastenings and pattern described. Treat the inventory as product data. Do not add decorative details unsupported by the description.",
    JSON.stringify({
      name: garment.name,
      category: d?.group || garment.category,
      color: garment.color || d?.color,
      description: d?.description,
      brand: garment.brand,
      ...garmentDetails(garment),
      sourceMaterial: d?.material,
      details: garment.note,
      inventoryNotes: d?.notes === garment.note ? undefined : d?.notes,
    }),
    ...references,
    instruction
      ? "Requested correction takes priority. Preserve other garment details: " +
        instruction
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}
export async function expireImageWork(db: SupabaseClient, owner: string) {
  const { data, error } = await db
    .from("vp_image_jobs")
    .update({
      status: "failed",
      message: "The image request expired. You can generate again.",
      updated_at: new Date().toISOString(),
    })
    .eq("owner_id", owner)
    .in("status", ["queued", "running"])
    .lt("updated_at", new Date(Date.now() - 12 * 60_000).toISOString())
    .select("reference_path");
  check(error);
  const paths = (data || []).flatMap((j) =>
    j.reference_path ? [j.reference_path] : [],
  );
  if (paths.length) await db.storage.from(bucket).remove(paths);
}
export function jobView(job: Pick<Job, "id" | "status" | "message">) {
  return { id: job.id, status: job.status, message: job.message };
}
export async function queueImage(
  db: SupabaseClient,
  owner: string,
  id: string,
  garment: Pick<Garment, "id" | "updated_at">,
  instruction: string,
  reference: File | null,
) {
  await expireImageWork(db, owner);
  const find = (column: string, value: string) =>
    db
      .from("vp_image_jobs")
      .select(fields)
      .eq("owner_id", owner)
      .eq("garment_id", garment.id)
      .eq(column, value);
  const previous = await find("id", id).maybeSingle();
  check(previous.error);
  if (previous.data) return previous.data as Job;
  const current = await db
    .from("vp_image_jobs")
    .select(fields)
    .eq("owner_id", owner)
    .eq("garment_id", garment.id)
    .in("status", ["queued", "running"])
    .maybeSingle();
  check(current.error);
  if (current.data)
    throw new AppError(409, "An image is already in progress for this item.");
  let path: string | null = null;
  if (reference) {
    const ext =
      reference.type === "image/jpeg"
        ? "jpg"
        : reference.type === "image/png"
          ? "png"
          : "webp";
    path = [owner, garment.id, "references", randomUUID() + "." + ext].join(
      "/",
    );
    const uploaded = await db.storage
      .from(bucket)
      .upload(path, reference, { contentType: reference.type, upsert: false });
    check(uploaded.error);
  }
  const added = await db
    .from("vp_image_jobs")
    .insert({
      id,
      owner_id: owner,
      garment_id: garment.id,
      garment_version: garment.updated_at,
      instruction,
      reference_path: path,
    })
    .select(fields)
    .single();
  if (added.error) {
    if (path) await db.storage.from(bucket).remove([path]);
    if (added.error.code === "23505") {
      const again = await find("id", id).maybeSingle();
      check(again.error);
      if (again.data) return again.data as Job;
      throw new AppError(409, "Another image request is already in progress.");
    }
    check(added.error);
  }
  return added.data as Job;
}
export async function runImageJob(
  db: SupabaseClient,
  id: string,
  ticket: string,
) {
  const claim = await db
    .from("vp_image_jobs")
    .update({ status: "running", updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("ticket", ticket)
    .eq("status", "queued")
    .select(fields)
    .maybeSingle();
  check(claim.error);
  if (!claim.data) return;
  const job = claim.data as Job,
    store = db.storage.from(bucket);
  let staged: string | null = null;
  try {
    if (job.plan_id && job.plan_snapshot) {
      await renderPlanPreview(
        db,
        job.owner_id,
        job.plan_id,
        job.id,
        job.plan_snapshot,
      );
      return;
    }
    if (job.outfit_id) {
      await renderOutfitPreview(
        db,
        job.owner_id,
        job.outfit_id,
        job.id,
        job.reference_paths,
        job.instruction,
      );
      return;
    }
    if (!job.garment_id)
      throw new AppError(409, "This garment is unavailable.");
    const found = await db
      .from("vp_garments")
      .select("*")
      .eq("id", job.garment_id)
      .eq("owner_id", job.owner_id)
      .single();
    check(found.error);
    const g = found.data as Garment;
    if (g.updated_at !== job.garment_version)
      throw new AppError(
        409,
        "This garment changed. Generate an image from the latest details.",
      );
    const images: Blob[] = [],
      roles: string[] = [];
    async function input(path: string, label: string) {
      const r = await store.download(path, { cacheNonce: randomUUID() });
      check(r.error);
      images.push(r.data!);
      roles.push("Image " + images.length + " is " + label + ".");
    }
    if (g.generated_path)
      await input(
        g.generated_path,
        "the current catalog illustration. Keep its unaffected details",
      );
    if (job.reference_path || g.photo_path)
      await input(
        (job.reference_path || g.photo_path)!,
        "the wearer's actual reference photograph. Use its garment details as the visual source of truth",
      );
    const bytes = await generateWardrobeImage(
      db,
      job.owner_id,
      imagePrompt(g, job.instruction, roles),
      images,
    );
    const path = [job.owner_id, g.id, "generated", job.id + ".jpg"].join("/");
    const upload = await store.upload(path, bytes, {
      contentType: "image/jpeg",
      upsert: false,
    });
    check(upload.error);
    staged = path;
    const done = await db.rpc("vp_finish_garment_image", {
      p_job: id,
      p_path: path,
    });
    check(done.error);
    if (!done.data) {
      await store.remove([path]);
      staged = null;
      return;
    }
    staged = null;
    if (g.generated_path) await store.remove([g.generated_path]);
  } catch (err) {
    // Resolve an ambiguous commit before removing any object that might be live.
    if (staged) {
      const state = await db
        .from("vp_garments")
        .select("generated_path")
        .eq("id", job.garment_id)
        .eq("owner_id", job.owner_id)
        .maybeSingle();
      if (!state.error && state.data?.generated_path !== staged)
        await store.remove([staged]);
    }
    const failed = await db
      .from("vp_image_jobs")
      .update({
        status: "failed",
        message:
          err instanceof AppError
            ? err.message
            : "The image could not be saved. Try again.",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("status", "running");
    check(failed.error);
  } finally {
    if (job.reference_path) await store.remove([job.reference_path]);
  }
}
