import { AppError, type Garment, type Slot } from "./wardrobe.ts";

export const commonMaterials = [
  "Cotton",
  "Wool",
  "Linen",
  "Silk",
  "Cashmere",
  "Merino wool",
  "Leather",
  "Suede",
  "Polyester",
  "Nylon",
  "Viscose",
  "Lyocell",
  "Acrylic",
  "Elastane",
  "Hemp",
];
export const commonTags = [
  "Needs tailoring",
  "Under evaluation",
  "Upgrade candidate",
  "Casual",
  "Smart casual",
  "Formal",
  "Workwear",
  "Sport",
  "Outdoor",
  "School",
  "Occasion",
];
export const subcategories: Record<Slot, string[]> = {
  top: ["Sweater", "Tee", "Shirt", "Blouse", "Polo", "Henley", "Tank"],
  bottom: ["Trousers", "Jeans", "Skirt", "Shorts", "Leggings"],
  layer: ["Blazer", "Cardigan", "Coat", "Jacket", "Vest", "Hoodie"],
  outerwear: ["Coat", "Jacket", "Parka", "Raincoat", "Puffer", "Windbreaker"],
  shoes: ["Sneakers", "Boots", "Loafers", "Sandals", "Flats", "Dress shoes"],
  hat: ["Cap", "Beanie", "Sun hat"],
  accessory: ["Belt", "Tie", "Scarf", "Bag", "Jewelry"],
  underwear: ["Briefs", "Boxers", "Bra", "Undershirt"],
  socks: ["Dress socks", "Boot socks", "Ankle socks", "Tights"],
  one_piece: ["Dress", "Jumpsuit", "Overalls", "Romper"],
  other: [],
};
export type GarmentDetails = {
  materials: string[];
  tags: string[];
  subcategory: string;
};
export function uniqueTerms(values: unknown): string[] {
  if (!Array.isArray(values) || values.length > 24)
    throw new AppError(400, "Choose up to 24 values per field.");
  const seen = new Map<string, string>();
  for (const value of values) {
    if (typeof value !== "string" || value.trim().length > 100)
      throw new AppError(
        400,
        "Each material or tag must be at most 100 characters.",
      );
    const clean = value.trim();
    if (clean && !seen.has(clean.toLowerCase()))
      seen.set(clean.toLowerCase(), clean);
  }
  return [...seen.values()];
}
export function materialTerms(raw = "") {
  const parts = raw
    .split(/[,;/+&]|\s+and\s+|\s+(?=\d+(?:\.\d+)?\s*%)/i)
    .map((s) => s.replace(/\d+(?:\.\d+)?\s*%/g, "").trim())
    .filter(Boolean);
  return uniqueTerms(
    parts
      .slice(0, 24)
      .map(
        (part) =>
          commonMaterials.find((m) => m.toLowerCase() === part.toLowerCase()) ??
          part.slice(0, 100),
      ),
  );
}
export function garmentDetails(
  g: Pick<Garment, "source_details" | "category" | "name">,
): GarmentDetails {
  const d = g.source_details;
  const choices = subcategories[g.category] || [];
  const inferred = choices.find((v) =>
    new RegExp("\\b" + v + "s?\\b", "i").test(g.name),
  );
  return {
    materials: d?.wearer?.materials ?? materialTerms(d?.material),
    tags: d?.wearer?.tags ?? d?.tags ?? [],
    subcategory: d?.wearer?.subcategory ?? d?.subcategory ?? inferred ?? "",
  };
}
export function detailOverrides(
  g: Pick<Garment, "source_details" | "category" | "name">,
  input: GarmentDetails,
) {
  const source = garmentDetails({
    ...g,
    source_details: { ...g.source_details, wearer: undefined },
  });
  return Object.fromEntries(
    (["materials", "tags", "subcategory"] as const)
      .filter((k) => JSON.stringify(input[k]) !== JSON.stringify(source[k]))
      .map((k) => [k, input[k]]),
  );
}
