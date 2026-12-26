import {
  bucket,
  check,
  endpoint,
  getGarments,
  requestTimeZone,
  usageClient,
  type Session,
} from "../../../lib/server";
import { dispatchImageJob } from "../../../lib/dispatch-image";
import { expireImageWork, jobView } from "../../../lib/garment-images";
import { privateRecord } from "../../../lib/private-records";
import { planImagePath, planSnapshot } from "../../../lib/plan-preview";
import { planFields, type Plan } from "../../../lib/studio";
import {
  AppError,
  uuidField,
  wearerDay,
  type Garment,
} from "../../../lib/wardrobe";

async function preview(request: Request, session: Session) {
  const body = request.method === "POST" ? await request.json() : null;
  const id = uuidField(body?.id ?? new URL(request.url).searchParams.get("id"));
  const { owner, db } = session,
    admin = usageClient(),
    storage = db.storage.from(bucket);
  await expireImageWork(admin, owner);
  const latest = () =>
    admin
      .from("vp_image_jobs")
      .select("id,ticket,status,message,plan_snapshot")
      .eq("owner_id", owner)
      .eq("plan_id", id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
  const found = await latest();
  check(found.error);
  let job = found.data;
  if (!job || job.status === "failed" || job.status === "completed") {
    const file = await storage.list(owner + "/plan-previews", {
      search: id + ".jpg",
      limit: 1,
    });
    check(file.error);
    if (file.data?.some((f) => f.name === id + ".jpg")) {
      const signed = await storage.createSignedUrl(
        planImagePath(owner, id),
        3600,
      );
      check(signed.error);
      return { job: job && jobView(job), url: signed.data!.signedUrl };
    }
  }
  if (body && (!job || (job.status === "failed" && body.retry === job.id))) {
    if (!process.env.OPENAI_API_KEY)
      throw new AppError(
        503,
        "Outfit illustrations are unavailable.",
        "image_unavailable",
      );
    let snapshot = job?.plan_snapshot;
    if (!snapshot) {
      const saved =
        (await privateRecord<Plan>(owner, "plans/" + id + ".json")) ??
        (await privateRecord<Plan>(owner, "plan-ideas/" + id + ".json"));
      const catalog = (await getGarments(session, "stylist")) as Garment[];
      if (!saved && !body.plan)
        throw new AppError(404, "This outfit plan is unavailable.");
      const plan =
        saved ??
        planFields(
          body.plan,
          catalog,
          wearerDay(requestTimeZone(request, session)),
        );
      snapshot = planSnapshot(plan, catalog);
      if (!snapshot.pieces.length)
        throw new AppError(409, "This plan has no pieces to illustrate.");
    }
    const created = await admin
      .from("vp_image_jobs")
      .insert({
        id: crypto.randomUUID(),
        owner_id: owner,
        plan_id: id,
        plan_snapshot: snapshot,
      })
      .select("id,ticket,status,message,plan_snapshot")
      .single();
    if (created.error?.code === "23505") {
      const other = await latest();
      check(other.error);
      job = other.data;
    } else {
      check(created.error);
      job = created.data;
    }
  }
  if (body && job?.status === "queued")
    await dispatchImageJob(request, admin, job);
  if (job?.status === "completed")
    throw new AppError(
      503,
      "The saved plan illustration is unavailable in photo storage.",
      "missing_plan_illustration",
    );
  return { job: job && jobView(job), url: null };
}
export function GET(request: Request) {
  return endpoint(request, (session) => preview(request, session));
}
export function POST(request: Request) {
  return endpoint(request, (session) => preview(request, session));
}
