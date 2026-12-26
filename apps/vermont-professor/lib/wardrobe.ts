import type { GarmentPhoto } from "./garment-photos.ts";
import type { StyleQuiz } from "./style-quiz.ts";
import type { GarmentDetails } from "./garment-details.ts";
export const slots = [
  "top",
  "bottom",
  "shoes",
  "layer",
  "outerwear",
  "hat",
  "accessory",
  "underwear",
  "socks",
  "one_piece",
  "other",
] as const;
export type Slot = (typeof slots)[number];
export const slotLabels: Record<Slot, string> = {
  top: "Top",
  bottom: "Bottom",
  shoes: "Footwear",
  layer: "Layer",
  outerwear: "Outerwear",
  hat: "Hat",
  accessory: "Accessory",
  underwear: "Underwear",
  socks: "Socks",
  one_piece: "One-piece",
  other: "Other item",
};
export const starRatings = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
export type CustomCategory = { id: string; name: string };
export type Garment = {
  photos?: GarmentPhoto[];
  catalog_state?: "wardrobe" | "wishlist" | "deleted";
  date_added?: string;
  shopping_at?: string | null;
  bought?: boolean;
  id: string;
  code: string | null;
  name: string;
  brand: string | null;
  rating: number | null;
  last_worn?: string | null;
  category: Slot;
  color: string;
  note: string;
  available: boolean;
  updated_at: string;
  photo_path: string | null;
  photo_url?: string;
  generated_path?: string | null;
  generated_url?: string;
  previewPending?: boolean;
  source_details?: {
    origin?: string;
    upgrade_for?: string;
    original_name?: string;
    upgrade_likes?: string;
    upgrade_improve?: string;
    target_price?: string;
    sheet_index?: number;
    description?: string;
    collection?: CustomCategory | null;
    gallery?: GarmentPhoto[];
    category_override?: Slot | null;
    catalog_category?: Slot;
    subcategory?: string;
    tags?: string[];
    wearer?: Partial<GarmentDetails>;
    care?: string;
    material?: string;
    size?: string;
    size_override?: string;
    condition?: string;
    group?: string;
    notes?: string;
    color?: string;
  } | null;
  image_job?: { id: string; status: string; message?: string | null };
};
export type WornPiece = { id: string; name: string; category: Slot };
export type OutfitVersion = {
  version_id: string;
  saved_at: string;
  kind: "suggested" | "adjusted" | "manual" | "preview" | "restored";
  prompt: string | null;
  occasion: string;
  explanation: string;
  pieces: WornPiece[];
  preview_url?: string;
  restored_from: string | null;
};
export const reviewLabels = {
  as_suggested: "Wore it as suggested",
  changed: "Wore it with changes",
  skipped: "Didn’t wear it",
} as const;
export type ReviewOutcome = keyof typeof reviewLabels;
export type OutfitReview = {
  version: string;
  outcome: ReviewOutcome;
  changes: string;
  feeling: string;
  item_notes: Record<string, string>;
  suggested: WornPiece[];
  actual: WornPiece[];
  actual_outfit: string | null;
};
export type ReviewSuggestion = {
  id: string;
  day: string;
  occasion: string;
  suggested: WornPiece[];
  review: OutfitReview | null;
  feedback: string | null;
};
export type GarmentFeedback = {
  outfit: string;
  day: string;
  worn: boolean;
  garment_note: string | null;
  changes: string;
  feeling: string;
  combination: WornPiece[];
};
export type Outfit = {
  saved_pieces?: WornPiece[] | null;
  review_outcome?: ReviewOutcome | null;
  adjustment_version?: string | null;
  id: string;
  day: string;
  occasion: string;
  explanation: string;
  source: "stylist" | "manual";
  preview_url?: string;
  forecast?: Forecast | null;
  vp_outfit_pieces: {
    garment_id: string;
    category: Slot;
    position?: number | null;
  }[];
};
export type ForecastPlace = {
  id: number;
  label: string;
  latitude: number;
  longitude: number;
  timezone: string;
};
export type Forecast = {
  day: string;
  place: string;
  lowF: number;
  highF: number;
  rainChance: number | null;
  conditions: string;
};
export const maxStyleNotes = 1500;
export const maxOutfitBrief = 600;
export const referenceViews = {
  full_length: "Full length",
  face: "Face",
  side: "Side view",
  back: "Back view",
  other: "Other view",
} as const;
export type ReferenceView = keyof typeof referenceViews;
export type ReferencePhoto = {
  id: string;
  label: string;
  view_kind: ReferenceView;
  is_default: boolean;
  updated_at: string;
  photo_url?: string;
};
export type Wear = {
  id: string;
  outfit_id: string;
  day: string;
  feedback: string;
  preview_url?: string;
  preview_pending?: boolean;
  pieces: WornPiece[];
  review?: {
    outcome: ReviewOutcome;
    changes: string;
    suggested: WornPiece[];
  } | null;
};
export type WearPage = { wears: Wear[]; nextWear: string | null };
export type WishlistPreviewItem = {
  id: string;
  name: string;
  color: string;
  material: string;
  price: string;
  size: string;
  note: string;
};
export type ChatHistoryLook = {
  day: string;
  title: string;
  kind: "plan" | "idea" | "fit_check";
  pieces: string[];
  note: string;
  conversation: string;
  imageUrl?: string;
};
export type Workspace = {
  day: string;
  today: string;
  quiz?: StyleQuiz | null;
  customCategories?: CustomCategory[];
  references: ReferencePhoto[];
  garments: Garment[];
  proposedItems?: Garment[];
  profile: string;
  previewInstructions: string;
  learnedStyle: string;
  forecastLocation: ForecastPlace | null;
  forecast: Forecast | null;
  outfit: Outfit | null;
  aiEnabled: boolean;
} & WearPage;

export class AppError extends Error {
  status: number;
  code?: string;
  diagnostic?: string;
  constructor(
    status: number,
    message: string,
    code?: string,
    diagnostic?: string,
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.diagnostic = diagnostic;
  }
}
export function uuidField(value: unknown) {
  if (
    typeof value !== "string" ||
    !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(value)
  )
    throw new AppError(400, "Choose a saved item and try again.");
  return value;
}
export function field(
  value: unknown,
  label: string,
  max: number,
  required = false,
): string {
  if (
    typeof value !== "string" ||
    value.length > max ||
    (required && !value.trim())
  ) {
    throw new AppError(400, "Check " + label + " and try again.");
  }
  return value.trim();
}
export function ratingField(value: unknown): number | null {
  if (value === "") return null;
  if (typeof value === "string") {
    const rating = starRatings.find((stars) => String(stars) === value);
    if (rating !== undefined) return rating;
  }
  throw new AppError(
    400,
    "Choose a rating from 1 to 5 stars in half-star steps.",
  );
}
export function dateField(value: unknown): string {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\d$/.test(value))
    throw new AppError(400, "Choose a valid date.");
  const date = new Date(value + "T12:00:00Z");
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  )
    throw new AppError(400, "Choose a valid date.");
  return value;
}
export function localDay(d = new Date()): string {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function wearerDateFormat(
  timeZone: string | null,
  options: Intl.DateTimeFormatOptions = {},
) {
  try {
    return new Intl.DateTimeFormat("sv-SE", {
      ...options,
      timeZone: timeZone || "America/New_York",
    });
  } catch {
    return new Intl.DateTimeFormat("sv-SE", {
      ...options,
      timeZone: "America/New_York",
    });
  }
}
export function wearerDay(timeZone: string | null, now = new Date()): string {
  return wearerDateFormat(timeZone).format(now);
}
export function nextCalendarDay(day: string): string {
  const next = new Date(day + "T12:00:00Z");
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}
export function outfitCalendar(timeZone: string | null, now = new Date()) {
  const today = wearerDay(timeZone, now);
  const hour = wearerDateFormat(timeZone, {
    hour: "2-digit",
    hourCycle: "h23",
  }).format(now);
  return { today, day: Number(hour) < 12 ? today : nextCalendarDay(today) };
}
type SelectionGarment = Pick<Garment, "id" | "category" | "available"> &
  Partial<Pick<Garment, "name" | "catalog_state">>;
export function selectedGarments<T extends SelectionGarment>(
  ids: unknown,
  garments: T[],
  omitted?: ReadonlySet<string>,
): T[] {
  if (!Array.isArray(ids) || new Set(ids).size !== ids.length)
    throw new AppError(400, "Choose each garment once.");
  const selected = omitted?.size ? ids.filter((id) => !omitted.has(id)) : ids;
  const byId = new Map(garments.map((g) => [g.id, g]));
  return selected.map((id) => {
    const g = byId.get(id);
    if (!g?.available || g.catalog_state === "deleted") {
      const reason = !g
        ? "A selected garment could not be found in your wardrobe"
        : (g.name || "The selected garment") +
          (g.catalog_state === "deleted"
            ? " was removed from your wardrobe"
            : g.catalog_state === "wishlist"
              ? " is on your wishlist"
              : " is marked unavailable");
      throw new AppError(
        409,
        reason + ". Choose an available replacement.",
        "unavailable_garment",
        g
          ? "Garment " +
              g.id +
              ", state " +
              (g.catalog_state || "wardrobe") +
              ", available " +
              g.available
          : "Garment not found in this wardrobe",
      );
    }
    return g;
  });
}
export function garmentSelection(
  ids: unknown,
  garments: SelectionGarment[],
  omitted?: ReadonlySet<string>,
): string[] {
  const selected = selectedGarments(ids, garments, omitted);
  const categories = new Set(selected.map((g) => g.category));
  const missing: string[] = [];
  if (!categories.has("one_piece")) {
    if (!categories.has("top")) missing.push("a top or one-piece");
    if (!categories.has("bottom") && categories.has("top"))
      missing.push("a bottom or one-piece");
    if (!categories.has("bottom") && !categories.has("top"))
      missing[0] = "a top and bottom, or a one-piece";
  }
  if (!categories.has("shoes")) missing.push("footwear");
  if (missing.length)
    throw new AppError(
      409,
      "This combination still needs " +
        missing.join(" and ") +
        ". Select the missing pieces and save again.",
      "incomplete_outfit",
    );
  return selected.map((g) => g.id);
}
export function missingSlots(
  garments: Pick<Garment, "category" | "available">[],
): Slot[] {
  const available = new Set(
    garments.filter((g) => g.available).map((g) => g.category),
  );
  const required: Slot[] = available.has("one_piece")
    ? ["shoes"]
    : ["top", "bottom", "shoes"];
  return required.filter((s) => !available.has(s));
}
