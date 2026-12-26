import type { Slot } from "./wardrobe.ts";

export const sizingSystems = [
  "US",
  "US men's",
  "US women's",
  "US youth",
  "UK",
  "UK men's",
  "UK women's",
  "UK youth",
  "EU",
  "EU youth",
  "JP",
];

function numbers(first: number, last: number, step = 1) {
  return Array.from({ length: Math.floor((last - first) / step) + 1 }, (_, i) =>
    String(first + i * step),
  );
}
const alpha = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "5XL"];
const plus = ["0X", "1X", "2X", "3X", "4X"];
const waist = numbers(24, 60);
const oneSize = "One size";
const baby = [
  "Newborn",
  "0–3 months",
  "3–6 months",
  "6–9 months",
  "9–12 months",
  "12–18 months",
  "18–24 months",
];
const youth = [
  ...baby,
  "2T",
  "3T",
  "4T",
  "5T",
  ...numbers(4, 20),
  ...alpha.slice(1, 6),
];

export function retailSizeOptions(key: string, system = ""): string[] {
  const eu = system.startsWith("EU");
  const uk = system.startsWith("UK");
  const child = system.endsWith("youth");
  const youthSizes = eu
    ? numbers(50, 176, 6)
    : uk
      ? [...baby, ...numbers(2, 16).map((v) => v + " years")]
      : youth;
  const numbered = eu
    ? numbers(30, 64, 2)
    : uk
      ? numbers(4, 36, 2)
      : ["00", ...numbers(0, 32, 2)];
  const apparel = child
    ? youthSizes
    : /\bmen's$/.test(system)
      ? alpha
      : [...alpha, ...plus, ...numbered];
  switch (key) {
    case "clothingSystem":
    case "shoeSystem":
      return sizingSystems;
    case "collar":
      return eu || system === "JP" ? numbers(32, 52) : numbers(12, 23, 0.5);
    case "shirtSleeve":
      return eu || system === "JP"
        ? numbers(60, 95)
        : [...numbers(28, 40), "30/31", "32/33", "34/35", "36/37", "38/39"];
    case "suit":
    case "jacket": {
      if (child) return youthSizes;
      const chest = eu ? numbers(40, 68, 2) : numbers(32, 60, 2);
      return [
        ...new Set([
          ...apparel,
          ...chest.flatMap((n) => [n, n + "S", n + "R", n + "L"]),
        ]),
      ];
    }
    case "pants":
    case "shorts":
      return child ? youthSizes : [...new Set([...apparel, ...waist])];
    case "jeanWaist":
      return waist;
    case "jeanLength":
      return numbers(24, 40);
    case "shoe":
      if (eu) return child ? numbers(16, 40) : numbers(34, 51, 0.5);
      if (system === "JP") return numbers(15, 32, 0.5);
      if (child)
        return uk
          ? numbers(0, 13.5, 0.5)
          : [
              ...numbers(1, 13.5, 0.5).map((n) => n + "C"),
              ...numbers(1, 7, 0.5).map((n) => n + "Y"),
            ];
      return numbers(1, 18, 0.5);
    case "shoeWidth":
      return [
        "Narrow",
        "Medium",
        "Wide",
        "Extra wide",
        "AAA",
        "AA",
        "A",
        "B",
        "C",
        "D",
        "E",
        "EE",
        "EEE",
        "4E",
        "6E",
      ];
    case "sock":
      return [...alpha, "S/M", "M/L", "L/XL", oneSize];
    case "braBand":
      return eu || system === "JP" ? numbers(60, 130, 5) : numbers(26, 56, 2);
    case "braCup":
      return [
        "AA",
        "A",
        "B",
        "C",
        "D",
        "DD",
        "DDD",
        "E",
        "F",
        "FF",
        "G",
        "GG",
        "H",
        "HH",
        "I",
        "J",
        "JJ",
        "K",
      ];
    case "bra":
      return retailSizeOptions("braBand", system).flatMap((band) =>
        retailSizeOptions("braCup", system).map((cup) => band + cup),
      );
    case "belt":
      return [
        ...alpha,
        ...(eu ? numbers(65, 135, 5) : numbers(24, 60, 2)),
        oneSize,
      ];
    case "hat":
      return [
        ...alpha,
        "S/M",
        "L/XL",
        ...(eu
          ? numbers(52, 64)
          : [
              "6 3/4",
              "6 7/8",
              "7",
              "7 1/8",
              "7 1/4",
              "7 3/8",
              "7 1/2",
              "7 5/8",
              "7 3/4",
              "7 7/8",
              "8",
            ]),
        oneSize,
      ];
    case "glove":
      return [...alpha, ...numbers(6, 12, 0.5), oneSize];
    case "ring":
      return eu
        ? numbers(44, 72)
        : uk
          ? Array.from("GHIJKLMNOPQRSTUVWXYZ")
          : numbers(3, 16, 0.5);
    case "youth":
      return youthSizes;
    case "dressShirt":
      return child
        ? youthSizes
        : [...new Set([...apparel, ...retailSizeOptions("collar", system)])];
    case "shirt":
    case "dress":
    case "skirt":
    case "underwear":
      return apparel;
    default:
      return [oneSize, ...alpha];
  }
}

const sizeAliases: Record<string, string> = {
  "extra extra small": "XXS",
  "extra small": "XS",
  small: "S",
  medium: "M",
  large: "L",
  "extra large": "XL",
  "extra extra large": "XXL",
  "2xl": "XXL",
  "one size fits all": oneSize,
};
export function standardSize(value: string, options: string[]) {
  const key = (s: string) =>
    s
      .trim()
      .toLowerCase()
      .replace(/[’']/g, "")
      .replace(/[-–—\s]+/g, " ");
  const entered = key(value);
  return (
    options.find((option) => key(option) === entered) ??
    options.find((option) => option === sizeAliases[entered]) ??
    value.trim()
  );
}

export function garmentSizeField(category?: Slot, subcategory = "") {
  switch (category) {
    case "top":
      return /\b(?:shirt|oxford)\b/i.test(subcategory) ? "dressShirt" : "shirt";
    case "layer":
    case "outerwear":
      return "jacket";
    case "bottom":
      return /skirt/i.test(subcategory) ? "skirt" : "pants";
    case "one_piece":
      return "dress";
    case "shoes":
      return "shoe";
    case "socks":
      return "sock";
    case "underwear":
      return /bra\b/i.test(subcategory) ? "bra" : "underwear";
    case "hat":
      return "hat";
    case "accessory":
      return (
        subcategory.toLowerCase().match(/\b(belt|glove|ring)s?\b/)?.[1] ?? ""
      );
    default:
      return "";
  }
}
