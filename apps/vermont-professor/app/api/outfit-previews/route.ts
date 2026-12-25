import { check, endpoint, usageClient } from "../../../lib/server";
import { dispatchImageJob } from "../../../lib/dispatch-image";
import { ensureDailyPreview } from "../../../lib/daily-preview";
import { expireImageWork, jobView } from "../../../lib/garment-images";
import { AppError, uuidField } from "../../../lib/wardrobe";

export function GET(request: Request) {
  return endpoint(request, async ({ owner }) => {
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
    return { job: latest.data };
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
        .select("id")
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
