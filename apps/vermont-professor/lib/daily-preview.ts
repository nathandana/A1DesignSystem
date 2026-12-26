import { check, requestTimeZone, usageClient, type Session } from "./server";
import { dispatchImageJob } from "./dispatch-image";
import { expireImageWork, jobView } from "./garment-images";
import { nextCalendarDay, outfitCalendar } from "./wardrobe";

export async function ensureDailyPreview(
  request: Request,
  session: Session,
  outfit?: string,
  reviewed = false,
) {
  if (!process.env.OPENAI_API_KEY || !process.env.SUPABASE_SERVICE_ROLE_KEY)
    return { job: null, ready: false };
  const admin = usageClient(),
    owner = session.owner;
  const calendar = outfitCalendar(requestTimeZone(request, session));
  let day = calendar.day;
  if (outfit && !reviewed) {
    const selected = await session.db
      .from("vp_outfits")
      .select("day")
      .eq("owner_id", owner)
      .eq("id", outfit)
      .in("day", [calendar.today, nextCalendarDay(calendar.today)])
      .maybeSingle();
    check(selected.error);
    if (!selected.data) return { job: null, ready: false };
    day = selected.data.day;
  }
  await expireImageWork(admin, owner);
  const result = reviewed
    ? await admin.rpc("vp_ensure_review_preview", {
        p_owner: owner,
        p_suggestion: outfit,
      })
    : await admin.rpc("vp_ensure_daily_preview", {
        p_owner: owner,
        p_day: day,
        p_outfit: outfit ?? null,
      });
  check(result.error);
  const job = result.data;
  if (!job || job.ready) return { job: null, ready: Boolean(job?.ready) };
  await dispatchImageJob(request, admin, job);
  return { job: jobView(job), ready: false };
}

// The outfit or photo has already been saved. Opening Today will pick up an
// interrupted dispatch without resubmitting that original change.
export async function startPreviewAfterSave(
  request: Request,
  session: Session,
  outfit?: string,
  reviewed = false,
) {
  try {
    await ensureDailyPreview(request, session, outfit, reviewed);
  } catch {
    console.warn("Could not start the saved outfit's preview.");
  }
}
