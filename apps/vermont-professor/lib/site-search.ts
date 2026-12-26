import { settingsPages } from "./settings-pages.ts";
import { catalogCategory } from "./categories.ts";
import {
  slotLabels,
  type Garment,
  type Workspace,
  type Wear,
  type ChatHistoryLook,
} from "./wardrobe.ts";
import type { Plan } from "./studio.ts";

export type Result = {
  title: string;
  href: string;
  area: string;
  terms?: string;
};
const destinations: Result[] = [
  {
    title: "Today",
    area: "Stylist",
    href: "/?tab=today",
    terms: "daily outfit weather forecast",
  },
  {
    title: "Tomorrow",
    area: "Stylist",
    href: "/?tab=tomorrow",
    terms: "next outfit forecast",
  },
  {
    title: "Future",
    area: "Stylist",
    href: "/?tab=future",
    terms: "outfit planner plan history event",
  },
  {
    title: "Fit check",
    area: "Stylist",
    href: "/?tab=fit-check",
    terms: "evaluate fit photo",
  },
  {
    title: "Wardrobe",
    area: "Page",
    href: "/wardrobe",
    terms: "garments clothes closet",
  },
  {
    title: "Analyze wardrobe",
    area: "Wardrobe",
    href: "/wardrobe?analyze=1",
    terms:
      "stylist review outfit updates style changes suggestions missing pieces",
  },
  { title: "Wishlist", area: "Page", href: "/wishlist", terms: "wish list" },
  {
    title: "Shopping evaluator",
    area: "Shopping",
    href: "/shopping/evaluate",
    terms: "thrift photo item assessment purchase",
  },
  {
    title: "Shopping",
    area: "Wishlist",
    href: "/wishlist?tab=shopping",
    terms: "shopping list stores",
  },
  {
    title: "History",
    area: "Page",
    href: "/?tab=history",
    terms: "recently worn verify outfit",
  },
  { title: "Settings", area: "Page", href: "/settings" },
  {
    title: "My reports",
    area: "Page",
    href: "/reports",
    terms: "bugs feature requests",
  },
  ...Object.entries(settingsPages).map(([slug, title]) => ({
    title,
    area: "Settings",
    href: "/settings/" + slug,
    terms: slug.replaceAll("-", " "),
  })),
];
export function itemResult(
  g: Garment,
  area: "Wardrobe" | "Wishlist" | "Shopping",
): Result {
  const info = g.source_details;
  return {
    area,
    title: g.name,
    href:
      area === "Wardrobe"
        ? "/wardrobe/" + g.id
        : "/" + area.toLowerCase() + "/" + g.id + "/edit",
    terms: [
      g.code,
      g.brand,
      g.color,
      g.note,
      slotLabels[catalogCategory(g)],
      info?.collection?.name,
      info?.subcategory,
      info?.description,
      info?.material,
      info?.condition,
      info?.size,
      info?.tags?.join(" "),
      info?.wearer?.materials?.join(" "),
      info?.wearer?.tags?.join(" "),
    ]
      .filter(Boolean)
      .join(" "),
  };
}
export function wearResult(w: Wear): Result {
  return {
    area: "History",
    title:
      w.day +
      " · " +
      (w.feedback || w.pieces.map((p) => p.name).join(", ") || "Worn outfit"),
    href: "/history/" + w.day,
    terms: [
      ...w.pieces.map((p) => p.name),
      w.review?.changes,
      ...(w.review?.suggested ?? []).map((p) => p.name),
    ].join(" "),
  };
}
export function importedResult(look: ChatHistoryLook): Result {
  return {
    area: "History",
    title: look.day + " · " + look.title,
    href: "/history/" + look.day,
    terms: look.pieces.join(" ") + " " + look.note,
  };
}
export function planResult(
  plan: Plan & { id: string },
  names: Map<string, string>,
): Result {
  return {
    area: "Future",
    title: plan.occasion + " · " + plan.day,
    href: "/?tab=future&plan=" + plan.id,
    terms: [
      plan.reason,
      ...plan.ids.map((id) => names.get(id)),
      ...plan.additions,
    ].join(" "),
  };
}
export function pageResults(data: Workspace): Result[] {
  const results = [
    ...destinations,
    ...data.garments.map((g) => itemResult(g, "Wardrobe")),
    ...data.wears.map(wearResult),
  ];
  const outfit = data.outfit;
  if (outfit) {
    const ids = new Set(outfit.vp_outfit_pieces.map((p) => p.garment_id));
    results.push({
      area: "Stylist",
      title: outfit.occasion || "Suggested outfit",
      href: "/?tab=" + (outfit.day === data.today ? "today" : "tomorrow"),
      terms: [
        outfit.day,
        outfit.explanation,
        ...[...data.garments, ...(data.proposedItems ?? [])]
          .filter((g) => ids.has(g.id))
          .map((g) => g.name),
      ].join(" "),
    });
  }
  return results;
}
function normalize(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
export function findResults(rows: Result[], query: string) {
  const phrase = normalize(query);
  if (!phrase) return [];
  const words = phrase.split(" ");
  const matches = rows
    .flatMap((row) => {
      const title = normalize(row.title);
      const text = title + " " + normalize(row.area + " " + (row.terms ?? ""));
      if (!words.every((word) => text.includes(word))) return [];
      return [
        {
          row,
          rank:
            title === phrase
              ? 0
              : title.startsWith(phrase)
                ? 1
                : title.includes(phrase)
                  ? 2
                  : 3,
        },
      ];
    })
    .sort((a, b) => a.rank - b.rank);
  const found = new Map<string, Result>();
  for (const { row } of matches)
    if (!found.has(row.href)) found.set(row.href, row);
  return [...found.values()];
}
