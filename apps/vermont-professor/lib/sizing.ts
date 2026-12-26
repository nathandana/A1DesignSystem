import { suggestedRole } from "./garment-role.ts";
import {
  retailSizeOptions,
  sizingSystems,
  standardSize,
} from "./retail-sizes.ts";
import { AppError, field, type Slot } from "./wardrobe.ts";

export const sizeGroups = {
  "Shirts and outerwear": {
    shirt: "Shirt size",
    dressShirt: "Dress shirt size",
    collar: "Shirt neck size",
    shirtSleeve: "Shirt sleeve size",
    jacket: "Jacket size",
    suit: "Suit size and length",
  },
  "Pants and dresses": {
    pants: "Pant size",
    jeanWaist: "Jeans waist size",
    jeanLength: "Jeans inseam size",
    shorts: "Shorts size",
    skirt: "Skirt size",
    dress: "Dress or one-piece size",
  },
  Footwear: { shoe: "Shoe size", shoeWidth: "Shoe width", sock: "Sock size" },
  "Underwear and accessories": {
    underwear: "Underwear size",
    braBand: "Bra band size",
    braCup: "Bra cup size",
    belt: "Belt size",
    hat: "Hat size",
    glove: "Glove size",
    ring: "Ring size",
    youth: "Child or youth clothing size",
  },
} as const;
export const bodyFields = {
  height: "Height",
  neck: "Neck circumference",
  shoulders: "Shoulder width",
  chest: "Chest",
  bust: "Bust",
  underbust: "Underbust",
  sleeve: "Sleeve length",
  upperArm: "Upper arm",
  wrist: "Wrist",
  waist: "Natural waist",
  hip: "Hip",
  inseam: "Inseam",
  rise: "Rise",
  thigh: "Thigh",
  footLength: "Foot length",
  footWidth: "Foot width",
  head: "Head circumference",
} as const;
const sizeLabels: Record<string, string> = Object.assign(
  {},
  ...Object.values(sizeGroups),
);
export type Sizing = {
  unit: "in" | "cm";
  clothingSystem: string;
  shoeSystem: string;
  sizes: Record<string, string>;
  measurements: Record<string, number>;
  other: { name: string; value: string }[];
  notes: string;
};
export const emptySizing: Sizing = {
  unit: "in",
  clothingSystem: "",
  shoeSystem: "",
  sizes: {},
  measurements: {},
  other: [],
  notes: "",
};
export function sizingProfile(value: unknown): Sizing {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new AppError(400, "Check the sizing profile.");
  const raw = value as Partial<Sizing>,
    unit = raw.unit ?? "in";
  if (unit !== "cm" && unit !== "in")
    throw new AppError(400, "Choose inches or centimeters.");
  const sizes: Record<string, string> = {},
    measurements: Record<string, number> = {};
  const clothingSystem = standardSize(
    field(raw.clothingSystem ?? "", "the clothing size system", 40),
    sizingSystems,
  );
  const shoeSystem = standardSize(
    field(raw.shoeSystem ?? "", "the shoe size system", 40),
    sizingSystems,
  );
  for (const k of Object.keys(sizeLabels)) {
    const v = field(raw.sizes?.[k] ?? "", sizeLabels[k], 80);
    if (v)
      sizes[k] = standardSize(
        v,
        retailSizeOptions(
          k,
          k in sizeGroups.Footwear ? shoeSystem : clothingSystem,
        ),
      );
  }
  for (const k of Object.keys(bodyFields)) {
    const n = raw.measurements?.[k];
    if (n == null) continue;
    if (typeof n !== "number" || !Number.isFinite(n) || n <= 0 || n > 400)
      throw new AppError(
        400,
        "Enter a positive body measurement of up to 400 cm.",
      );
    measurements[k] = Math.round(n * 10000) / 10000;
  }
  if (!Array.isArray(raw.other ?? []) || (raw.other?.length ?? 0) > 24)
    throw new AppError(400, "Add up to 24 other sizes or measurements.");
  const other = (raw.other ?? []).map((v) => ({
    name: field(v?.name, "the measurement name", 80, true),
    value: field(v?.value, "the measurement and unit", 100, true),
  }));
  return {
    unit,
    clothingSystem,
    shoeSystem,
    sizes,
    measurements,
    other,
    notes: field(raw.notes ?? "", "fit preferences", 1000),
  };
}
export function displayMeasure(cm: number, unit: Sizing["unit"]) {
  return String(Number((unit === "in" ? cm / 2.54 : cm).toFixed(2)));
}
export function measurementCm(amount: string, unit: Sizing["unit"]) {
  return Number(amount) * (unit === "in" ? 2.54 : 1);
}
export function relevantSizing(p: Sizing, slot: Slot, query = "") {
  const bySlot: Record<Slot, string[]> = {
    top: ["shirt", "dressShirt", "collar", "shirtSleeve"],
    layer:
      /blazer|sport coat|suit|jacket/i.test(query) &&
      (p.sizes.jacket || p.sizes.suit)
        ? ["jacket", "suit"]
        : ["shirt"],
    outerwear: p.sizes.jacket ? ["jacket"] : ["shirt"],
    bottom: ["pants", "jeanWaist", "jeanLength", "shorts", "skirt"],
    one_piece: ["dress"],
    shoes: ["shoe", "shoeWidth"],
    socks: ["sock", "shoe"],
    underwear: ["underwear", "braBand", "braCup"],
    hat: ["hat"],
    accessory: /glove/i.test(query)
      ? ["glove"]
      : /belt/i.test(query)
        ? ["belt"]
        : /ring/i.test(query)
          ? ["ring"]
          : [],
    other: [],
  };
  let keys = bySlot[slot] ?? [];
  if (slot === "top" && !/dress shirt|collar|button|oxford/i.test(query))
    keys = ["shirt"];
  if (slot === "bottom" && /denim|jean|501/i.test(query))
    keys = ["jeanWaist", "jeanLength", "pants"];
  if (slot === "bottom" && !/denim|jean|501/i.test(query))
    keys = /shorts/i.test(query)
      ? ["shorts", "pants"]
      : /skirt/i.test(query)
        ? ["skirt"]
        : ["pants", "jeanWaist", "jeanLength"];
  if (slot === "underwear")
    keys = /bra(?:lette)?s?\b/i.test(query)
      ? ["braBand", "braCup"]
      : ["underwear"];
  const entries = keys
    .filter((k) => p.sizes[k])
    .map((k) => sizeLabels[k] + " " + p.sizes[k]);
  if (
    !entries.length &&
    p.sizes.youth &&
    ["top", "bottom", "one_piece", "layer", "outerwear"].includes(slot)
  )
    entries.push("Youth " + p.sizes.youth);
  const system =
    slot === "shoes" || slot === "socks" ? p.shoeSystem : p.clothingSystem;
  if (entries.length && system) entries.push(system);
  return entries;
}
export function searchSizing(
  p: Sizing,
  query: string,
  category?: Slot,
  itemSize?: string,
) {
  if (
    itemSize?.trim() ||
    /\b(?:size[sd]?\s+(?:[a-z]?\d|xx?[sl]|[sml]\b|small|medium|large)|(?:W\s*)?\d{2}\s*[x×/]\s*(?:L\s*)?\d{2}|W\d{2}\b|\d{1,2}(?:\.5)?\s*(?:wide|[DE]{1,3})\b|(?:XXL|XL|XS|XXS)\b)/i.test(
      query,
    )
  )
    return [];
  return relevantSizing(p, category ?? suggestedRole(query), query);
}
export function fitContext(p: Sizing) {
  const entries = Object.entries(p.sizes);
  if (
    !entries.length &&
    !Object.keys(p.measurements).length &&
    !p.other.length &&
    !p.notes
  )
    return undefined;
  return {
    clothingSystem: p.clothingSystem,
    shoeSystem: p.shoeSystem,
    retailSizes: Object.fromEntries(
      entries.map(([k, v]) => [sizeLabels[k], v]),
    ),
    bodyMeasurements: Object.fromEntries(
      Object.entries(p.measurements).map(([k, v]) => [
        bodyFields[k as keyof typeof bodyFields],
        displayMeasure(v, p.unit) + " " + p.unit,
      ]),
    ),
    other: p.other,
    fitPreferences: p.notes,
  };
}
