import { suggestedItemId, suggestedRole } from "./item-catalog.ts";
import { slots, missingSlots, type Slot, type Garment } from "./wardrobe.ts";
export type ProposedPiece = {
  id: string;
  name: string;
  category: Slot;
  color: string;
};
const basicNames: Record<Slot, string> = {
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
export const proposalSchema = {
  type: "array",
  items: {
    type: "object",
    properties: {
      ref: { type: "string" },
      name: { type: "string" },
      category: { type: "string", enum: slots },
      color: { type: "string" },
    },
    required: ["ref", "name", "category", "color"],
    additionalProperties: false,
  },
};
const normalize = (s: string) =>
  s.normalize("NFKC").toLowerCase().trim().replace(/\s+/g, " ");
export function requestedItemName(request: string) {
  const match = request.match(
    /(?:^|\b(?:add|include|wear|with|instead of my))\s+(?:an?\s+|the\s+)?([^.!?;\n]{2,85})/i,
  );
  const value = (match?.[1] ?? request)
    .trim()
    .replace(/^(?:please\s+)?(?:add|include|wear)\s+(?:an?\s+|the\s+)?/i, "")
    .split(/\s+(?:and keep|but keep|to (?:this|the|my) outfit)\b/i)[0];
  return value.length < 88 &&
    !/[.!?]/.test(value) &&
    suggestedRole(value) !== "other"
    ? value
    : "";
}
export function resolveOutfitPieces(
  owner: string,
  wardrobe: Garment[],
  raw: unknown,
  request: string,
  current: string[] = [],
) {
  const proposed = new Map<string, ProposedPiece>(),
    byRef = new Map<string, string>(),
    existing = new Map(wardrobe.map((g) => [g.id, g]));
  const catalog = wardrobe.map((g) =>
    g.catalog_state === "wishlist" && current.includes(g.id)
      ? { ...g, available: true }
      : g,
  );
  const retired = new Set(
    wardrobe.filter((g) => g.catalog_state === "deleted").map((g) => g.id),
  );
  function offer(name: string, category: Slot, color = "") {
    const actual = wardrobe.find(
      (g) =>
        normalize(g.name) === normalize(name) &&
        g.catalog_state !== "deleted" &&
        (g.available || g.catalog_state === "wishlist"),
    );
    const id = actual?.id ?? suggestedItemId(owner, name, retired);
    if (actual?.available && actual.catalog_state !== "wishlist")
      return actual.id;
    proposed.set(id, {
      id,
      name: actual?.name ?? name,
      category: actual?.category ?? category,
      color: actual?.color ?? color,
    });
    const i = catalog.findIndex((g) => g.id === id);
    if (i >= 0) catalog[i] = { ...catalog[i], available: true };
    else
      catalog.push({
        id,
        name,
        category,
        color,
        available: true,
        catalog_state: "wishlist",
        code: null,
        brand: null,
        rating: null,
        note: "",
        photo_path: null,
        updated_at: "",
      });
    return id;
  }
  for (const value of Array.isArray(raw) ? raw.slice(0, 32) : []) {
    if (
      !value ||
      typeof value.ref !== "string" ||
      typeof value.name !== "string" ||
      !value.name.trim()
    )
      continue;
    const name = value.name.trim().slice(0, 100);
    if (/^(?:[pg]\d+|[a-f0-9-]{36})$/i.test(name)) continue;
    byRef.set(
      normalize(value.ref),
      offer(
        name,
        slots.includes(value.category) ? value.category : suggestedRole(name),
        typeof value.color === "string" ? value.color.slice(0, 100) : "",
      ),
    );
  }
  function resolve(
    value: unknown,
    allowNew = true,
    role?: Slot,
  ): string | null {
    if (typeof value !== "string" || !value.trim()) return null;
    const token = value
        .trim()
        .replace(/^\[+|\]+$/g, "")
        .trim(),
      key = normalize(token);
    if (byRef.has(key)) return byRef.get(key)!;
    const match = /^g\s*([1-9]\d*)$/i.exec(token);
    const row =
      (match ? wardrobe[Number(match[1]) - 1] : existing.get(token)) ??
      wardrobe.find((g) =>
        [g.code, g.name].some((v) => v && normalize(v) === key),
      );
    if (row) {
      if (row.available || current.includes(row.id)) return row.id;
      if (row.catalog_state === "wishlist" && allowNew)
        return offer(row.name, row.category, row.color);
      return null;
    }
    if (!allowNew) return null;
    const named =
      !/^(?:[pg]\s*\d+|[0-9a-f-]{32,36})$/i.test(token) &&
      !/[[\]{}]/.test(token)
        ? token.slice(0, 100)
        : "";
    const name =
      named || requestedItemName(request) || basicNames[role ?? "other"];
    const id = offer(name, role ?? suggestedRole(name));
    byRef.set(key, id);
    return id;
  }
  function describe(value: string) {
    const ids = new Set<string>();
    const description = value.replace(
      /\[\[\s*([^\]]{1,100}?)\s*\]\]|\b([GP][1-9]\d*)\b/gi,
      (_all, bracket, bare) => {
        const id = resolve(bracket || bare);
        if (!id) return "the selected piece";
        ids.add(id);
        return catalog.find((g) => g.id === id)?.name ?? "the selected piece";
      },
    );
    return { ids: [...ids], description };
  }
  function complete(values: (string | null)[]) {
    const ids = [
      ...new Set(
        values.filter(
          (id): id is string =>
            !!id && catalog.some((g) => g.id === id && g.available),
        ),
      ),
    ];
    for (const slot of missingSlots(
      catalog.filter((g) => ids.includes(g.id)),
    )) {
      const actual = catalog
        .filter(
          (g) =>
            g.category === slot &&
            g.available &&
            g.catalog_state !== "wishlist",
        )
        .sort((a, b) => (b.rating ?? 3) - (a.rating ?? 3))[0];
      const id = actual?.id ?? offer(basicNames[slot], slot);
      if (!ids.includes(id)) ids.push(id);
    }
    return ids;
  }
  return {
    catalog,
    resolve,
    describe,
    complete,
    selected: (ids: string[]) =>
      ids.flatMap((id) => (proposed.has(id) ? [proposed.get(id)!] : [])),
  };
}
