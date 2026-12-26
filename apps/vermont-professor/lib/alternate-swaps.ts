import {
  garmentAlternates,
  replacementChoices,
  type ItemAlternate,
} from "./outfit-alternates.ts";
import { resolveOutfitPieces } from "./proposed-pieces.ts";
import { wornCategory } from "./outfit-overlaps.ts";
import {
  AppError,
  garmentSelection,
  slotLabels,
  type Garment,
  type Slot,
} from "./wardrobe.ts";

export function applyAlternateItems(
  owner: string,
  outfit: { garment_id: string; category: Slot }[],
  catalog: Garment[],
  swaps: unknown,
) {
  if (!Array.isArray(swaps) || !swaps.length || swaps.length > outfit.length)
    throw new AppError(
      400,
      "Choose at least one garment to replace.",
      "invalid_alternate_selection",
    );
  const current = outfit.map((p) => p.garment_id);
  const changes = new Map<string, ItemAlternate>();
  const byId = new Map(catalog.map((g) => [g.id, g]));
  for (const swap of swaps) {
    const original = outfit.find((p) => p.garment_id === swap?.from);
    if (!original || changes.has(swap.from) || typeof swap.to !== "string")
      throw new AppError(
        409,
        "A selected piece has changed. Reopen Alternates to see the current items.",
        "stale_swap_selection",
      );
    const piece = byId.get(swap.from) ?? {
      category: original.category,
      name: slotLabels[original.category],
    };
    const available = replacementChoices(piece, catalog, current);
    const owned = available.find((g) => g.id === swap.to);
    const option = owned
      ? {
          value: owned.id,
          name: owned.name,
          color: owned.color,
          category: wornCategory(owned),
          garment: owned,
        }
      : garmentAlternates(piece, available).find((c) => c.value === swap.to);
    if (!option)
      throw new AppError(
        409,
        "That replacement is no longer available for " +
          piece.name +
          ". Reopen Alternates and choose another item in " +
          slotLabels[wornCategory(piece)] +
          ".",
        "alternate_unavailable",
      );
    changes.set(swap.from, option);
  }
  const raw = [...changes.values()]
    .filter((c) => !c.garment)
    .map((c) => ({
      ref: c.value,
      name: c.name,
      color: c.color,
      category: c.category,
    }));
  const resolved = resolveOutfitPieces(owner, catalog, raw, "", current);
  const resolvedById = new Map(resolved.catalog.map((g) => [g.id, g]));
  const ids = current.map((id) => {
    const option = changes.get(id);
    if (!option) return id;
    const target = resolved.resolve(option.value, false);
    const garment = target && resolvedById.get(target);
    if (
      !garment ||
      current.includes(garment.id) ||
      wornCategory(garment) !== option.category
    )
      throw new AppError(
        409,
        "Choose a different item in the same category.",
        "replacement_category",
      );
    return garment.id;
  });
  if (new Set(ids).size !== ids.length)
    throw new AppError(
      400,
      "Choose a different item for each piece you’re replacing.",
      "duplicate_replacement",
    );
  return {
    ids: garmentSelection(ids, resolved.catalog),
    proposals: resolved.selected(ids),
    learnedStyle: null,
    explanation:
      "Replaced " +
      new Intl.ListFormat("en").format(
        [...changes].map(
          ([id, g]) =>
            (byId.get(id)?.name || slotLabels[g.category]) + " with " + g.name,
        ),
      ) +
      ".",
  };
}
