import { proposalSchema } from "./proposed-pieces.ts";
import { AppError, slotLabels, type Garment, type Outfit } from "./wardrobe.ts";
import { resolveOutfitOverlaps } from "./outfit-overlaps.ts";

export type AdjustmentBase = Pick<
  Outfit,
  "id" | "occasion" | "explanation" | "vp_outfit_pieces"
>;

// Reconcile the working copy only. Saved versions and wear logs keep their original pieces.
export function prepareOutfitEdit(base: AdjustmentBase, garments: Garment[]) {
  const inherited = new Set(base.vp_outfit_pieces.map((p) => p.garment_id));
  const catalog = garments.map((g) =>
    g.catalog_state === "wishlist"
      ? { ...g, available: inherited.has(g.id) }
      : g,
  );
  const available = new Map(
    catalog
      .filter((g) => g.available && g.catalog_state !== "deleted")
      .map((g) => [g.id, g]),
  );
  const omitted = new Set<string>();
  const pieces = base.vp_outfit_pieces.flatMap((p) => {
    const garment = available.get(p.garment_id);
    if (garment) return [{ ...p, category: garment.category }];
    omitted.add(p.garment_id);
    return [];
  });
  return {
    outfit: {
      ...base,
      vp_outfit_pieces: pieces,
      explanation: omitted.size ? "" : base.explanation,
    },
    catalog,
    omitted,
  };
}

// Distinguish pieces that share a broad category, such as a shirt under a sweater.
const clothingKinds = [
  [
    "sweater",
    "sweaters",
    "jumper",
    "pullovers",
    "pullover",
    "cardigan",
    "cardigans",
  ],
  ["shirt", "shirts", "oxford", "buttondown"],
  ["tee", "tees", "tshirt"],
  ["hoodie", "sweatshirt"],
  ["jacket", "coat", "overcoat", "blazer", "parka"],
  ["vest", "waistcoat"],
  ["pants", "trousers", "jeans", "chinos", "corduroys", "slacks"],
  ["shorts"],
  ["skirt"],
  ["dress", "jumpsuit"],
  ["shoes", "footwear", "boots", "sneakers", "loafers", "oxfords"],
  ["hat", "cap", "beanie"],
  ["belt"],
  ["watch"],
  ["tie", "necktie"],
  ["scarf"],
  ["socks"],
  ["underwear", "boxers", "briefs"],
];
function words(text: string): string[] {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/\p{Diacritic}/gu, "")
      .replace(/t[- ]shirt/g, "tshirt")
      .replace(/button[- ]down/g, "buttondown")
      .match(/[a-z0-9]+/g) ?? []
  );
}
function itemWords(g: Garment) {
  return words(
    [
      g.name,
      g.color,
      g.brand,
      g.code,
      slotLabels[g.category],
      g.source_details?.group,
    ]
      .filter(Boolean)
      .join(" "),
  );
}
function kindFor(g: Garment, kind: string[]) {
  return itemWords(g).some((w) => kind.includes(w));
}

// A short garment name is one instruction. Lock the rest of the outfit on the
// server even if the stylist proposes coordinating shoes, trousers or accessories.
export function namedOutfitEdit(
  request: string,
  base: AdjustmentBase,
  wardrobe: Garment[],
) {
  const phrase = request
    .trim()
    .replace(
      /^(?:please\s+)?(?:(?:wear|use|choose|switch to|change to|swap (?:it|that) for)\s+)?(?:the\s+|my\s+|a\s+|an\s+)?/i,
      "",
    );
  const terms = words(phrase);
  if (!terms.length || terms.length > 14) return null;
  const current = base.vp_outfit_pieces.map((p) => p.garment_id);
  const matches = wardrobe.filter(
    (g) =>
      (g.available || current.includes(g.id)) &&
      terms.every((w) => itemWords(g).includes(w)),
  );
  if (!matches.length) return null;
  // A color or a brand alone can refer to several kinds of clothing.
  const kind = clothingKinds.find((k) => terms.some((w) => k.includes(w)));
  const exact = matches.filter((g) =>
    [g.name, g.code].some((v) => v && words(v).join(" ") === terms.join(" ")),
  );
  if (!kind && !exact.length) return null;
  const candidates = exact.length ? exact : matches;
  const selected = candidates.filter((g) => current.includes(g.id));
  if (selected.length)
    return {
      ids: current,
      explanation:
        "The selected pieces already include " + selected[0].name + ".",
    };
  if (candidates.length !== 1)
    throw new AppError(
      409,
      "Several garments match that description: " +
        candidates
          .slice(0, 4)
          .map((g) => g.name)
          .join(", ") +
        ". Use a garment name or item code to choose one. Your outfit is still saved.",
      "ambiguous_garment",
    );
  const target = candidates[0];
  const worn = base.vp_outfit_pieces.flatMap((p) =>
    wardrobe.filter((g) => g.id === p.garment_id),
  );
  const targetKind = kind ?? clothingKinds.find((k) => kindFor(target, k));
  const sameKind = targetKind
    ? worn.filter((g) => kindFor(g, targetKind))
    : worn.filter((g) => g.category === target.category);
  if (
    sameKind.length > 1 &&
    resolveOutfitOverlaps([...sameKind, target], "", [target.id]).pieces
      .length === 1
  ) {
    const prior = new Set(sameKind.map((g) => g.id));
    return {
      ids: current.flatMap((id) =>
        id === sameKind[0].id ? [target.id] : prior.has(id) ? [] : [id],
      ),
      explanation: "Selected " + target.name + " for this outfit.",
    };
  }
  if (sameKind.length > 1)
    throw new AppError(
      409,
      "Which piece should " +
        target.name +
        " replace? Name one of " +
        sameKind.map((g) => g.name).join(", ") +
        ". Your outfit is still saved.",
      "ambiguous_replacement",
    );
  if (sameKind.length)
    return {
      ids: current.map((id) => (id === sameKind[0].id ? target.id : id)),
      explanation: "Swapped " + sameKind[0].name + " for " + target.name + ".",
    };
  // A distinct layer or accessory can be added without removing a different kind of piece.
  const outer =
    targetKind === clothingKinds[0]
      ? worn.find(
          (g) =>
            (g.category === "layer" || g.category === "outerwear") &&
            !kindFor(g, targetKind),
        )
      : null;
  const insertion = outer ? current.indexOf(outer.id) : current.length;
  return {
    ids: [
      ...current.slice(0, insertion),
      target.id,
      ...current.slice(insertion),
    ],
    explanation: "Added " + target.name + " to the outfit.",
  };
}

function changeSchema(target: { action: object; garment_id: object }) {
  const properties = {
    ...target,
    replacement_id: { type: ["string", "null"] },
    before_id: { type: ["string", "null"] },
  };
  return {
    type: "object",
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  };
}

function adjustmentFormat(selectedRefs: string[]) {
  const add = changeSchema({
    action: { type: "string", enum: ["add"] },
    garment_id: { type: "string" },
  });
  const items = selectedRefs.length
    ? {
        anyOf: [
          changeSchema({
            garment_id: { type: "string", enum: selectedRefs },
            action: { type: "string", enum: ["remove", "move", "replace"] },
          }),
          add,
        ],
      }
    : add;
  const properties = {
    proposals: proposalSchema,
    changes: { type: "array", items },
    explanation: { type: "string" },
    clarification: { type: ["string", "null"] },
    preferenceQuotes: { type: "array", items: { type: "string" } },
    supersededNotes: { type: "array", items: { type: "string" } },
  };
  return {
    type: "json_schema",
    name: "outfit_adjustment",
    strict: true,
    schema: {
      type: "object",
      properties,
      required: Object.keys(properties),
      additionalProperties: false,
    },
  };
}

export function adjustmentRequest(
  base: AdjustmentBase,
  wardrobe: Garment[],
  background: object,
  request: string,
  swapIds: string[] = [],
) {
  const byId = new Map(
    wardrobe.map((g, i) => [g.id, { ...g, ref: "G" + (i + 1) }]),
  );
  const pieces = base.vp_outfit_pieces.map((p) => {
    const g = byId.get(p.garment_id);
    if (!g)
      throw new AppError(
        409,
        "A piece in the displayed outfit is no longer in your wardrobe. Reopen Today and choose its replacement.",
        "outfit_piece_missing",
      );
    return {
      ref: g.ref,
      name: g.name,
      category: p.category,
      color: g.color,
      brand: g.brand,
      material: g.source_details?.material,
      details: g.note,
      available: g.available,
    };
  });
  const currentOutfit = {
    occasion: base.occasion,
    explanation: base.explanation,
    pieces,
  };
  const swapRefs = swapIds.map((id) => byId.get(id)!.ref);
  const format = adjustmentFormat(pieces.map((p) => p.ref));
  const properties = {
    replacements: {
      type: "object",
      properties: Object.fromEntries(
        swapRefs.map((ref) => [ref, { type: "string" }]),
      ),
      required: swapRefs,
      additionalProperties: false,
    },
    proposals: proposalSchema,
    preferenceQuotes: { type: "array", items: { type: "string" } },
    supersededNotes: { type: "array", items: { type: "string" } },
  };
  return {
    input: [
      { role: "user", content: JSON.stringify(background) },
      { role: "assistant", content: JSON.stringify({ currentOutfit }) },
      {
        role: "user",
        content: swapRefs.length
          ? JSON.stringify({ piecesToReplace: swapRefs, instructions: request })
          : request,
      },
    ],
    text: {
      format: swapRefs.length
        ? {
            type: "json_schema",
            name: "selected_outfit_swaps",
            strict: true,
            schema: {
              type: "object",
              properties,
              required: Object.keys(properties),
              additionalProperties: false,
            },
          }
        : format,
    },
  };
}

export function requestedKinds(request: string, wardrobe: Garment[]) {
  if (
    /\b(?:whole outfit|entire|everything|head.to.toe|restyle|the rest (?:more|less|too)|whatever|anything else)\b/i.test(
      request,
    )
  )
    return null;
  const terms = words(request);
  const kinds = clothingKinds.filter((group) =>
    group.some((w) => terms.includes(w)),
  );
  return kinds.length === 1
    ? new Set(
        wardrobe
          .filter(
            (g) =>
              kinds.some((k) => kindFor(g, k)) ||
              [g.name, g.code].some(
                (label) =>
                  label &&
                  (" " + terms.join(" ") + " ").includes(
                    " " + words(label).join(" ") + " ",
                  ),
              ),
          )
          .map((g) => g.id),
      )
    : null;
}

// Keep both garments and the wearer's explicit layer order, even when the
// model puts an outer piece before the inner one in its sequence of edits.
export function requestedLayerOrder(
  ids: string[],
  request: string,
  wardrobe: Garment[],
) {
  const result = [...ids];
  const named = wardrobe
    .filter((g) => ids.includes(g.id))
    .flatMap((g) =>
      [g.name, g.code]
        .filter((s): s is string => Boolean(s))
        .map((s) => ({
          id: g.id,
          label: words(s).join(" "),
        })),
    )
    .sort((a, b) => b.label.length - a.label.length);
  const text = " " + words(request).join(" ") + " ";
  for (const match of text.matchAll(
    /\b(underneath|beneath|under|over|on top of)\b/g,
  )) {
    const left = text.slice(0, match.index).trimEnd();
    const right =
      " " +
      text
        .slice(match.index + match[0].length)
        .trimStart()
        .replace(/^(?:the|my|a|an) /, "");
    const first = named.find((g) => left.endsWith(" " + g.label));
    const second = named.find((g) => right.startsWith(" " + g.label + " "));
    if (!first || !second || first.id === second.id) continue;
    const a = result.indexOf(first.id),
      b = result.indexOf(second.id);
    const above = match[0] === "over" || match[0] === "on top of";
    if (above ? a < b : a > b) {
      result.splice(a, 1);
      result.splice(result.indexOf(second.id) + Number(above), 0, first.id);
    }
  }
  return result;
}

export function referencedDescription(text: string, wardrobe: Garment[]) {
  const ids = new Set<string>();
  const description = text.replace(
    /\[\[\s*(G[1-9]\d*)\s*\]\]|\b(G[1-9]\d*)\b/gi,
    (_, bracketed, bare) => {
      const g = wardrobe[Number((bracketed || bare).slice(1)) - 1];
      if (!g)
        throw new AppError(
          502,
          "The stylist described a piece outside this wardrobe. Retry or open Choose pieces.",
          "unknown_description_piece",
        );
      ids.add(g.id);
      return g.name;
    },
  );
  return { ids: [...ids], description };
}

export function explicitOutfitEdit(
  request: string,
  base: AdjustmentBase,
  wardrobe: Garment[],
) {
  const current = base.vp_outfit_pieces.map((p) => p.garment_id);
  const names = new Map(wardrobe.map((g) => [g.id, g.name]));
  if (
    /^\s*(?:please\s+)?(?:tuck|untuck|unbutton|button up|roll up)\b[^,;.!?]*(?:[.!])?\s*$/i.test(
      request,
    ) &&
    !/\b(?:add|remove|replace|swap|change|instead|and|with)\b/i.test(request)
  ) {
    return {
      ids: current,
      explanation: "Updated how the selected pieces are worn.",
    };
  }
  if (!/\b(?:add|include|layer)\b/i.test(request)) return null;
  // An unambiguous list of additions is sufficient to save the exact garments.
  // Leave freeform requests to the stylist if any part of the instruction remains.
  let rest = " " + words(request).join(" ") + " ";
  const labels = wardrobe
    .flatMap((g) =>
      [g.name, g.code]
        .filter((s): s is string => Boolean(s))
        .map((s) => ({ id: g.id, label: words(s).join(" ") })),
    )
    .sort((a, b) => b.label.length - a.label.length);
  const additions = new Set<string>();
  for (const { label, id } of labels) {
    const term = " " + label + " ";
    if (!rest.includes(term)) continue;
    if (labels.some((g) => g.label === label && g.id !== id)) return null;
    rest = rest.replaceAll(term, " ");
    if (!current.includes(id)) additions.add(id);
  }
  if (
    !additions.size ||
    rest
      .trim()
      .split(/\s+/)
      .some(
        (w) =>
          !/^(?:please|keep|every|all|current|existing|item|items|piece|pieces|the|my|a|an|add|include|layer|also|and|under|underneath|beneath|over|on|top|of|alongside|with|plus|to|outfit|in)$/.test(
            w,
          ),
      )
  )
    return null;
  return {
    ids: requestedLayerOrder([...current, ...additions], request, wardrobe),
    explanation:
      "Added " + [...additions].map((id) => names.get(id)).join(", ") + ".",
  };
}
