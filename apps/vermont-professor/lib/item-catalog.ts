import { createHash } from "node:crypto";
import { subcategories } from "./garment-details.ts";
import { slots, slotLabels, type Slot } from "./wardrobe.ts";
export function catalogName(name: string) {
  return name.normalize("NFKC").toLowerCase().trim().replace(/\s+/g, " ");
}
export function itemId(owner: string, source: string, name: string) {
  const hex = createHash("sha256")
    .update([owner, source, catalogName(name)].join("|"))
    .digest("hex");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    "4" + hex.slice(13, 16),
    "8" + hex.slice(17, 20),
    hex.slice(20, 32),
  ].join("-");
}
export function suggestedItemId(
  owner: string,
  name: string,
  retired: ReadonlySet<string>,
) {
  let id = itemId(owner, "suggested", name);
  while (retired.has(id)) id = itemId(owner, "suggested-after-" + id, name);
  return id;
}
export function suggestedRole(name: string): Slot {
  const text = name.toLowerCase();
  if (
    /\b(jacket|coat|parka|raincoat|shell|windbreaker|cape)\b/.test(text) &&
    !/suit jacket|sweater jacket|sport coat/.test(text)
  )
    return "outerwear";
  const expressions: Partial<Record<Slot, RegExp>> = {
    shoes:
      /\b(shoes?|oxfords?|brogues?|loafers?|sneakers?|boots?|clogs?|sandals?|slippers?|footwear|trainers?)\b/,
    socks: /\b(socks?|hosiery|tights)\b/,
    underwear: /\b(underwear|boxers?|briefs?|bra|undershirts?)\b/,
    hat: /\b(hats?|caps?|beanies?|berets?|fedoras?)\b/,
    bottom: /\b(trousers?|pants|jeans|shorts|skirt|chinos)\b/,
    one_piece: /\b(dress|jumpsuit|overalls|romper)\b/,
    layer: /\b(blazer|cardigan|vest|waistcoat|hoodie|sport coat)\b/,
    top: /\b(shirt|tee|t-shirt|sweater|jumper|blouse|polo|tunic|top|knit)\b/,
    accessory:
      /\b(belts?|ties?|scarves|scarf|wrap|brooch|watches|watch|bags?|gloves?|pin|necklace|earrings?|suspenders|braces|pocket square)\b/,
  };
  for (const [slot, re] of Object.entries(expressions))
    if (re.test(text)) return slot as Slot;
  return (
    slots.find(
      (s) =>
        subcategories[s].some((n) => text === n.toLowerCase()) ||
        text === slotLabels[s].toLowerCase(),
    ) ?? "other"
  );
}
