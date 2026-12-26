import { garmentDetails } from "./garment-details.ts";
import { AppError, field, type Garment } from "./wardrobe.ts";
export type CareRecord = {
  wash: string;
  dry: string;
  label: string;
  notes: string;
  interval_wears: number | null;
  updated_at?: string;
};
export const emptyCare: CareRecord = {
  wash: "",
  dry: "",
  label: "",
  notes: "",
  interval_wears: null,
};
export type WearStats = {
  total: number;
  sinceWash: number;
  lastWorn: string | null;
  lastWashed: string | null;
  recentDays: string[];
};
export type GarmentCareData = {
  record: CareRecord;
  stats: WearStats;
  tags: { id: string; url: string }[];
  today: string;
};
export function careFields(raw: Partial<CareRecord>): CareRecord {
  if (!raw || typeof raw !== "object" || Array.isArray(raw))
    throw new AppError(400, "Check the garment care details.");
  const interval = raw.interval_wears ?? null;
  if (
    interval !== null &&
    (!Number.isInteger(interval) || interval < 1 || interval > 100)
  )
    throw new AppError(
      400,
      "Choose a cleaning interval between 1 and 100 wears.",
    );
  return {
    wash: field(raw.wash ?? "", "washing instructions", 1000),
    dry: field(raw.dry ?? "", "drying instructions", 1000),
    label: field(raw.label ?? "", "tag instructions", 1600),
    notes: field(raw.notes ?? "", "care notes", 1000),
    interval_wears: interval,
  };
}
export function garmentCare(
  g: Pick<Garment, "name" | "category" | "source_details">,
  record: CareRecord,
) {
  const d = garmentDetails(g),
    materials = d.materials.join(" ").toLowerCase(),
    description = [g.name, d.subcategory].join(" ").toLowerCase();
  let wash = "Check the care label for a washing method.",
    dry = "Follow the drying directions on the care label.";
  let wears = 3;
  if (
    g.category === "shoes" ||
    /leather|suede|fur|waxed/.test(materials + " " + description)
  ) {
    wash =
      "Brush off surface dirt. Use a cleaner made for the finish and test a hidden spot first.";
    dry = "Air-dry away from direct heat.";
    wears = 8;
  } else if (
    /blazer|suit jacket|tailored coat|sport coat/.test(description) ||
    /silk|acetate/.test(materials)
  ) {
    wash =
      "Air between wears. Check the label before wet cleaning and consult a professional cleaner for structured or delicate pieces.";
    dry = "Follow the garment label or cleaner’s instructions.";
    wears = 5;
  } else if (/wool|cashmere|mohair|alpaca|angora/.test(materials)) {
    wash =
      "Air between wears. If the tag allows washing, use a cool wool or hand-wash cycle and wool detergent.";
    dry = "Gently reshape and lay flat to dry.";
    wears = 4;
  } else if (/denim/.test(materials) || /jeans|denim/.test(description)) {
    wash =
      "If the tag permits, turn inside out and wash cold with similar colors.";
    dry = "Hang to air-dry.";
    wears = 8;
  } else if (
    /cotton|linen|hemp|polyester|nylon|acrylic|elastane|viscose|rayon|lyocell/.test(
      materials,
    )
  ) {
    wash =
      "If the tag permits, wash cold on a gentle cycle with similar colors.";
    dry = "Air-dry and reshape while damp.";
  }
  if (
    g.category === "socks" ||
    g.category === "underwear" ||
    /gym|activewear|workout|swimwear/.test(description)
  )
    wears = 1;
  else if (
    g.category === "top" &&
    !/sweater|cardigan/.test(description) &&
    wears === 3
  )
    wears = 2;
  const text = g.source_details?.care?.trim();
  const imported =
    text &&
    !/^(?:unknown|n[/]a|not (?:listed|provided)|unspecified|-)$/i.test(text)
      ? text
      : "";
  const label = record.label.trim() || imported;
  return {
    wash: record.wash || label || wash,
    dry: record.dry || (label ? "" : dry),
    label: label || "",
    source:
      record.wash || record.dry
        ? "Your instructions"
        : record.label
          ? "Reviewed wash tag"
          : imported
            ? "Imported care instructions"
            : materials
              ? "Based on materials"
              : "Based on garment type",
    wears: record.interval_wears ?? wears,
    notes: record.notes,
  };
}
