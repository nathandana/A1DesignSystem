import { slotLabels, type Garment, type Slot } from "./wardrobe.ts";
import { garmentDetails } from "./garment-details.ts";
import { exclusiveRole, wornCategory } from "./outfit-overlaps.ts";

type Piece = Pick<Garment, "name" | "category"> &
  Partial<Pick<Garment, "color" | "source_details">>;
export type ItemAlternate = {
  value: string;
  name: string;
  category: Slot;
  color: string;
  garment?: Garment;
};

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

export function garmentAlternates(
  piece: Piece,
  ranked: Garment[],
): ItemAlternate[] {
  const category = wornCategory(piece);
  const choices: ItemAlternate[] = ranked.slice(0, 3).map((garment) => ({
    value: garment.id,
    name: garment.name,
    color: garment.color,
    category,
    garment,
  }));
  if (choices.length >= 2) return choices;

  const role = exclusiveRole(piece);
  const kind = (
    role === "belts"
      ? "belt"
      : garmentDetails(piece).subcategory ||
        piece.source_details?.collection?.name ||
        slotLabels[category]
  ).toLowerCase();
  const palette =
    category === "shoes" || role === "belts"
      ? ["Black", "Brown", "Tan", "Burgundy"]
      : ["Navy", "Charcoal", "Olive", "Cream", "Slate"];
  for (const color of palette) {
    const name = color + " " + kind;
    if (
      color.toLowerCase() === piece.color?.toLowerCase() ||
      name.toLowerCase() === piece.name.toLowerCase() ||
      choices.some((c) => c.name.toLowerCase() === name.toLowerCase())
    )
      continue;
    choices.push({ value: "proposed:" + name, name, category, color });
    if (choices.length === 2) break;
  }
  return choices;
}
