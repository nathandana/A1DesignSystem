import {
  AppError,
  field,
  garmentSelection,
  slots,
  slotLabels,
  type Garment,
  type Slot,
  type Forecast,
} from "./wardrobe.ts";
import { wornCategory } from "./outfit-overlaps.ts";

type RatedGarment = Pick<Garment, "id" | "category" | "available" | "rating">;
type OutfitOption = { ids: string[]; explanation: string };

export function wardrobeFallback(
  garments: RatedGarment[],
  day: string,
  forecast: Forecast | null,
): OutfitOption {
  const picks: string[] = [];
  const rotation = Math.floor(Date.parse(day + "T12:00:00Z") / 86400000);
  const has = (slot: Slot) =>
    garments.some((g) => g.category === slot && g.available);
  const base: Slot[] =
    has("one_piece") && !(has("top") && has("bottom"))
      ? ["one_piece"]
      : ["top", "bottom"];
  const categories: Slot[] = [...base, "shoes", "underwear", "socks"];
  if (forecast && forecast.lowF <= 50) categories.push("layer");
  if (forecast && (forecast.lowF <= 45 || (forecast.rainChance ?? 0) >= 50))
    categories.push("outerwear");
  for (const category of categories) {
    const available = garments.filter(
      (g) => g.available && g.category === category,
    );
    if (!available.length) continue;
    const best = Math.max(...available.map((g) => g.rating ?? 3));
    const favorites = available
      .filter((g) => (g.rating ?? 3) === best)
      .sort((a, b) => a.id.localeCompare(b.id));
    picks.push(favorites[rotation % favorites.length].id);
  }
  return {
    ids: garmentSelection(picks, garments),
    explanation:
      "The AI stylist was unavailable. This outfit uses your available pieces and garment ratings.",
  };
}

export function applyOutfitChanges(
  base: { category: Slot; garment_id: string }[],
  changes: unknown,
  garments: (RatedGarment & { name?: string })[],
  requireComplete = true,
) {
  if (!Array.isArray(changes))
    throw new AppError(
      502,
      "The stylist returned no list of edits. Retry the adjustment or open Choose pieces.",
      "invalid_edit_list",
    );
  const ids = base.map((p) => p.garment_id);
  const byId = new Map(garments.map((g) => [g.id, g]));
  const label = (id: string) => byId.get(id)?.name ?? "that garment";
  for (const change of changes) {
    if (
      !change ||
      !["add", "remove", "move", "replace"].includes(change.action) ||
      typeof change.garment_id !== "string"
    )
      throw new AppError(
        502,
        "The stylist returned an unreadable garment edit. Retry the adjustment or open Choose pieces.",
        "invalid_edit",
      );
    const id = change.garment_id,
      index = ids.indexOf(id);
    if (change.action === "replace") {
      if (
        index < 0 ||
        !byId.get(change.replacement_id)?.available ||
        (id !== change.replacement_id && ids.includes(change.replacement_id))
      )
        throw new AppError(
          409,
          "The stylist could not swap " +
            label(id) +
            " for an available replacement. Name both pieces or use Choose pieces.",
          "invalid_replacement",
        );
      const original = byId.get(id);
      const replacement = byId.get(change.replacement_id)!;
      if (original && wornCategory(original) !== wornCategory(replacement))
        throw new AppError(
          409,
          "Choose a replacement from " +
            slotLabels[wornCategory(original)] +
            " for " +
            label(id) +
            ".",
          "replacement_category",
        );
      ids[index] = change.replacement_id;
      continue;
    }
    if (change.action === "add" && index >= 0) continue;
    if (change.action === "remove" && index < 0 && byId.has(id)) continue;
    if (change.action !== "add" && index < 0)
      throw new AppError(
        409,
        "The stylist tried to edit " +
          label(id) +
          ", which isn’t selected. Name the current piece or use Choose pieces.",
        "piece_not_selected",
      );
    if (change.action !== "remove" && !byId.get(id)?.available)
      throw new AppError(
        409,
        "The stylist chose an unavailable garment. Pick an available item in Choose pieces.",
        "piece_unavailable",
      );
    if (change.action === "move" && change.before_id === id) continue;
    if (index >= 0) ids.splice(index, 1);
    if (change.action === "remove") continue;
    const before =
      change.before_id == null ? ids.length : ids.indexOf(change.before_id);
    if (before < 0)
      throw new AppError(
        409,
        "The stylist could not place " +
          label(id) +
          " in the requested layer order. Specify which piece goes underneath or use Choose pieces.",
        "invalid_layer_order",
      );
    ids.splice(before, 0, id);
  }
  return requireComplete ? garmentSelection(ids, garments) : ids;
}

export function chooseRecommendation(
  options: unknown,
  garments: RatedGarment[],
  previousSuggestions: string[][],
  random = Math.random,
  previousOutfit?: string[],
): OutfitOption {
  const byId = new Map(garments.map((g) => [g.id, g]));
  const choices: { outfit: OutfitOption; pieces: Map<Slot, RatedGarment[]> }[] =
    [];
  const seen = new Set<string>();
  const problems = new Set<string>();
  for (const option of Array.isArray(options) ? options : []) {
    if (!option || typeof option !== "object") continue;
    try {
      const ids = garmentSelection(option.ids, garments);
      const explanation = field(
        option.explanation,
        "the explanation",
        1200,
        true,
      );
      const key = [...ids].sort().join(",");
      if (seen.has(key)) continue;
      seen.add(key);
      const pieces = new Map<Slot, RatedGarment[]>();
      for (const id of ids) {
        const garment = byId.get(id)!;
        const group = pieces.get(garment.category) ?? [];
        group.push(garment);
        pieces.set(garment.category, group);
      }
      choices.push({ outfit: { ids, explanation }, pieces });
    } catch (error) {
      if (!(error instanceof AppError)) throw error;
      problems.add(error.message);
    }
  }
  if (!choices.length)
    throw new AppError(
      502,
      "The stylist returned " +
        (problems.size
          ? "no usable combination. " + [...problems].slice(0, 2).join(" ")
          : "no outfit options. Retry the suggestion or use Choose pieces.") +
        " Your displayed outfit is still saved.",
      problems.size ? "invalid_outfit_options" : "missing_outfit_options",
    );
  if (previousOutfit && choices.length > 1) {
    const previousKey = [...previousOutfit].sort().join(",");
    const repeated = choices.findIndex(
      ({ outfit }) => [...outfit.ids].sort().join(",") === previousKey,
    );
    if (repeated >= 0) choices.splice(repeated, 1);
  }
  if (choices.length === 1) return choices[0].outfit;

  const appearances = new Map<string, number>();
  for (const ids of previousSuggestions) {
    for (const id of ids) appearances.set(id, (appearances.get(id) ?? 0) + 1);
  }
  // Shared pieces have no bearing on the choice. Each differing slot gets one vote,
  // with a missing optional piece and an unrated piece both starting at neutral.
  const differingSlots = slots.filter(
    (slot) =>
      new Set(
        choices.map(({ pieces }) =>
          (pieces.get(slot) ?? [])
            .map((g) => g.id)
            .sort()
            .join(","),
        ),
      ).size > 1,
  );
  const weights = choices.map(({ pieces }) => {
    let preference = 0;
    for (const slot of differingSlots) {
      const group = pieces.get(slot) ?? [];
      if (group.length)
        preference +=
          group.reduce(
            (sum, garment) =>
              sum +
              (garment.rating ?? 3) -
              3 -
              0.25 * (appearances.get(garment.id) ?? 0),
            0,
          ) / group.length;
    }
    return 2 ** (preference / differingSlots.length);
  });
  let threshold = random() * weights.reduce((sum, weight) => sum + weight, 0);
  for (const [index, weight] of weights.entries()) {
    threshold -= weight;
    if (threshold < 0) return choices[index].outfit;
  }
  return choices[choices.length - 1].outfit;
}
