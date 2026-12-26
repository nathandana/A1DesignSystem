import { subcategories } from "./garment-details.ts";
import { wornCategory } from "./outfit-overlaps.ts";
import { slots, slotLabels, type Slot } from "./wardrobe.ts";
export function suggestedRole(name: string): Slot {
  const text = name.toLowerCase();
  if (wornCategory({ name, category: "accessory" }) === "socks") return "socks";
  if (
    /\b(jackets?|coats?|parkas?|raincoats?|shells?|windbreakers?|capes?)\b/.test(
      text,
    ) &&
    !/suit jacket|sweater jacket|sport coat/.test(text)
  )
    return "outerwear";
  if (/\bdress shirts?\b/.test(text)) return "top";
  const expressions: Partial<Record<Slot, RegExp>> = {
    shoes:
      /\b(shoes?|oxfords?|brogues?|loafers?|sneakers?|boots?|clogs?|sandals?|slippers?|footwear|trainers?)\b/,
    socks: /\b(socks?|hosiery|tights)\b/,
    underwear: /\b(underwear|boxers?|briefs?|bra|undershirts?)\b/,
    hat: /\b(hats?|caps?|beanies?|berets?|fedoras?)\b/,
    bottom:
      /\b(trousers?|pants|jeans|shorts|skirts?|chinos|leggings|joggers|slacks|culottes)\b/,
    one_piece: /\b(dress(?:es)?|jumpsuits?|overalls|rompers?|coveralls)\b/,
    layer: /\b(blazers?|cardigans?|vests?|waistcoats?|hoodies?|sport coats?)\b/,
    top: /\b(shirts?|tees?|t-shirts?|sweaters?|jumpers?|blouses?|polos?|tunics?|tops?|knits?)\b/,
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
