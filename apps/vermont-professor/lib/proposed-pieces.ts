import { suggestedItemId, suggestedRole } from "./item-catalog.ts";
import { slots, type Slot, type Garment } from "./wardrobe.ts";
import { basicPieceNames, outfitEssentials } from "./outfit-essentials.ts";
import { exclusiveRole, wornCategory } from "./outfit-overlaps.ts";
export type RemovedPiece = Pick<Garment, "id" | "name" | "category"> & {
  replace: boolean;
};
export type ProposedPiece = {
  id: string;
  name: string;
  category: Slot;
  color: string;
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
    wardrobe
      .filter(
        (g) =>
          g.catalog_state === "deleted" ||
          (!g.available && g.catalog_state !== "wishlist"),
      )
      .map((g) => g.id),
  );
  function offer(
    name: string,
    category: Slot,
    color = "",
    excluded?: ReadonlySet<string>,
  ) {
    const actual = wardrobe.find(
      (g) =>
        normalize(g.name) === normalize(name) &&
        !excluded?.has(g.id) &&
        g.catalog_state !== "deleted" &&
        (g.available || g.catalog_state === "wishlist"),
    );
    const id =
      actual?.id ??
      suggestedItemId(
        owner,
        name,
        excluded?.size ? new Set([...retired, ...excluded]) : retired,
      );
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
    const match = /^g\s*([1-9]\d*)$/i.exec(token);
    const garment = match
      ? wardrobe[Number(match[1]) - 1]
      : existing.get(token);
    if (!garment && byRef.has(key)) return byRef.get(key)!;
    const row =
      garment ??
      wardrobe.find((g) =>
        [g.code, g.name].some((v) => v && normalize(v) === key),
      );
    if (row) {
      if (row.catalog_state === "deleted") return null;
      if (
        row.available ||
        (row.catalog_state === "wishlist" && current.includes(row.id))
      )
        return row.id;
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
      named || requestedItemName(request) || basicPieceNames[role ?? "other"];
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
  function complete(
    values: (string | null)[],
    occasion = request,
    excluded?: ReadonlySet<string>,
  ) {
    const ids = [
      ...new Set(
        values.filter(
          (id): id is string =>
            !!id && catalog.some((g) => g.id === id && g.available),
        ),
      ),
    ];
    for (const { slot, owned } of outfitEssentials(
      catalog.filter((g) => ids.includes(g.id)),
      excluded?.size ? catalog.filter((g) => !excluded.has(g.id)) : catalog,
      occasion,
    )) {
      const name = basicPieceNames[slot];
      const alternate =
        excluded?.size &&
        catalog.some(
          (g) => excluded.has(g.id) && normalize(g.name) === normalize(name),
        );
      const id =
        owned?.id ??
        offer(
          alternate ? "Alternative " + name.toLowerCase() : name,
          slot,
          "",
          excluded,
        );
      if (!ids.includes(id)) ids.push(id);
    }
    return ids;
  }
  function completeSelection(
    values: (string | null)[],
    occasion: string,
    removed?: RemovedPiece,
  ) {
    if (!removed) return complete([...values, ...current], occasion);
    const excluded = new Set(
      catalog
        .filter(
          (g) =>
            !current.includes(g.id) &&
            (g.id === removed.id ||
              normalize(g.name) === normalize(removed.name)),
        )
        .map((g) => g.id),
    );
    const ids = [...new Set([...values, ...current])].filter(
      (id): id is string => !!id && !excluded.has(id),
    );
    const role = (g: Pick<Garment, "name" | "category">) =>
      exclusiveRole(g) ?? wornCategory(g);
    const isAlternative = (g: Garment) =>
      !excluded.has(g.id) &&
      !current.includes(g.id) &&
      g.available &&
      wornCategory(g) === wornCategory(removed) &&
      role(g) === role(removed);
    if (removed.replace) {
      const offered = ids
        .map((id) => catalog.find((g) => g.id === id))
        .find((g) => !!g && isAlternative(g));
      ids.splice(0, ids.length, ...current, ...(offered ? [offered.id] : []));
    }
    if (
      removed.replace &&
      !catalog.some((g) => ids.includes(g.id) && isAlternative(g))
    ) {
      const other = catalog
        .filter((g) => isAlternative(g) && g.catalog_state !== "wishlist")
        .sort((a, b) => (b.rating ?? 3) - (a.rating ?? 3))[0];
      const name =
        exclusiveRole(removed) === "belts"
          ? "Coordinating belt"
          : basicPieceNames[wornCategory(removed)];
      ids.push(
        other?.id ??
          offer(
            normalize(name) === normalize(removed.name)
              ? "Alternative " + name.toLowerCase()
              : name,
            wornCategory(removed),
            "",
            new Set([
              ...excluded,
              ...catalog
                .filter((g) => wornCategory(g) !== wornCategory(removed))
                .map((g) => g.id),
            ]),
          ),
      );
    }
    return complete(ids, occasion, excluded);
  }
  function swapSelected(replacements: Map<string, unknown>, occasion: string) {
    // Reserve every existing position, including the pieces being replaced.
    const used = new Set(current);
    const names = new Set(
      catalog.filter((g) => used.has(g.id)).map((g) => normalize(g.name)),
    );
    const role = (g: Garment) => exclusiveRole(g) ?? wornCategory(g);
    const changes: string[] = [];
    const ids = current.map((id) => {
      if (!replacements.has(id)) return id;
      const old = catalog.find((g) => g.id === id)!;
      const ref = resolve(replacements.get(id), false);
      const eligible = catalog.filter(
        (g) =>
          g.available &&
          !used.has(g.id) &&
          !names.has(normalize(g.name)) &&
          wornCategory(g) === wornCategory(old) &&
          role(g) === role(old),
      );
      const replacement =
        eligible.find((g) => g.id === ref) ??
        eligible
          .filter((g) => g.catalog_state !== "wishlist")
          .sort((a, b) => (b.rating ?? 3) - (a.rating ?? 3))[0];
      let next = replacement?.id;
      if (!next) {
        const basic =
          exclusiveRole(old) === "belts"
            ? "Coordinating belt"
            : basicPieceNames[wornCategory(old)];
        const name = names.has(normalize(basic))
          ? "Alternative to " + old.name
          : basic;
        const excluded = new Set([
          ...used,
          ...catalog
            .filter((g) => wornCategory(g) !== wornCategory(old))
            .map((g) => g.id),
        ]);
        next = offer(name.slice(0, 100), wornCategory(old), "", excluded);
      }
      const nextName = catalog.find((g) => g.id === next)!.name;
      used.add(next);
      names.add(normalize(nextName));
      changes.push(old.name + " for " + nextName);
      return next;
    });
    const dropped = new Set(
      catalog
        .filter((g) => used.has(g.id) && !ids.includes(g.id))
        .map((g) => g.id),
    );
    return {
      ids: complete(ids, occasion, dropped),
      explanation: "Swapped " + new Intl.ListFormat("en").format(changes) + ".",
    };
  }
  return {
    catalog,
    resolve,
    describe,
    complete,
    completeSelection,
    swapSelected,
    selected: (ids: string[]) =>
      ids.flatMap((id) => (proposed.has(id) ? [proposed.get(id)!] : [])),
  };
}
