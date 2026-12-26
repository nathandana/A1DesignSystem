import {
  check,
  endpoint,
  getGarments,
  requestTimeZone,
  usageClient,
} from "../../../lib/server";
import { getForecast } from "../../../lib/weather";
import { suggest, weekdayFor } from "../../../lib/stylist";
import { startPreviewAfterSave } from "../../../lib/daily-preview";
import {
  AppError,
  dateField,
  field,
  garmentSelection,
  maxOutfitBrief,
  missingSlots,
  slotLabels,
  uuidField,
  wearerDay,
  type Garment,
} from "../../../lib/wardrobe";

export function POST(request: Request) {
  return endpoint(request, async (session) => {
    const body = await request.json();
    const day = dateField(body.day);
    if (body.action === "wear") {
      if (day > wearerDay(requestTimeZone(request, session)))
        throw new AppError(
          400,
          "Log this outfit on or after the day you wear it.",
        );
      const { data, error } = await session.db.rpc("vp_confirm_wear", {
        p_outfit: field(body.outfit, "the outfit", 36, true),
        p_day: day,
        p_feedback: field(body.feedback ?? "", "your feedback", 800),
      });
      check(error);
      return { id: data };
    }
    if (!["suggest", "manual", "adjust", "new"].includes(body.action))
      throw new AppError(400, "Choose an outfit action.");
    const occasion = field(
      body.occasion ?? "",
      "the occasion and weather",
      maxOutfitBrief,
      body.action === "suggest",
    );
    const garments = (await getGarments(session, "stylist")) as Garment[];
    const missing = missingSlots(garments);
    if (missing.length && body.action === "manual" && !body.outfit)
      throw new AppError(
        409,
        "Add or make available these categories first: " +
          missing.map((s) => slotLabels[s].toLowerCase()).join(", ") +
          ".",
      );
    if (
      body.action === "adjust" ||
      body.action === "new" ||
      (body.action === "manual" && body.outfit)
    ) {
      const base = uuidField(body.outfit),
        id = uuidField(body.request_id),
        version = body.version == null ? null : uuidField(body.version);
      const prompt =
        body.action === "adjust"
          ? field(body.prompt, "your adjustment", maxOutfitBrief, true)
          : null;
      const existing = await session.db
        .from("vp_outfits")
        .select("id")
        .eq("owner_id", session.owner)
        .eq("day", day)
        .or("id.eq." + id + ",adjustment_version.eq." + id)
        .maybeSingle();
      check(existing.error);
      if (existing.data) {
        await startPreviewAfterSave(request, session, existing.data.id);
        return { id: existing.data.id };
      }
      const current = await session.db
        .from("vp_outfits")
        .select(
          "id,occasion,explanation,adjustment_version,vp_outfit_pieces(category,garment_id,position)",
        )
        .eq("owner_id", session.owner)
        .eq("day", day)
        .is("verified_from", null)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(1)
        .maybeSingle();
      check(current.error);
      current.data?.vp_outfit_pieces.sort(
        (a, b) => (a.position ?? Infinity) - (b.position ?? Infinity),
      );
      const expectedVersion =
        !Object.hasOwn(body, "version") &&
        current.data?.adjustment_version === base
          ? base
          : version;
      if (
        !current.data ||
        current.data.id !== base ||
        current.data.adjustment_version !== expectedVersion
      )
        throw new AppError(
          409,
          "A newer version of this outfit was saved. Close the editor and reopen it to edit the latest pieces.",
          "stale_outfit",
        );
      const forecast = await getForecast(session.forecastLocation, day);
      const revised =
        body.action === "manual"
          ? {
              ids: garmentSelection(
                body.ids,
                garments.map((g) =>
                  g.catalog_state === "wishlist" &&
                  current.data!.vp_outfit_pieces.some(
                    (p) => p.garment_id === g.id,
                  )
                    ? { ...g, available: true }
                    : g,
                ),
              ),
              proposals: [],
              occasion: current.data.occasion,
              explanation: "",
              learnedStyle: null,
            }
          : prompt !== null
            ? await suggest(session, current.data.occasion, garments, {
                day,
                forecast,
                adjustment: { request: prompt, outfit: current.data },
              })
            : await suggest(
                session,
                "Everyday outfit for " + weekdayFor(day),
                garments,
                {
                  day,
                  forecast,
                  freshFrom: current.data.vp_outfit_pieces.map(
                    (p) => p.garment_id,
                  ),
                },
              );
      const result = await usageClient().rpc("vp_save_stylist_proposals", {
        p_owner: session.owner,
        p_request: {
          mode: "edit",
          id,
          day,
          base,
          version: expectedVersion,
          source: body.action === "manual" ? "manual" : "stylist",
          prompt:
            body.action === "manual"
              ? "Use the wearer’s selected garments in their saved order."
              : prompt,
          ids: revised.ids,
          proposals: revised.proposals,
          occasion: revised.occasion,
          explanation: revised.explanation,
          forecast,
          previous_memory: session.learnedStyle,
          memory: revised.learnedStyle,
        },
      });
      check(result.error);
      if (!result.data)
        throw new AppError(
          409,
          "The outfit or your preferences changed while the stylist was working. Reopen Adjust outfit to see the latest version.",
          "stale_outfit",
        );
      await startPreviewAfterSave(request, session, result.data);
      return { id: result.data };
    }
    const generated = body.action === "suggest";
    const outfit = generated
      ? await suggest(session, occasion, garments, {
          day,
          forecast: await getForecast(session.forecastLocation, day),
        })
      : { ids: garmentSelection(body.ids, garments), explanation: "" };
    const { data, error } = generated
      ? await usageClient().rpc("vp_save_stylist_proposals", {
          p_owner: session.owner,
          p_request: {
            mode: "suggest",
            id: body.request_id
              ? uuidField(body.request_id)
              : crypto.randomUUID(),
            day,
            occasion,
            explanation: outfit.explanation,
            ids: outfit.ids,
            proposals: "proposals" in outfit ? outfit.proposals : [],
          },
        })
      : await session.db.rpc("vp_save_outfit", {
          p_day: day,
          p_occasion: occasion,
          p_explanation: outfit.explanation,
          p_source: "manual",
          p_ids: outfit.ids,
        });
    check(error);
    await startPreviewAfterSave(request, session, data);
    return { id: data };
  });
}
