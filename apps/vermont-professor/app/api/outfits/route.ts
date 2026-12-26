import {
  check,
  endpoint,
  getGarments,
  requestTimeZone,
  usageClient,
} from "../../../lib/server";
import { getForecast } from "../../../lib/weather";
import {
  completeAlternates,
  selectOutfitAlternate,
  styleSelectedPieces,
  suggest,
  weekdayFor,
} from "../../../lib/stylist";
import { distinctAlternates } from "../../../lib/outfit-alternates";
import { prepareOutfitEdit } from "../../../lib/outfit-adjustment";
import { wornCategory } from "../../../lib/outfit-overlaps";
import { startPreviewAfterSave } from "../../../lib/daily-preview";
import {
  AppError,
  dateField,
  field,
  maxOutfitBrief,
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
    if (
      ![
        "suggest",
        "manual",
        "adjust",
        "new",
        "alternates",
        "select_alternate",
      ].includes(body.action)
    )
      throw new AppError(400, "Choose an outfit action.");
    const occasion = field(
      body.occasion ?? "",
      "the occasion and weather",
      maxOutfitBrief,
      body.action === "suggest",
    );
    const garments = (await getGarments(session, "stylist")) as Garment[];
    const instructions =
      body.action === "manual"
        ? field(
            body.instructions ?? "",
            "your outfit instructions",
            maxOutfitBrief,
          )
        : "";
    if (
      body.action === "adjust" ||
      body.action === "new" ||
      body.action === "alternates" ||
      body.action === "select_alternate" ||
      (body.action === "manual" && body.outfit)
    ) {
      const base = uuidField(body.outfit),
        id = uuidField(body.request_id),
        version = body.version == null ? null : uuidField(body.version);
      const rawSwaps = body.action === "adjust" ? (body.swap_ids ?? []) : [];
      if (
        !Array.isArray(rawSwaps) ||
        new Set(rawSwaps).size !== rawSwaps.length
      )
        throw new AppError(
          400,
          "Select each piece to swap once.",
          "invalid_swap_selection",
        );
      const swapIds = rawSwaps.map(uuidField);
      const prompt =
        body.action === "adjust"
          ? field(
              body.prompt ?? "",
              "your adjustment",
              maxOutfitBrief,
              !swapIds.length,
            ) || "Choose a replacement for each checked piece."
          : null;
      const existing = await session.db
        .from("vp_outfits")
        .select("id,explanation")
        .eq("owner_id", session.owner)
        .eq("day", day)
        .or("id.eq." + id + ",adjustment_version.eq." + id)
        .maybeSingle();
      check(existing.error);
      if (existing.data) {
        await startPreviewAfterSave(request, session, existing.data.id);
        return { id: existing.data.id, explanation: existing.data.explanation };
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
      const editable = prepareOutfitEdit(current.data, garments);
      if (body.action === "alternates") {
        const currentIds = editable.outfit.vp_outfit_pieces.map(
          (p) => p.garment_id,
        );
        try {
          const result = await suggest(
            session,
            current.data.occasion,
            editable.catalog,
            {
              day,
              forecast,
              freshFrom: currentIds,
              compare: true,
            },
          );
          return {
            alternatives: "alternatives" in result ? result.alternatives : [],
          };
        } catch (error) {
          if (
            !(error instanceof AppError) ||
            ![402, 429, 502, 503, 504].includes(error.status)
          )
            throw error;
          const combinations = distinctAlternates(
            [],
            editable.catalog,
            currentIds,
          );
          const alternatives = completeAlternates(
            session.owner,
            editable.catalog,
            currentIds,
            current.data.occasion,
            combinations.map((o) => ({ ...o, proposals: [] })),
          );
          if (!alternatives.length) throw error;
          return {
            alternatives,
            notice: "Showing wardrobe-based alternatives. " + error.message,
          };
        }
      }
      if (
        swapIds.some(
          (id) =>
            !editable.outfit.vp_outfit_pieces.some((p) => p.garment_id === id),
        )
      )
        throw new AppError(
          409,
          "A checked piece is no longer available in this outfit. Reopen the editor and select its current pieces.",
          "stale_swap_selection",
        );
      const exclude =
        body.action === "manual" && body.exclude_piece
          ? uuidField(body.exclude_piece)
          : null;
      const removed = current.data.vp_outfit_pieces.find(
        (p) => p.garment_id === exclude,
      );
      if (
        exclude &&
        (!removed || !Array.isArray(body.ids) || body.ids.includes(exclude))
      )
        throw new AppError(
          409,
          "This piece is no longer selected. Reopen the current outfit to edit it.",
          "stale_outfit",
        );
      const removedGarment = editable.catalog.find((g) => g.id === exclude);
      if (removed) {
        const previousIds = new Set(
          current.data.vp_outfit_pieces.map((p) => p.garment_id),
        );
        const additions: string[] = body.ids.filter(
          (id: string) => !previousIds.has(id),
        );
        if (additions.length > 1)
          throw new AppError(
            400,
            "Choose one replacement for this piece.",
            "invalid_replacement",
          );
        const replacement = editable.catalog.find((g) => g.id === additions[0]);
        const category = wornCategory(
          removedGarment ?? { category: removed.category },
        );
        if (replacement && wornCategory(replacement) !== category)
          throw new AppError(
            400,
            "Choose a replacement from " +
              slotLabels[category] +
              " for " +
              (removedGarment?.name ?? "this piece") +
              ".",
            "replacement_category",
          );
      }
      const revised =
        body.action === "select_alternate"
          ? {
              ...selectOutfitAlternate(
                session.owner,
                editable.catalog,
                body.choice,
              ),
              occasion: current.data.occasion,
            }
          : body.action === "manual"
            ? await styleSelectedPieces(
                session,
                body.ids,
                exclude
                  ? editable.catalog.map((g) =>
                      g.id === exclude
                        ? { ...g, catalog_state: "deleted", available: false }
                        : g,
                    )
                  : editable.catalog,
                {
                  day,
                  occasion: current.data.occasion,
                  instructions,
                  forecast,
                  omitted: editable.omitted,
                  removed: removed && {
                    id: removed.garment_id,
                    category: wornCategory(
                      removedGarment ?? { category: removed.category },
                    ),
                    name:
                      removedGarment?.name ??
                      slotLabels[removed.category as Garment["category"]],
                    replace: body.choose_replacement === true,
                  },
                },
              )
            : prompt !== null
              ? await suggest(
                  session,
                  current.data.occasion,
                  editable.catalog,
                  {
                    day,
                    forecast,
                    adjustment: {
                      request: prompt,
                      outfit: editable.outfit,
                      swapIds,
                    },
                  },
                )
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
              ? instructions ||
                "Use the wearer’s selected garments in their saved order."
              : body.action === "select_alternate"
                ? "Selected an alternate outfit."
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
      return { id: result.data, explanation: revised.explanation };
    }
    const generated = body.action === "suggest";
    const id = body.request_id
      ? uuidField(body.request_id)
      : crypto.randomUUID();
    if (body.request_id) {
      const prior = await session.db
        .from("vp_outfits")
        .select("id")
        .eq("id", id)
        .eq("owner_id", session.owner)
        .eq("day", day)
        .maybeSingle();
      check(prior.error);
      if (prior.data) {
        await startPreviewAfterSave(request, session, prior.data.id);
        return { id: prior.data.id };
      }
    }
    const forecast = await getForecast(session.forecastLocation, day);
    const outfit = generated
      ? await suggest(session, occasion, garments, { day, forecast })
      : await styleSelectedPieces(session, body.ids, garments, {
          day,
          occasion,
          instructions,
          forecast,
        });
    const { data, error } =
      generated || outfit.explanation
        ? await usageClient().rpc("vp_save_stylist_proposals", {
            p_owner: session.owner,
            p_request: {
              mode: "suggest",
              id,
              day,
              occasion: outfit.occasion,
              explanation: outfit.explanation,
              ids: outfit.ids,
              proposals: outfit.proposals,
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
