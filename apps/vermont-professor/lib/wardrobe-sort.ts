import type { Garment } from "./wardrobe.ts";

export const wardrobeOrders = {
  "name-asc": "Name, A to Z",
  "name-desc": "Name, Z to A",
  "worn-asc": "Last worn, oldest first",
  "worn-desc": "Last worn, newest first",
  "rating-desc": "Rating, highest first",
  "rating-asc": "Rating, lowest first",
} as const;
export type WardrobeOrder = keyof typeof wardrobeOrders;
export function wardrobeOrder(value: string | null): WardrobeOrder {
  return value && Object.hasOwn(wardrobeOrders, value)
    ? (value as WardrobeOrder)
    : "name-asc";
}
const names = new Intl.Collator(undefined, {
  sensitivity: "base",
  numeric: true,
});
export function sortWardrobe(garments: Garment[], order: WardrobeOrder) {
  return [...garments].sort((a, b) => {
    let difference = 0;
    if (order === "worn-asc" || order === "worn-desc") {
      difference = (a.last_worn || "").localeCompare(b.last_worn || "");
      if (order === "worn-desc") difference = -difference;
    } else if (order === "rating-asc" || order === "rating-desc") {
      if (a.rating == null || b.rating == null)
        difference = Number(a.rating == null) - Number(b.rating == null);
      else
        difference =
          order === "rating-asc" ? a.rating - b.rating : b.rating - a.rating;
    }
    const alphabetical = names.compare(a.name, b.name);
    return (
      difference ||
      (order === "name-desc" ? -alphabetical : alphabetical) ||
      a.id.localeCompare(b.id)
    );
  });
}
