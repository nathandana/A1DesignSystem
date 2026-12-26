import { startWishlistPreviews } from "./new-garment-preview.ts";
import type { SupabaseClient } from "@supabase/supabase-js";
import { readQuiz } from "./style-quiz.ts";
import { check, getGarments, memberFields, memberSession } from "./server.ts";
import { suggest, weekdayFor } from "./stylist.ts";
import { getForecast } from "./weather.ts";
import { AppError, type Garment } from "./wardrobe.ts";
import { runImageJob } from "./garment-images.ts";
import { wardrobeFallback } from "./recommendations.ts";

type DailyState = {
  status: "queued" | "running" | "ready" | "failed" | "incomplete";
  id?: string;
  message?: string;
  ticket?: string;
};
export async function ensureDailyOutfit(
  db: SupabaseClient,
  owner: string,
  day: string,
  retry: boolean,
  dispatch: (ticket: string) => Promise<void>,
) {
  const result = await db.rpc("vp_claim_daily_outfit", {
    p_owner: owner,
    p_day: day,
    p_retry: retry,
  });
  check(result.error);
  const { status, id, message, ticket } = result.data as DailyState;
  if (status === "queued" && ticket) await dispatch(ticket);
  return { status, id, message };
}
export async function dispatchDailyOutfit(origin: string, ticket: string) {
  const url = new URL(origin);
  if (
    url.protocol !== "https:" ||
    !(
      url.hostname === "professor.a1design.app" ||
      /^(?:[a-z0-9-]+--)?a1design-professor\.netlify\.app$/.test(url.hostname)
    )
  )
    throw new AppError(503, "The daily stylist is unavailable on this host.");
  const res = await fetch(
    new URL("/.netlify/functions/daily-outfit-background", url.origin),
    {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticket }),
      signal: AbortSignal.timeout(5000),
    },
  ).catch(() => null);
  if (!res?.ok)
    throw new AppError(
      503,
      "The daily stylist could not start. Try again shortly.",
    );
}
export async function runDailyOutfit(db: SupabaseClient, ticket: string) {
  const claimed = await db
    .from("vp_daily_outfits")
    .update({ status: "running", updated_at: new Date().toISOString() })
    .eq("ticket", ticket)
    .eq("status", "queued")
    .select("owner_id,day")
    .maybeSingle();
  check(claimed.error);
  if (!claimed.data) return;
  const { owner_id: owner, day } = claimed.data;
  try {
    const member = await db
      .from("vp_members")
      .select(memberFields)
      .eq("user_id", owner)
      .single();
    check(member.error);
    const session = memberSession(db, owner, member.data!);
    const identity = await db.auth.admin.getUserById(owner);
    if (identity.error)
      throw new AppError(
        503,
        "The stylist could not read the saved wearer profile. Try again.",
      );
    session.quiz = readQuiz(identity.data.user?.user_metadata?.vp_style_quiz);
    const [wardrobe, forecast] = await Promise.all([
      getGarments(session, "stylist"),
      getForecast(session.forecastLocation, day),
    ]);
    const occasion = "Everyday outfit for " + weekdayFor(day);
    let outfit;
    try {
      outfit = await suggest(session, occasion, wardrobe as Garment[], {
        day,
        forecast,
      });
    } catch (e) {
      if (!(e instanceof AppError) || ![429, 502, 503].includes(e.status))
        throw e;
      outfit = {
        ...wardrobeFallback(wardrobe as Garment[], day, forecast),
        occasion,
      };
    }
    const saved = await db.rpc("vp_save_stylist_proposals", {
      p_owner: owner,
      p_request: {
        mode: "daily",
        id: ticket,
        day,
        ids: outfit.ids,
        proposals: "proposals" in outfit ? outfit.proposals : [],
        occasion: outfit.occasion,
        explanation: outfit.explanation,
        forecast,
      },
    });
    check(saved.error);
    if (saved.data !== ticket) return;
    const preview = await db.rpc("vp_ensure_daily_preview", {
      p_owner: owner,
      p_day: day,
      p_outfit: ticket,
    });
    check(preview.error);
    if (preview.data?.status === "queued")
      await runImageJob(db, preview.data.id, preview.data.ticket);
    if ("proposals" in outfit)
      await startWishlistPreviews(
        null,
        owner,
        outfit.proposals.map((p) => p.id),
      );
  } catch (error) {
    const message =
      error instanceof AppError
        ? error.message
        : "The daily stylist could not finish. Try again.";
    check(
      (
        await db
          .from("vp_daily_outfits")
          .update({
            status: "failed",
            message,
            updated_at: new Date().toISOString(),
          })
          .eq("ticket", ticket)
          .eq("status", "running")
      ).error,
    );
  }
}
