import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AppError, type ForecastPlace } from "./wardrobe.ts";

import { catalogCategory } from "./categories.ts";
import {
  legacyProfile,
  openProfile,
  readQuiz,
  type StyleQuiz,
} from "./style-quiz.ts";
export const bucket = "vp-garments";
export type Session = {
  db: SupabaseClient;
  owner: string;
  profile: string;
  quiz?: StyleQuiz | null;
  previewInstructions: string;
  learnedStyle: string;
  forecastLocation: ForecastPlace | null;
  timezone: string | null;
};
export const memberFields =
  "style_profile,preview_instructions,learned_style,forecast_location,stylist_timezone";
export function requestTimeZone(request: Request, session: Session) {
  const zone = request.headers.get("X-Wardrobe-Time-Zone");
  if (!zone)
    return (
      session.timezone ||
      session.forecastLocation?.timezone ||
      "America/New_York"
    );
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return zone;
  } catch {
    throw new AppError(400, "Choose a valid local time zone.");
  }
}
export async function rememberTimeZone(request: Request, session: Session) {
  const zone = requestTimeZone(request, session);
  if (
    request.headers.has("X-Wardrobe-Time-Zone") &&
    zone !== session.timezone
  ) {
    const saved = await session.db
      .from("vp_members")
      .update({ stylist_timezone: zone })
      .eq("user_id", session.owner);
    check(saved.error);
  }
  return zone;
}
export function memberSession(
  db: SupabaseClient,
  owner: string,
  member: {
    style_profile: string;
    preview_instructions: string | null;
    learned_style: string | null;
    forecast_location: ForecastPlace | null;
    stylist_timezone: string | null;
  },
): Session {
  return {
    db,
    owner,
    profile:
      member.style_profile === legacyProfile
        ? openProfile
        : member.style_profile,
    previewInstructions: member.preview_instructions ?? "",
    learnedStyle: member.learned_style ?? "",
    forecastLocation: member.forecast_location,
    timezone: member.stylist_timezone,
  };
}
const stateless = {
  persistSession: false,
  autoRefreshToken: false,
  detectSessionInUrl: false,
};
export function publicConfig() {
  return {
    url: process.env.SUPABASE_URL || "",
    key: process.env.SUPABASE_ANON_KEY || "",
  };
}
export function usageClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key)
    throw new AppError(
      503,
      "AI suggestions are unavailable. You can still put an outfit together.",
    );
  return createClient(publicConfig().url, key, { auth: stateless });
}
async function sessionFor(request: Request): Promise<Session> {
  const header = request.headers.get("authorization") || "";
  if (!header.startsWith("Bearer ") || header.length < 12)
    throw new AppError(401, "Sign in with your A1 account.");
  const { url, key } = publicConfig();
  if (!url || !key)
    throw new AppError(503, "A1 sign-in is unavailable. Try again later.");
  const db = createClient(url, key, {
    auth: stateless,
    global: { headers: { Authorization: header } },
  });
  const { data, error } = await db.auth.getUser(header.slice(7));
  if (error || !data.user)
    throw new AppError(401, "Your A1 session expired. Sign in again.");
  const member = await db
    .from("vp_members")
    .select(memberFields)
    .eq("user_id", data.user.id)
    .maybeSingle();
  check(member.error);
  if (!member.data)
    throw new AppError(
      403,
      "This A1 account has no access to the wardrobe pilot.",
    );
  return {
    ...memberSession(db, data.user.id, member.data),
    quiz: readQuiz(data.user.user_metadata?.vp_style_quiz),
  };
}
export function check(error: { code?: string; message?: string } | null) {
  if (!error) return;
  if (error.code === "22023" || error.code === "23514")
    throw new AppError(
      409,
      "The wardrobe could not save these choices. Refresh to check whether any selected piece changed or became unavailable.",
      "wardrobe_validation",
      error.code,
    );
  if (error.code === "42501")
    throw new AppError(403, "You don’t have access to this wardrobe action.");
  console.error("Wardrobe operation failed", error.code || "storage");
  throw new AppError(
    503,
    "The wardrobe database could not complete this request. Refresh to check the saved state, then try again.",
    "wardrobe_storage",
    error.code,
  );
}
export async function endpoint(
  request: Request,
  operation: (session: Session) => Promise<unknown>,
) {
  const headers = {
    "Cache-Control": "private, no-store, max-age=0",
    Vary: "Authorization",
  };
  try {
    const session = await sessionFor(request);
    return Response.json(await operation(session), { headers });
  } catch (error) {
    const known = error instanceof AppError || error instanceof SyntaxError;
    const status = error instanceof AppError ? error.status : known ? 400 : 500;
    const reference = crypto.randomUUID();
    const code =
      error instanceof AppError && error.code
        ? error.code
        : error instanceof SyntaxError
          ? "invalid_request"
          : "wardrobe_" + status;
    const path = new URL(request.url).pathname;
    console.warn("Professor request failed", {
      reference,
      endpoint: path,
      method: request.method,
      status,
      code,
      detail:
        error instanceof AppError
          ? error.diagnostic
          : error instanceof Error
            ? error.name
            : "unknown",
    });
    return Response.json(
      {
        error:
          error instanceof AppError
            ? error.message
            : known
              ? "The request contained unreadable data. Refresh the page and retry."
              : "Professor could not finish this request. Refresh to check the saved state before retrying.",
        code,
        reference,
      },
      { status, headers: { ...headers, "X-Wardrobe-Request-Id": reference } },
    );
  }
}
export async function getGarments(
  { db, owner }: Session,
  list:
    | "wardrobe"
    | "wishlist"
    | "shopping"
    | "active"
    | "stylist" = "wardrobe",
) {
  const batchSize = 500;
  const garments = [];
  let after: string | undefined;
  for (;;) {
    const query = db
      .from("vp_garments")
      .select(
        "id,code,name,brand,rating,category,color,note,available,updated_at,photo_path,generated_path,source_details,catalog_state,date_added,shopping_at,bought",
      )
      .eq("owner_id", owner)
      .order("id")
      .limit(batchSize);
    if (list === "shopping")
      query.not("shopping_at", "is", null).neq("catalog_state", "deleted");
    else if (list === "active") query.neq("catalog_state", "deleted");
    else if (list !== "stylist") query.eq("catalog_state", list);
    const { data, error } = await (after ? query.gt("id", after) : query);
    check(error);
    garments.push(...(data ?? []));
    if (!data || data.length < batchSize) break;
    after = data[data.length - 1].id;
  }
  return garments
    .map((g) => ({ ...g, category: catalogCategory(g) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
