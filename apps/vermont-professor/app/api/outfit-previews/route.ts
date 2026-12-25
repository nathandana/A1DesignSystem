import { bucket, check, endpoint, usageClient } from "../../../lib/server";
import { dispatchImageJob } from "../../../lib/dispatch-image";
import { ensureDailyPreview } from "../../../lib/daily-preview";
import { expireImageWork, jobView } from "../../../lib/garment-images";
import { AppError, uuidField } from "../../../lib/wardrobe";

import {
  angleKey,
  secondaryAngles,
  type Angle,
} from "../../../lib/preview-angles";
export function GET(request: Request) {
  return endpoint(request, async ({ owner, db }) => {
    const id = uuidField(new URL(request.url).searchParams.get("outfit"));
    const admin = usageClient();
    await expireImageWork(admin, owner);
    const latest = await admin
      .from("vp_image_jobs")
      .select("id,status,message")
      .eq("owner_id", owner)
      .eq("outfit_id", id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    check(latest.error);
    if (new URL(request.url).searchParams.get("views") !== "1")
      return { job: latest.data };
    const target = await db
      .from("vp_outfits")
      .select("preview_path,adjustment_version")
      .eq("id", id)
      .eq("owner_id", owner)
      .maybeSingle();
    check(target.error);
    const views: Partial<Record<Angle, string>> = {};
    if (target.data?.preview_path) {
      const keys = secondaryAngles.map((a) =>
        angleKey(a, target.data!.preview_path, target.data!.adjustment_version),
      );
      const jobs = await admin
        .from("vp_image_jobs")
        .select("id,instruction")
        .eq("owner_id", owner)
        .eq("outfit_id", id)
        .eq("status", "completed")
        .in("instruction", keys)
        .order("created_at", { ascending: false })
        .limit(100);
      check(jobs.error);
      const paths = secondaryAngles.flatMap((angle, i) => {
        const j = jobs.data?.find((r) => r.instruction === keys[i]);
        return j
          ? [{ angle, path: owner + "/outfits/" + id + "/" + j.id + ".jpg" }]
          : [];
      });
      if (paths.length) {
        const signed = await db.storage.from(bucket).createSignedUrls(
          paths.map((p) => p.path),
          3600,
        );
        check(signed.error);
        for (const p of paths) {
          const url = signed.data?.find((s) => s.path === p.path)?.signedUrl;
          if (url) views[p.angle] = url;
        }
      }
    }
    return { job: latest.data, views };
  });
}
export function POST(request: Request) {
  return endpoint(request, async (session) => {
    const { db, owner } = session;
    if (!process.env.OPENAI_API_KEY)
      throw new AppError(503, "Outfit previews are unavailable.");
    const body = await request.json();
    const outfit = uuidField(body.outfit);
    if (body.automatic === true)
      return ensureDailyPreview(request, session, outfit);
    const id = uuidField(body.request_id);
    if (
      !Array.isArray(body.references) ||
      body.references.length < 1 ||
      body.references.length > 16
    )
      throw new AppError(400, "Choose between 1 and 16 reference photos.");
    const ids: string[] = body.references.map(uuidField);
    if (new Set(ids).size !== ids.length)
      throw new AppError(400, "Choose each reference photo once.");
    const [target, references] = await Promise.all([
      db
        .from("vp_outfits")
        .select("id,preview_path,adjustment_version")
        .eq("owner_id", owner)
        .eq("id", outfit)
        .maybeSingle(),
      db
        .from("vp_reference_photos")
        .select("id,photo_path")
        .eq("owner_id", owner)
        .in("id", ids),
    ]);
    check(target.error);
    check(references.error);
    if (!target.data || references.data?.length !== ids.length)
      throw new AppError(
        404,
        "This outfit or one of its reference photos is unavailable.",
      );
    const angle = body.angle || "front";
    if (
      angle !== "front" &&
      (!secondaryAngles.includes(angle) || !target.data.preview_path)
    )
      throw new AppError(
        400,
        "Create a front preview before choosing another view.",
      );
    if (angle === "comparison" && ids.length < 2)
      throw new AppError(
        400,
        "Select a main and an additional reference for comparison.",
      );
    const instruction =
      angle === "front"
        ? ""
        : angleKey(
            angle,
            target.data.preview_path,
            target.data.adjustment_version,
          );
    const paths = new Map(references.data.map((r) => [r.id, r.photo_path]));
    const admin = usageClient();
    await expireImageWork(admin, owner);
    const fields = "id,ticket,status,message";
    const sameJob = () =>
      admin
        .from("vp_image_jobs")
        .select(fields)
        .eq("owner_id", owner)
        .eq("id", id)
        .eq("outfit_id", outfit)
        .maybeSingle();
    let existing = await sameJob();
    check(existing.error);
    let job = existing.data;
    if (!job) {
      const inserted = await admin
        .from("vp_image_jobs")
        .insert({
          id,
          owner_id: owner,
          outfit_id: outfit,
          instruction,
          reference_paths: ids.map((key) => paths.get(key)),
        })
        .select(fields)
        .single();
      if (inserted.error?.code === "23505") {
        existing = await sameJob();
        check(existing.error);
        if (!existing.data)
          throw new AppError(
            409,
            "An outfit preview is already in progress. Check its status.",
          );
        job = existing.data;
      } else {
        check(inserted.error);
        job = inserted.data!;
      }
    }
    await dispatchImageJob(request, admin, job);
    return { job: jobView(job) };
  });
}
