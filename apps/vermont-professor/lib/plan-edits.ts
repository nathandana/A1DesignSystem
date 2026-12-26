import { suggestedRole } from "./garment-role.ts";
import { garmentAlternates, replacementChoices } from "./outfit-alternates.ts";
import { wornCategory } from "./outfit-overlaps.ts";
import { AppError, type Garment } from "./wardrobe.ts";
import type { Plan } from "./studio.ts";

export type PlanChange = {
  ids?: string[];
  swaps?: Record<string, string>;
  swapIds?: string[];
  prompt?: string;
  fresh?: boolean;
};

// Suggestions belong to the plan until the wearer opts in to saving them.
export function proposedGarments(plan: Plan): Garment[] {
  return plan.additions.map((name) =>
    suggestion(name, plan.additionCategories?.[name] ?? suggestedRole(name)),
  );
}
function suggestion(name: string, category: Garment["category"]): Garment {
  return {
    id: "addition:" + name,
    name,
    category,
    catalog_state: "wishlist",
    available: true,
    color: "",
    note: "",
    brand: null,
    code: null,
    rating: null,
    updated_at: "",
    photo_path: null,
  };
}

export function editPieces(
  plan: Plan,
  wardrobe: Garment[],
  change: PlanChange,
  advice?: Plan,
): Plan {
  const proposals = proposedGarments(plan);
  const catalog = new Map([...wardrobe, ...proposals].map((g) => [g.id, g]));
  const current = [...plan.ids, ...proposals.map((g) => g.id)];
  const swaps = change.swaps ?? {};
  const targets = new Set(change.swapIds ?? []);
  const ids = change.ids ?? current;
  if (
    !Array.isArray(ids) ||
    [...targets, ...Object.keys(swaps)].some((id) => !current.includes(id))
  )
    throw new AppError(400, "Choose pieces in this plan to replace.");
  const selected = ids.map((id) => {
    const item = catalog.get(id);
    if (!item || !item.available)
      throw new AppError(
        409,
        "A selected piece is unavailable. Choose another piece.",
      );
    return item;
  });
  const suggested = advice
    ? [
        ...advice.ids.flatMap((id) =>
          catalog.has(id) ? [catalog.get(id)!] : [],
        ),
        ...proposedGarments(advice),
      ]
    : [];
  const taken = new Set(current);
  const pieces = selected.map((item) => {
    const swap = swaps[item.id];
    if (!swap && !targets.has(item.id)) return item;
    const category = wornCategory(item);
    const choices = garmentAlternates(
      item,
      replacementChoices(item, wardrobe, [...taken]),
    );
    const match = swap
      ? choices.find((c) => c.value === swap)
      : suggested.find((g) => wornCategory(g) === category && !taken.has(g.id));
    if (!match)
      throw new AppError(
        409,
        "Choose another available replacement in the same category.",
      );
    const replacement =
      "value" in match
        ? (match.garment ?? suggestion(match.name, category))
        : match;
    taken.add(replacement.id);
    return replacement;
  });
  if (advice && !targets.size && !change.ids)
    return {
      ...advice,
      day: plan.day,
      occasion: plan.occasion,
      wishlistInterest: plan.wishlistInterest,
    };
  if (advice && !targets.size) {
    for (const g of suggested)
      if (!pieces.some((p) => p.id === g.id)) pieces.push(g);
  }
  const extra = pieces.filter((g) => g.catalog_state === "wishlist");
  return {
    ...plan,
    ids: pieces.filter((g) => g.catalog_state !== "wishlist").map((g) => g.id),
    additions: extra.map((g) => g.name),
    additionCategories: Object.fromEntries(
      extra.map((g) => [g.name, g.category]),
    ),
    reason: advice?.reason || "Updated the pieces for " + plan.occasion + ".",
  };
}
