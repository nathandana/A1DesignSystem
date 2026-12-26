import type { Slot } from "./wardrobe.ts";

type Piece = { id: string; name?: string; category: Slot };
export function wornCategory(piece: Pick<Piece, "category" | "name">): Slot {
  if (
    (piece.category === "accessory" ||
      piece.category === "shoes" ||
      piece.category === "other") &&
    /\bsocks?\b/i.test(piece.name ?? "") &&
    !/\bsock[- ](?:boots?|sneakers?)\b/i.test(piece.name ?? "")
  )
    return "socks";
  return piece.category;
}
export function exclusiveRole(piece: Pick<Piece, "category" | "name">) {
  const category = wornCategory(piece);
  const name = piece.name ?? "";
  if (category === "shoes") return "footwear";
  if (
    (category === "accessory" || category === "other") &&
    /\bbelts?\b/i.test(name) &&
    !/\b(?:belt bags?|tool belts?|running belts?)\b/i.test(name)
  )
    return "belts";
  if (
    category === "bottom" &&
    !/\b(base[- ]layers?|leggings|tights|thermal|rain|overpants|shell)\b/i.test(
      name,
    )
  )
    return "bottoms";
  if (
    category === "hat" &&
    /\b(caps?|hats?|berets?|beanies?|fedoras?)\b/i.test(name)
  )
    return "hats";
  return null;
}

// Preserve the wearer's order even when the stylist omits or rearranges their selections.
export function keepSelectedPieces<T extends Piece>(
  selected: T[],
  suggested: T[],
  request: string,
) {
  const pinned = new Set(selected.map((g) => g.id));
  const occupied = new Set(selected.map(exclusiveRole).filter(Boolean));
  const offers = suggested.filter(
    (g) => !pinned.has(g.id) && !occupied.has(exclusiveRole(g)),
  );
  const allowed = new Set(
    resolveOutfitOverlaps(offers, request).pieces.map((g) => g.id),
  );
  const order = [...new Set(suggested.map((g) => g.id))];
  let next = 0;
  const byId = new Map(suggested.map((g) => [g.id, g]));
  const result = order.flatMap((id) =>
    pinned.has(id)
      ? [selected[next++]]
      : allowed.has(id)
        ? [byId.get(id)!]
        : [],
  );
  return [...result, ...selected.slice(next)];
}
export const outfitRoleGuidance =
  "Choose one pair of shoes, one waist belt and one set of main bottoms for a single look. Put alternative choices in separate outfits. Boot socks are socks, even when catalogued as accessories. Keep distinct functional layers, such as a shirt, sweater, blazer and coat, and compatible accessories.";

export function resolveOutfitOverlaps<T extends Piece>(
  pieces: T[],
  request = "",
  preferredIds: string[] = [],
) {
  const result: T[] = [];
  const positions = new Map<string, number>();
  const overlaps = new Set<string>();
  const preferred = new Set(preferredIds);
  const wanted = new Set(
    request
      .toLowerCase()
      .split(/\b(?:instead of|rather than|without)\b/)[0]
      .replace(/\b(?:avoid|no|not)\s+[^,.;]+/g, "")
      .match(/[a-z0-9]+/g) ?? [],
  );
  function preference(g: T) {
    const words = new Set(g.name?.toLowerCase().match(/[a-z0-9]+/g) ?? []);
    return [...words].filter((w) => wanted.has(w)).length;
  }
  for (const piece of pieces) {
    const role = exclusiveRole(piece);
    const index = role ? positions.get(role) : undefined;
    if (!role || index === undefined) {
      if (role) positions.set(role, result.length);
      result.push(piece);
      continue;
    }
    overlaps.add(role);
    const prior = result[index];
    if (
      preferred.has(piece.id) !== preferred.has(prior.id)
        ? preferred.has(piece.id)
        : preference(piece) > preference(prior)
    )
      result[index] = piece;
  }
  const kept = [...overlaps]
    .map((role) => result[positions.get(role)!].name)
    .filter((name): name is string => !!name);
  return {
    pieces: result,
    overlaps: [...overlaps],
    explanation: kept.length
      ? "Wear " + new Intl.ListFormat("en").format(kept) + "."
      : "",
  };
}
