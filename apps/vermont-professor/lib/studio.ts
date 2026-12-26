import { garmentConditions } from "./garment-condition.ts";
import { audienceGuidance, wearerContext } from "./style-quiz.ts";
import { readFitAdvice } from "./fit-advice.ts";
import {
  garmentDetails,
  uniqueTerms,
  type GarmentDetails,
} from "./garment-details.ts";
import {
  AppError,
  dateField,
  field,
  slots,
  type Garment,
  type Slot,
} from "./wardrobe.ts";
import { styleModel } from "./style-model.ts";
import { type Session } from "./server.ts";
import { photoFormat } from "./photo-format.ts";
import { suggestedRole } from "./garment-role.ts";
import { basicPieceNames, outfitEssentials } from "./outfit-essentials.ts";
import {
  outfitRoleGuidance,
  resolveOutfitOverlaps,
} from "./outfit-overlaps.ts";

export type GarmentDraft = GarmentDetails & {
  name: string;
  category: Slot;
  color: string;
  brand: string;
  note: string;
  condition?: string;
  size?: string;
};
export type ItemEvaluation = GarmentDraft & {
  size: string;
  condition: string;
  fit: string;
  shouldBuy: boolean;
  advice: string;
  purchaseScore: number;
  identificationConfidence: number;
  identificationEvidence: string;
};
export type Plan = {
  day: string;
  occasion: string;
  ids: string[];
  additions: string[];
  additionCategories?: Record<string, Slot>;
  wishlistInterest?: string[];
  reason: string;
};
const str = { type: "string" },
  strings = { type: "array", items: str };
export const maxShoppingSuggestions = 5;
const shoppingItem = {
  name: str,
  category: { type: "string", enum: slots },
  color: str,
  brand: str,
  size: str,
  targetPrice: str,
  note: str,
};
const shoppingAdvice = {
  message: str,
  items: {
    type: "array",
    maxItems: maxShoppingSuggestions,
    items: {
      type: "object",
      properties: shoppingItem,
      required: Object.keys(shoppingItem),
      additionalProperties: false,
    },
  },
};
const schemas = {
  care_label: { instructions: str, uncertain: str },
  shopping_chat: shoppingAdvice,
  wardrobe_review: {
    ...shoppingAdvice,
    items: { ...shoppingAdvice.items, minItems: 1 },
    changes: {
      minItems: 1,
      type: "array",
      maxItems: 5,
      items: {
        type: "object",
        properties: {
          pieces: {
            type: "array",
            minItems: 1,
            maxItems: 5,
            items: { type: "integer", minimum: 1 },
          },
          suggestion: str,
        },
        required: ["pieces", "suggestion"],
        additionalProperties: false,
      },
    },
  },
  garment: {
    name: str,
    category: { type: "string", enum: slots },
    color: str,
    brand: str,
    note: str,
    materials: strings,
    tags: strings,
    subcategory: str,
  },
  evaluate: {
    name: str,
    category: { type: "string", enum: slots },
    color: str,
    brand: str,
    note: str,
    materials: strings,
    tags: strings,
    subcategory: str,
    size: str,
    condition: { type: "string", enum: ["", ...garmentConditions] },
    fit: str,
    purchaseScore: { type: "integer", minimum: 0, maximum: 10 },
    shouldBuy: { type: "boolean" },
    advice: str,
    identificationConfidence: { type: "integer", minimum: 0, maximum: 100 },
    identificationEvidence: str,
  },
  fit: (availableCount: number) => ({
    rating: { type: ["integer", "null"], minimum: 1, maximum: 10 },
    works: str,
    adjustment: str,
    swapId: { type: "integer", minimum: 0, maximum: availableCount },
    uncertainty: str,
  }),
  plan: (availableCount: number) => ({
    day: str,
    occasion: str,
    ids: {
      type: "array",
      maxItems: availableCount,
      items: availableCount
        ? { type: "integer", minimum: 1, maximum: availableCount }
        : { type: "integer" },
    },
    additions: {
      type: "array",
      maxItems: 16,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "category"],
        properties: { name: str, category: { type: "string", enum: slots } },
      },
    },
    reason: str,
  }),
  shopping_preferences: {
    changedFields: {
      type: "array",
      items: {
        type: "string",
        enum: ["condition", "minPrice", "maxPrice", "brands"],
      },
    },
    condition: str,
    minPrice: str,
    maxPrice: str,
    brands: strings,
    storeActions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["action", "name", "kind", "channel", "domain", "location"],
        properties: {
          action: {
            type: "string",
            enum: ["add", "remove", "update", "clear"],
          },
          name: str,
          kind: { type: "string", enum: ["", "resale", "new", "both"] },
          channel: { type: "string", enum: ["", "online", "physical", "both"] },
          domain: str,
          location: str,
        },
      },
    },
  },
};
const directions = {
  care_label:
    "Transcribe only the visible washing, bleaching, drying, ironing and professional cleaning instructions on the garment care label. Interpret only unambiguous care symbols. Put unreadable portions in uncertain. If none can be read, leave instructions empty. Do not invent settings or infer instructions from fibers. Use concise plain English.",
  shopping_chat:
    "Help the wearer add purchases to a shopping list in conversation. Use the latest request to revise the previous draft or answer your clarification question. Return the complete current list of requested items, keeping details the wearer has not changed. If the request is too vague to identify a piece, ask a short question and return no items. Reuse a wishlist name when it matches the request. Use a concise descriptive name. Capture stated brand, color, size and target price. Use relevant saved retail sizing and its system if the wearer has not specified a different size. Leave unknown fields empty. Use the note for other requirements. Reply briefly and leave saving to the wearer.",
  wardrobe_review: [
    "Consider every owned garment, including temporarily unavailable pieces. Use the wearer’s style, shopping preferences, fit preferences and optional focus. Summarize the wardrobe’s current style, one strength and the main opportunity for an update in a short message.",
    "Use only pieces already owned in changes. Return one to five specific changes, prioritizing fresh combinations, layering, proportions, colors and simple alterations. Each change must reference the exact supplied wardrobe numbers in pieces, and explain one concrete action and why it helps in suggestion. Use available pieces for combinations. If a piece is unavailable, discuss it only for later use. Keep numbers and links out of your text. Never invent wear history, fit issues or condition.",
    "Return one to five new garments in items, ranked by usefulness. Every new piece you mention must be selectable in items. Honor the wearer's requested additions. Choose distinct gaps or versatile upgrades and exclude pieces already owned, on the wishlist or on the shopping list. In each note, explain why the addition is useful and which owned pieces to wear it with. Leave unknown sizes, brands and prices empty.",
  ].join(" "),
  garment:
    "Draft a garment record for review from the description and optional photo. Choose one provided category, including dresses, skirts, childrenswear and accessories when applicable. Only enter brands, materials or size details that the wearer states or a visible label supports. Use empty strings and arrays for unknowns.",
  evaluate: [
    "Evaluate the photographed garment for a potential purchase. Choose a supplied category and use a broad name if the view is ambiguous. Only report brand and size when stated by the wearer or supported by a legible label. Leave unknowns empty. Choose the closest supported condition grade. Leave it empty when unclear. Put visible wear, defects and measurements to check in the notes.",
    "Estimate identificationConfidence from 0 (no identifying evidence) to 100 (the identity is clear) for the garment name you give. In identificationEvidence, briefly describe which visible features, label or wearer-supplied details support that identification and what is unclear.",
    "Independently give a purchaseScore from 0 (poor purchase) to 10 (excellent purchase) using wardrobe compatibility, buying preferences, fit, condition and price when supplied. Do not invent prices or details.",
    "Set shouldBuy to true if you recommend buying the item as offered, or false if you recommend skipping it. If a missing detail prevents you from recommending the purchase, suggest skipping it for now and say what to check. In advice, briefly explain the deciding factor behind the recommendation and its score.",
  ].join(" "),
  fit: [
    "Rate only the visible clothing and styling on a scale of 1 to 10. Consider drape, ease, hems, layering, coordination and the wearer’s stated goal. A 10 means the outfit works exceptionally well, 7–9 means small refinements, 4–6 means a clear adjustment would help, and 1–3 means major changes to the clothes are warranted.",
    "Explain the rating through specific observations in works and one achievable adjustment. If no clothing fit or styling is visible, return null for rating and explain what view to provide in uncertainty. Distinguish visible details from guesses.",
    "Give practical, constructive clothing feedback. Say what works and one concrete change. Assess visible drape, garment ease, hems and layering. Never assess the person's attractiveness, weight, identity or developmental characteristics. Identify uncertainty when a view or label is missing. For a child or teen keep the advice age appropriate and about comfort and movement. For a swap, use the exact name of an available wardrobe piece in the adjustment and put its number only in swapId. Use 0 for no swap. Keep all advice free of item IDs and URLs. Use saved corrections.",
  ].join(" "),
  plan: "Plan a complete wearable outfit for the event. Include footwear and either a top and bottom or a one-piece. Layers, socks and accessories are additional pieces. For an active outdoor day choose bottoms and footwear suitable for movement and the forecast. Prefer suitable available wardrobe pieces. Use the wardrobe numbers once each in wearing order. If an essential is missing or unsuitable, name a specific suggested addition and give its outfit category. Include useful optional pieces. Check that all essentials and each piece mentioned in the reason appear in the lists. Give the wearer a concise occasion and explanation using garment names without IDs. Interpret the date relative to today in the wearer’s time zone. For an ambiguous date choose the next occurrence. An explicit selected date takes priority. Use the supplied forecast only for its date.",
  shopping_preferences:
    "Apply only the changes the shopper asks for to their current shopping preferences. changedFields lists only explicitly changed non-store fields. Amounts are USD or empty, condition is Used, New, Prefer used or Either. Return ordered storeActions for named additions, removals or edits. A list of preferred stores adds those stores; remove others only when explicitly requested. Use clear only for an explicit clear or complete replacement. Match existing names and distinguish a local physical Goodwill from ShopGoodwill online. Infer physical, online or both when clear. Keep kind and channel empty for unchanged details. Only use a domain or location supplied by the user; official online lookup happens when saving.",
};
function isAvailableWardrobePiece(garment: Garment) {
  return (
    garment.available && (garment.catalog_state ?? "wardrobe") === "wardrobe"
  );
}
export async function studioAdvice(
  session: Session,
  mode: keyof typeof schemas,
  brief: string,
  garments: Garment[],
  context: Record<string, unknown>,
  photo?: Blob,
  requestAdvice = styleModel,
) {
  const wardrobe =
    mode === "wardrobe_review"
      ? garments.filter((g) => (g.catalog_state ?? "wardrobe") === "wardrobe")
      : garments.filter(isAvailableWardrobePiece);
  const input: {
    type: string;
    text?: string;
    image_url?: string;
    detail?: string;
  }[] = [
    {
      type: "input_text",
      text:
        mode === "care_label"
          ? brief
          : JSON.stringify({
              brief,
              wearer: wearerContext(session.quiz ?? null),
              profile: session.profile,
              learned: session.learnedStyle,
              ...context,
              wardrobe: wardrobe.map((g, index) => ({
                id:
                  mode === "plan" ||
                  mode === "fit" ||
                  mode === "wardrobe_review"
                    ? index + 1
                    : g.id,
                name: g.name,
                category: g.category,
                ...(mode === "wardrobe_review" && {
                  available: g.available,
                  condition: g.source_details?.condition,
                  note: g.note?.slice(0, 300),
                }),
                customCategory: g.source_details?.collection?.name,
                brand: g.brand,
                color: g.color,
                rating: g.rating,
                ...garmentDetails(g),
              })),
            }),
    },
  ];
  if (photo) {
    if (photo.size > 4194304)
      throw new AppError(400, "Choose a photo smaller than 4 MB.");
    const bytes = Buffer.from(await photo.arrayBuffer());
    const [, type] = photoFormat(bytes);
    input.push({
      type: "input_image",
      image_url: "data:" + type + ";base64," + bytes.toString("base64"),
      detail: mode === "care_label" ? "high" : "low",
    });
  }
  const properties =
    mode === "plan" || mode === "fit"
      ? schemas[mode](wardrobe.length)
      : schemas[mode];
  const result = await requestAdvice(
    session,
    {
      model: process.env.VP_TEXT_MODEL || "gpt-4.1-mini",
      store: false,
      max_output_tokens: mode === "wardrobe_review" ? 2400 : 1400,
      instructions:
        directions[mode] +
        (mode === "plan" ? " " + outfitRoleGuidance : "") +
        " " +
        audienceGuidance +
        (["fit", "evaluate", "wardrobe_review"].includes(mode)
          ? " Use relevant saved retail sizes, body measurements and fit preferences in wearerSizing. Explicit target sizes take priority. Compare actual label sizes and supplied garment dimensions; distinguish body measurements from finished garment measurements and allow ease. When a tag or dimensions are missing, say which detail to check. Never infer body measurements, regional size conversions or fit from a photograph alone."
          : ""),
      input: [{ role: "user", content: input }],
      text: {
        format: {
          type: "json_schema",
          name: "wardrobe_" + mode,
          strict: true,
          schema: {
            type: "object",
            properties,
            required: Object.keys(properties),
            additionalProperties: false,
          },
        },
      },
    },
    photo ? 1 : 0,
  );
  const message = result.output?.find(
    (part: { type: string }) => part.type === "message",
  );
  const text = message?.content?.find(
    (part: { type: string }) => part.type === "output_text",
  )?.text;
  if (!text || result.status === "incomplete")
    throw new AppError(
      502,
      "The stylist did not finish the requested details. Try a shorter prompt or clearer photo.",
      "incomplete_advice",
    );
  try {
    const row = JSON.parse(text);
    if (mode === "evaluate") return evaluationFields(row);
    if (mode === "fit") return readFitAdvice(row, wardrobe);
    if (mode === "plan") {
      row.ids = row.ids
        .filter(
          (n: number) => Number.isInteger(n) && n >= 1 && n <= wardrobe.length,
        )
        .map((n: number) => wardrobe[n - 1].id);
      const additions = row.additions as { name: string; category: Slot }[];
      row.additionCategories = Object.fromEntries(
        additions.map((a) => [a.name.trim(), a.category]),
      );
      row.additions = additions.map((a) => a.name);
    }
    return row;
  } catch {
    throw new AppError(
      502,
      "The stylist returned unreadable details. Please retry.",
      "invalid_advice",
    );
  }
}
export function draftFields(row: GarmentDraft): GarmentDraft {
  if (!slots.includes(row.category))
    throw new AppError(422, "Choose a recognized garment category.");
  return {
    name: field(row.name, "the garment name", 100, true),
    category: row.category,
    brand: field(row.brand, "the brand", 120),
    color: field(row.color, "the color", 100),
    note: field(row.note, "the notes", 1200),
    materials: uniqueTerms(row.materials),
    tags: uniqueTerms(row.tags),
    subcategory: field(row.subcategory, "the subcategory", 100),
  };
}
function evaluationFields(row: ItemEvaluation): ItemEvaluation {
  if (typeof row.shouldBuy !== "boolean")
    throw new Error("Invalid purchase recommendation.");
  for (const key of ["purchaseScore", "identificationConfidence"] as const) {
    const value = row[key];
    const { minimum, maximum } = schemas.evaluate[key];
    if (!Number.isInteger(value) || value < minimum || value > maximum)
      throw new Error("Invalid item evaluation score.");
  }
  return {
    ...draftFields(row),
    size: field(row.size, "the size", 100),
    condition: field(row.condition, "the condition", 200),
    fit: field(row.fit, "the fit assessment", 1200),
    shouldBuy: row.shouldBuy,
    advice: field(row.advice, "the purchase assessment", 1200, true),
    purchaseScore: row.purchaseScore,
    identificationConfidence: row.identificationConfidence,
    identificationEvidence: field(
      row.identificationEvidence,
      "the identification evidence",
      1200,
      true,
    ),
  };
}
export function completePlan<T extends Plan>(plan: T, garments: Garment[]): T {
  const byId = new Map(garments.map((g) => [g.id, g]));
  const owned = plan.ids.map(
    (id) =>
      byId.get(id) ?? {
        id,
        name: "",
        category: "other" as Slot,
        available: false,
      },
  );
  const proposals = plan.additions.map((name) => {
    const category = plan.additionCategories?.[name];
    return {
      id: "addition:" + name,
      name,
      category:
        category && slots.includes(category) ? category : suggestedRole(name),
      available: true,
    };
  });
  const resolved = resolveOutfitOverlaps(
    [...owned, ...proposals],
    plan.occasion,
  );
  const kept = new Set(resolved.pieces.map((p) => p.id));
  const ids = plan.ids.filter((id) => kept.has(id));
  const additions = proposals.filter((p) => kept.has(p.id)).map((p) => p.name);
  const categories = Object.fromEntries(
    proposals.filter((p) => kept.has(p.id)).map((p) => [p.name, p.category]),
  );
  for (const { slot, owned: garment } of outfitEssentials(
    resolved.pieces,
    garments,
    plan.occasion,
  )) {
    if (garment) ids.push(garment.id);
    else {
      const name = basicPieceNames[slot];
      if (!additions.includes(name)) additions.push(name);
      categories[name] = slot;
    }
  }
  return {
    ...plan,
    ids,
    additions,
    additionCategories: categories,
    wishlistInterest: plan.wishlistInterest?.filter((name) =>
      additions.includes(name),
    ),
    reason: resolved.explanation || plan.reason,
  };
}

export function planFields(
  row: Plan,
  garments: Garment[],
  today: string,
): Plan {
  const day = dateField(row.day);
  if (day < today)
    throw new AppError(400, "Choose today or a future date for the plan.");
  const availableIds = new Set(
    garments.filter(isAvailableWardrobePiece).map((g) => g.id),
  );
  if (!Array.isArray(row.ids) || row.ids.some((id) => !availableIds.has(id)))
    throw new AppError(
      409,
      "The planner selected a garment outside your available wardrobe. Generate the plan again.",
    );
  return completePlan(
    {
      day,
      occasion: field(row.occasion, "the occasion", 600, true),
      reason: field(row.reason, "the outfit description", 1200),
      ids: [...new Set(row.ids)],
      additions: uniqueTerms(row.additions),
      additionCategories: row.additionCategories,
      wishlistInterest: uniqueTerms(row.wishlistInterest ?? []).filter((v) =>
        row.additions.includes(v),
      ),
    },
    garments,
  );
}
