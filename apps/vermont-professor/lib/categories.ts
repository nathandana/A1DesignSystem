import type { Slot } from "./wardrobe.ts";

export function isOutdoorGarment(name: string) {
  return (
    !/\b(?:sweater jacket|cardigan|blazer|sport coat|suit jacket|hoodie)\b/i.test(
      name,
    ) &&
    /\b(?:jacket|overcoat|coat|parka|anorak|windbreaker|raincoat|shacket|puffer|poncho)\b/i.test(
      name,
    )
  );
}
// Older clients and saved outfit snapshots share the database's layer slot.
// Keep its storage key while making the user's category durable in the record.
export function catalogCategory(g: {
  category: Slot;
  name: string;
  source_details?: {
    category_override?: Slot | null;
    catalog_category?: Slot;
  } | null;
}): Slot {
  if (g.category !== "layer") return g.category;
  return (
    g.source_details?.category_override ??
    g.source_details?.catalog_category ??
    (isOutdoorGarment(g.name) ? "outerwear" : "layer")
  );
}
export function storageCategory(slot: Slot) {
  return slot === "outerwear" ? "layer" : slot;
}
