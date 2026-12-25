import { isOutdoorGarment } from "./categories.ts";
import { AppError } from "./wardrobe.ts";

const catalogCategories = {
  "Outerwear & Tailoring": "layer",
  "Button Shirts & Collared Shirts": "top",
  "T-Shirts": "top",
  "Trousers & Jeans": "bottom",
  Footwear: "shoes",
  Hats: "hat",
  Accessories: "accessory",
  Underwear: "underwear",
  Undergarments: "underwear",
  Socks: "socks",
  Hosiery: "socks",
  "One-piece": "one_piece",
  Dresses: "one_piece",
  Jumpsuits: "one_piece",
  "Base layers": "layer",
  Other: "other",
} as const;

// Google Sheets CSV exports quote commas, line breaks and doubled quotation marks.
export function readInventoryCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [],
    value = "",
    quoted = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') {
        value += '"';
        i++;
      } else quoted = !quoted;
    } else if (ch === "," && !quoted) {
      row.push(value);
      value = "";
    } else if (!quoted && (ch === "\n" || ch === "\r")) {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(value);
      rows.push(row);
      row = [];
      value = "";
    } else value += ch;
  }
  if (quoted)
    throw new AppError(
      400,
      "The inventory CSV contains an unfinished quoted field.",
    );
  if (row.length || value) {
    row.push(value);
    rows.push(row);
  }
  return rows;
}
export function inventoryRecords(rows: unknown[][]) {
  const [head, ...lines] = rows;
  const columns = (head || []).map((v) => String(v).trim().toLowerCase());
  for (const key of [
    "item id",
    "original item description",
    "category",
    "status",
  ])
    if (!columns.includes(key))
      throw new AppError(
        400,
        "The inventory needs the Item ID, Original item description, Category and Status columns.",
      );
  const seen = new Set<string>();
  const records = [];
  let skipped = 0;
  for (const line of lines) {
    if (!line.some((v) => String(v ?? "").trim())) continue;
    const get = (key: string) =>
      String(line[columns.indexOf(key)] ?? "").trim();
    if (get("status").toLowerCase() !== "owned") {
      skipped++;
      continue;
    }
    const code = get("item id"),
      description = get("original item description"),
      group = get("category");
    if (
      !code ||
      code.length > 80 ||
      seen.has(code) ||
      !description ||
      description.length > 1200
    )
      throw new AppError(
        400,
        "Each owned garment needs a unique item ID and a description of up to 1,200 characters.",
      );
    seen.add(code);
    const brand = get("brand");
    if (brand.length > 120)
      throw new AppError(
        400,
        "Shorten the brand for " + code + " to 120 characters.",
      );
    const category = /^(?:socks & underwear|underwear & socks)$/i.test(group)
      ? /sock|hosiery/i.test(description)
        ? "socks"
        : "underwear"
      : group === "Knitwear & Cardigans"
        ? /cardigan|sweater jacket/i.test(description)
          ? "layer"
          : "top"
        : catalogCategories[group as keyof typeof catalogCategories];
    if (!category)
      throw new AppError(
        400,
        "Unrecognized inventory category for " + code + ".",
      );
    const notes = get("notes / fit");
    const details = {
      description,
      group,
      ...(category === "layer" &&
        isOutdoorGarment(description) && { catalog_category: "outerwear" }),
      ...(columns.includes("brand") && { brand }),
      ...(columns.includes("material") && { material: get("material") }),
      ...(columns.includes("subcategory") && {
        subcategory: get("subcategory").slice(0, 100),
      }),
      ...(columns.includes("tags") && {
        tags: get("tags")
          .split(/[,;|]/)
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 24),
      }),
      size: get("size"),
      color: get("color"),
      notes,
      ...(columns.includes("garment affinity") && {
        affinity: get("garment affinity"),
      }),
      affinity_reason: get("affinity reason"),
      care: get("laundry care"),
    };
    records.push({
      code,
      name:
        description.length <= 100
          ? description
          : description.split(/\s[—–]\s/)[0].slice(0, 100),
      category,
      color: details.color.slice(0, 100),
      note: notes.slice(0, 1200),
      available: !/(pending repair|unavailable to wear)/i.test(notes),
      details,
    });
  }
  if (!records.length || records.length > 1000)
    throw new AppError(
      400,
      "Choose an inventory with between 1 and 1,000 owned entries.",
    );
  return { records, skipped };
}
