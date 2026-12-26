import { AppError, field, garmentSelection, type Garment } from "./wardrobe.ts";
import {
  exclusiveRole,
  resolveOutfitOverlaps,
  wornCategory,
} from "./outfit-overlaps.ts";
import type { ProposedPiece } from "./proposed-pieces.ts";

export type OutfitAlternate = {
  ids: string[];
  explanation: string;
  proposals: ProposedPiece[];
};
type Piece = Pick<Garment, "name" | "category"> &
  Partial<Pick<Garment, "source_details">>;

export function replacementChoices(
  piece: Piece,
  garments: Garment[],
  worn: string[],
) {
  const category = wornCategory(piece);
  const role = exclusiveRole(piece);
  const subcategory =
    piece.source_details?.wearer?.subcategory ??
    piece.source_details?.subcategory;
  const matches = (g: Garment) =>
    Number(Boolean(role && exclusiveRole(g) === role)) * 2 +
    Number(
      Boolean(
        subcategory &&
        subcategory ===
          (g.source_details?.wearer?.subcategory ??
            g.source_details?.subcategory),
      ),
    );
  return garments
    .filter(
      (g) =>
        g.available &&
        (!g.catalog_state || g.catalog_state === "wardrobe") &&
        !worn.includes(g.id) &&
        wornCategory(g) === category,
    )
    .sort(
      (a, b) =>
        matches(b) - matches(a) ||
        (b.rating ?? 3) - (a.rating ?? 3) ||
        (a.last_worn ?? "").localeCompare(b.last_worn ?? "") ||
        a.name.localeCompare(b.name),
    );
}

export function distinctAlternates(
  suggestions: { ids: unknown; explanation: unknown }[],
  catalog: Garment[],
  current: string[],
) {
  const key = (ids: string[]) => [...ids].sort().join(",");
  const seen = new Set([key(current)]);
  const byId = new Map(catalog.map((g) => [g.id, g]));
  const choices: Omit<OutfitAlternate, "proposals">[] = [];
  function include(ids: unknown, reason: unknown) {
    try {
      const valid = garmentSelection(ids, catalog);
      const identity = key(valid);
      if (
        seen.has(identity) ||
        resolveOutfitOverlaps(valid.map((id) => byId.get(id)!)).overlaps.length
      )
        return;
      const explanation = field(reason, "the outfit explanation", 1200, true);
      seen.add(identity);
      choices.push({ ids: valid, explanation });
    } catch (e) {
      if (!(e instanceof AppError)) throw e;
    }
  }
  for (const option of suggestions) {
    if (option) include(option.ids, option.explanation);
    if (choices.length === 3) return choices;
  }
  // Fill a short set with distinct, wearable swaps from the wearer's own closet.
  const mainSlots = [
    "top",
    "one_piece",
    "bottom",
    "shoes",
    "layer",
    "outerwear",
  ];
  const swaps = current
    .flatMap((id) => {
      const piece = byId.get(id);
      return piece
        ? [{ piece, replacements: replacementChoices(piece, catalog, current) }]
        : [];
    })
    .sort(
      (a, b) =>
        Number(mainSlots.includes(wornCategory(b.piece))) -
        Number(mainSlots.includes(wornCategory(a.piece))),
    );
  const most = Math.max(0, ...swaps.map((swap) => swap.replacements.length));
  for (let rank = 0; rank < most; rank++) {
    for (const { piece, replacements } of swaps) {
      const replacement = replacements[rank];
      if (!replacement) continue;
      include(
        current.map((old) => (old === piece.id ? replacement.id : old)),
        "Wear " + replacement.name + " in place of " + piece.name + ".",
      );
      if (choices.length === 3) return choices;
    }
  }
  return choices;
}
