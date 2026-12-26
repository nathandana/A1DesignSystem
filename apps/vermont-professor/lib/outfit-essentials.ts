import { missingSlots, type Garment, type Slot } from "./wardrobe.ts";
import { wornCategory } from "./outfit-overlaps.ts";

export const basicPieceNames: Record<Slot, string> = {
  top: "Everyday shirt",
  bottom: "Everyday trousers",
  shoes: "Everyday shoes",
  outerwear: "Weather-appropriate jacket",
  hat: "Hat",
  socks: "Everyday socks",
  underwear: "Base underwear",
  layer: "Removable layer",
  accessory: "Coordinating accessory",
  one_piece: "One-piece outfit",
  other: "Additional outfit item",
};

export function outfitEssentials(
  selected: (Pick<Garment, "category" | "available"> & { name?: string })[],
  wardrobe: Garment[],
  occasion = "",
) {
  const missing = missingSlots(
    selected.map((p) => ({ ...p, category: wornCategory(p) })),
  );
  if (!missing.length) return [];
  const activeOuting =
    /\b(active|hik\w*|skat\w*|trail|camping|zip[- ]?lin\w*)\b/i.test(occasion);
  const outdoors =
    activeOuting ||
    (/\boutdoors?\b/i.test(occasion) &&
      !/\b(wedding|formal|gala|black tie)\b/i.test(occasion));
  const score = (g: Garment) => {
    const labels = [
      g.name,
      ...(g.source_details?.wearer?.tags ?? g.source_details?.tags ?? []),
    ].join(" ");
    const practical =
      outdoors &&
      /\b(outdoors?|sport|hiking|trail|jeans|denim|cargo|walking|sneakers?|boots?)\b/i.test(
        labels,
      );
    return (g.rating ?? 3) + (practical ? 5 : 0);
  };
  const choices = wardrobe
    .filter(
      (g) =>
        g.available &&
        (g.catalog_state ?? "wardrobe") === "wardrobe" &&
        !(
          activeOuting &&
          /\b(tuxedo|stilettos?|ball ?gown|evening gown)\b/i.test(g.name)
        ),
    )
    .sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id));
  const best = (slot: Slot) => choices.find((g) => wornCategory(g) === slot);
  const base =
    missing.includes("top") &&
    missing.includes("bottom") &&
    best("one_piece") &&
    !(best("top") && best("bottom"))
      ? [
          "one_piece" as const,
          ...missing.filter((s) => s !== "top" && s !== "bottom"),
        ]
      : missing;
  return base.map((slot) => ({ slot, owned: best(slot) }));
}
