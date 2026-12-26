import {
  bucket,
  check,
  endpoint,
  getGarments,
  rememberTimeZone,
  usageClient,
} from "../../../lib/server";
import {
  AppError,
  dateField,
  field,
  maxStyleNotes,
  nextCalendarDay,
  outfitCalendar,
} from "../../../lib/wardrobe";
import { garmentPhotos } from "../../../lib/garment-photos";
import { recentRecords } from "../../../lib/private-records";
import type { CustomCategory } from "../../../lib/wardrobe";
import { catalogCategory } from "../../../lib/categories";
import { getForecast } from "../../../lib/weather";
import { getWearPage } from "../../../lib/wear-history";
import { cleanRetiredPhotos } from "../../../lib/retired-photos";
import { savedOutfitPieces } from "../../../lib/outfit-versions";

export const dynamic = "force-dynamic";
export function GET(request: Request) {
  return endpoint(request, async (session) => {
    const { db, owner, profile } = session;
    const zone = await rememberTimeZone(request, session);
    const calendar = outfitCalendar(zone);
    const requestedDay = new URL(request.url).searchParams.get("day");
    const day =
      requestedDay === "today"
        ? calendar.today
        : requestedDay === "tomorrow"
          ? nextCalendarDay(calendar.today)
          : requestedDay === null
            ? calendar.day
            : dateField(requestedDay);
    const [
      garments,
      outfit,
      wears,
      references,
      forecast,
      lastWorn,
      customCategories,
      previews,
    ] = await Promise.all([
      getGarments(session, "active"),
      db
        .from("vp_outfits")
        .select(
          "id,day,occasion,explanation,source,adjustment_version,forecast,review_outcome:wear_review->>outcome,preview_path,vp_outfit_pieces(garment_id,category,position)",
        )
        .eq("owner_id", owner)
        .eq("day", day)
        .is("verified_from", null)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(1)
        .maybeSingle(),
      getWearPage(session),
      db
        .from("vp_reference_photos")
        .select("id,label,view_kind,is_default,updated_at,photo_path")
        .eq("owner_id", owner)
        .order("is_default", { ascending: false })
        .order("created_at")
        .order("id"),
      getForecast(session.forecastLocation, day),
      db.rpc("vp_last_worn"),
      recentRecords<CustomCategory>(owner, "categories", 1000),
      process.env.SUPABASE_SERVICE_ROLE_KEY
        ? usageClient()
            .from("vp_image_jobs")
            .select("garment_id")
            .eq("owner_id", owner)
            .not("garment_id", "is", null)
            .in("status", ["queued", "running"])
            .gte("updated_at", new Date(Date.now() - 12 * 60000).toISOString())
        : null,
      cleanRetiredPhotos(db, owner),
    ]);
    check(outfit.error);
    outfit.data?.vp_outfit_pieces.sort(
      (a, b) => (a.position ?? Infinity) - (b.position ?? Infinity),
    );
    check(references.error);
    check(lastWorn.error);
    const selectedIds = new Set(
      outfit.data?.vp_outfit_pieces.map((p) => p.garment_id),
    );
    const relevant = garments.filter(
      (g) => g.catalog_state === "wardrobe" || selectedIds.has(g.id),
    );
    const paths = relevant.flatMap((g) =>
      [
        g.photo_path,
        g.generated_path,
        ...garmentPhotos(g).map((p) => p.path),
      ].filter(Boolean),
    );
    const urls = new Map<string, string>();
    for (const reference of references.data || [])
      paths.push(reference.photo_path);
    if (outfit.data?.preview_path) paths.push(outfit.data.preview_path);
    const [signed, pieces] = await Promise.all([
      paths.length
        ? db.storage.from(bucket).createSignedUrls(paths, 3600)
        : null,
      outfit.data ? savedOutfitPieces(db, owner, outfit.data) : null,
    ]);
    check(signed?.error ?? null);
    for (const photo of signed?.data ?? [])
      if (photo.path && photo.signedUrl) urls.set(photo.path, photo.signedUrl);
    const catalog = new Map(garments.map((g) => [g.id, g]));
    const pending = new Set(previews?.data?.map((row) => row.garment_id));
    const visible = relevant.map((g) => ({
      photos: garmentPhotos(g).map((p) => ({ ...p, url: urls.get(p.path) })),
      ...g,
      last_worn: lastWorn.data?.[g.id] ?? null,
      photo_url: urls.get(g.photo_path),
      generated_url: urls.get(g.generated_path),
      previewPending: pending.has(g.id),
    }));
    return {
      day,
      today: calendar.today,
      customCategories,
      garments: visible.filter((g) => g.catalog_state === "wardrobe"),
      proposedItems: visible.filter((g) => g.catalog_state === "wishlist"),
      references: (references.data || []).map(
        ({ photo_path, ...reference }) => ({
          ...reference,
          photo_url: urls.get(photo_path),
        }),
      ),
      outfit: outfit.data && {
        ...outfit.data,
        vp_outfit_pieces: outfit.data.vp_outfit_pieces.map((p) => ({
          ...p,
          category:
            p.category === "layer" &&
            catalog.get(p.garment_id)?.category === "outerwear"
              ? "outerwear"
              : p.category,
        })),
        saved_pieces: pieces?.map((p) => ({
          ...p,
          category: catalogCategory({
            ...p,
            source_details: catalog.get(p.id)?.source_details,
          }),
        })),
        preview_url: urls.get(outfit.data.preview_path),
      },
      ...wears,
      profile,
      quiz: session.quiz,
      previewInstructions: session.previewInstructions,
      learnedStyle: session.learnedStyle,
      forecastLocation: session.forecastLocation,
      forecast,
      aiEnabled: Boolean(
        process.env.OPENAI_API_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY,
      ),
    };
  });
}
export function PATCH(request: Request) {
  return endpoint(request, async ({ db, owner }) => {
    const body = await request.json();
    const profile = field(
      body.profile,
      "style preferences",
      maxStyleNotes,
      true,
    );
    if (Object.hasOwn(body, "learnedStyle")) {
      const result = await db.rpc("vp_edit_style_preferences", {
        p_profile: profile,
        p_previous: field(
          body.previousLearnedStyle,
          "previous learned preferences",
          maxStyleNotes,
        ),
        p_value: field(body.learnedStyle, "learned preferences", maxStyleNotes),
      });
      check(result.error);
      if (!result.data)
        throw new AppError(
          409,
          "Your preferences changed. Reopen the editor to review them.",
        );
    } else {
      check(
        (
          await db
            .from("vp_members")
            .update({ style_profile: profile })
            .eq("user_id", owner)
        ).error,
      );
    }
    return { saved: true };
  });
}
