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

export type GarmentDraft = GarmentDetails & {
  name: string;
  category: Slot;
  color: string;
  brand: string;
  note: string;
  condition?: string;
  size?: string;
};
export type Plan = {
  day: string;
  occasion: string;
  ids: string[];
  additions: string[];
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
  shopping_chat: shoppingAdvice,
  wardrobe_review: shoppingAdvice,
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
    condition: str,
    fit: str,
    advice: str,
  },
  fit: (availableCount: number) => ({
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
    additions: strings,
    reason: str,
  }),
  shopping_preferences: {
    condition: str,
    minPrice: str,
    maxPrice: str,
    brands: strings,
    stores: strings,
  },
};
const directions = {
  shopping_chat:
    "Help the wearer add purchases to a shopping list in conversation. Use the latest request to revise the previous draft or answer your clarification question. Return the complete current list of requested items, keeping details the wearer has not changed. If the request is too vague to identify a piece, ask a short question and return no items. Reuse a wishlist name when it matches the request. Use a concise descriptive name. Capture stated brand, color, size and target price, leaving unknown fields empty. Use the note for other requirements. Reply briefly and leave saving to the wearer.",
  wardrobe_review:
    "Review the owned wardrobe, style and buying preferences, and any focus the wearer supplied. Summarize its coverage in a short message. Suggest up to five new, specific pieces that fill a gap or make more combinations. Give a practical reason for each in its note, naming an actual owned piece it complements when possible. Temporarily unavailable pieces are still owned. Exclude pieces already owned or on the wishlist. An empty list is appropriate when there is no useful addition. Respect stated budget and size, use empty strings for unknowns, and do not invent listings or market prices.",
  garment:
    "Draft a garment record for review from the description and optional photo. Choose one provided category, including dresses, skirts, childrenswear and accessories when applicable. Only enter brands, materials or size details that the wearer states or a visible label supports. Use empty strings and arrays for unknowns.",
  evaluate:
    "Evaluate a garment for a potential purchase using the photo, any label, the wearer's stated details and buying preferences. Identify visible design, brand, size only when legible, observable condition, and what remains uncertain. Explain fit or measurements to check, wardrobe compatibility and whether it is worth considering at the known price. Do not invent market prices or details. Give a short note, fit advice and purchase advice. Use only supplied garment categories.",
  fit: "Give practical, constructive clothing feedback. Say what works and one concrete change. Assess visible drape, garment ease, hems and layering. Never assess the person's attractiveness, weight, identity or developmental characteristics. Identify uncertainty when a view or label is missing. For a child or teen keep the advice age appropriate and about comfort and movement. For a swap, use the exact name of an available wardrobe piece in the adjustment and put its number only in swapId. Use 0 for no swap. Keep all advice free of item IDs and URLs. Use saved corrections.",
  plan: "Interpret the future event and any date or relative weekday in the request relative to today, in the wearer’s time zone. If a date is ambiguous choose the next occurrence and show the interpreted date for their review. An explicit selected date takes priority. Use the supplied forecast only for its date. Choose owned pieces by their numbered IDs in the supplied wardrobe. List each chosen number once in wearing order, including relevant basics and layers. Use an empty list if no owned pieces fit. Put missing or optional pieces in additions by name. Return a concise occasion and reason, using garment names in the explanation.",
  shopping_preferences:
    "Translate the wearer’s description into editable buying preferences. Prices are nonnegative USD amounts or empty. Use only brands and stores the wearer names. Condition must be Used, New, Either, or Prefer used. Leave unknowns open.",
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
      text: JSON.stringify({
        brief,
        wearer: wearerContext(session.quiz ?? null),
        profile: session.profile,
        learned: session.learnedStyle,
        ...context,
        wardrobe: wardrobe.map((g, index) => ({
          id: mode === "plan" || mode === "fit" ? index + 1 : g.id,
          name: g.name,
          category: g.category,
          ...(mode === "wardrobe_review" && { available: g.available }),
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
      detail: "low",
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
      max_output_tokens: 1400,
      instructions: directions[mode] + " " + audienceGuidance,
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
    if (mode === "fit") return readFitAdvice(row, wardrobe);
    if (mode === "plan") {
      row.ids = row.ids
        .filter(
          (n: number) => Number.isInteger(n) && n >= 1 && n <= wardrobe.length,
        )
        .map((n: number) => wardrobe[n - 1].id);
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
  return {
    day,
    occasion: field(row.occasion, "the occasion", 600, true),
    reason: field(row.reason, "the outfit description", 1200),
    ids: [...new Set(row.ids)],
    additions: uniqueTerms(row.additions),
    wishlistInterest: uniqueTerms(row.wishlistInterest ?? []).filter((v) =>
      row.additions.includes(v),
    ),
  };
}
