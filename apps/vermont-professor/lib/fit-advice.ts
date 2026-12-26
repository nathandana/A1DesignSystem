import { field, type Garment } from "./wardrobe.ts";

export type FitAdvice = {
  rating: number | null;
  works: string;
  adjustment: string;
  swapId: string;
  uncertainty: string;
};

const opaqueId = String.raw`(?:[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}|[a-f\d]{32,})`;
const idLabel = String.raw`\b(?:(?:garment|item)\s+)?(?:id|uuid)\s*[:=#]?\s*`;
const reference = String.raw`(?:${idLabel}#?(?:${opaqueId}|\d+)|#?\b${opaqueId})\b`;
// A parenthetical reference annotates a name. A bare reference takes its place.
const itemReferences = new RegExp(
  String.raw`\s*[(\[]\s*(${reference})\s*[)\]]|(${reference})`,
  "gi",
);
const referencePrefix = new RegExp(String.raw`^(?:${idLabel})?#?`, "i");

function fitItemName(name: string) {
  return name.replace(itemReferences, "").trim() || "Wardrobe item";
}

export function fitSwapLink(advice: FitAdvice, garments: Garment[]) {
  const swap = garments.find((g) => g.id === advice.swapId);
  if (!swap) return null;
  const name = fitItemName(swap.name);
  const escaped = name.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&");
  const mention = new RegExp(
    "(?<![\\p{L}\\p{N}])" + escaped + "(?![\\p{L}\\p{N}])",
    "iu",
  ).exec(advice.adjustment);
  return {
    href: "/wardrobe/" + swap.id,
    label: mention?.[0] ?? name,
    index: mention?.index,
  };
}

export function readFitAdvice(
  row: Omit<FitAdvice, "swapId"> & { swapId: unknown },
  available: Garment[],
): FitAdvice {
  if (
    row.rating !== null &&
    (!Number.isInteger(row.rating) || row.rating < 1 || row.rating > 10)
  )
    throw new Error("The fit rating must be an integer from 1 to 10.");
  const byReference = new Map<string, Garment>();
  available.forEach((garment, index) => {
    byReference.set(String(index + 1), garment);
    byReference.set(garment.id.toLowerCase(), garment);
  });
  let swap =
    typeof row.swapId === "number" || typeof row.swapId === "string"
      ? byReference.get(String(row.swapId).toLowerCase())
      : undefined;

  function prose(value: string, identifySwap = false) {
    return value
      .replace(itemReferences, (_, annotation, bare) => {
        const ref = (annotation ?? bare)
          .replace(referencePrefix, "")
          .toLowerCase();
        const item = byReference.get(ref);
        if (identifySwap) swap ??= item;
        if (annotation) return "";
        return item ? fitItemName(item.name) : "that item";
      })
      .trim();
  }

  const adjustment = prose(
    field(row.adjustment, "the adjustment", 1000, true),
    true,
  );
  return {
    rating: row.rating,
    works: prose(field(row.works, "what works", 1000, true)),
    adjustment,
    uncertainty: prose(field(row.uncertainty, "the photo limitations", 800)),
    swapId: swap?.id ?? "",
  };
}
