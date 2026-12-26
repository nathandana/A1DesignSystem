import { AppError, field } from "./wardrobe.ts";

export type StoreKind = "resale" | "new" | "both";
export type StoreChannel = "online" | "physical" | "both";
export type CatalogSearch = { path: string; parameter: string };
export type ShoppingStore = {
  name: string;
  domain: string;
  kind: StoreKind;
  channel?: StoreChannel;
  location?: string;
  catalogSearch?: CatalogSearch;
  checked?: boolean;
};
export const isOnline = (store: ShoppingStore) => store.channel !== "physical";
export const isPhysical = (store: ShoppingStore) =>
  store.channel === "physical" || store.channel === "both";
export function searchWords(text: string) {
  const words = text
    .trim()
    .replace(
      /^(?:(?:please\s+)?(?:(?:can|could) you\s+)?(?:find|show|get)\s+(?:me\s+)?|(?:i(?:’|')?m looking for|look for|search for)\s+)/i,
      "",
    )
    .replace(/[?.!]$/, "")
    .trim();
  return words || text.trim();
}
export function mapLink(store: ShoppingStore) {
  const url = new URL("https://www.google.com/maps/search/");
  url.searchParams.set("api", "1");
  url.searchParams.set(
    "query",
    [store.name, store.location].filter(Boolean).join(" "),
  );
  return url.href;
}
export function catalogMethod(value: unknown): CatalogSearch | undefined {
  const candidate = value as Partial<CatalogSearch> | null;
  if (
    !candidate ||
    typeof candidate.path !== "string" ||
    !/^\/(?!\/)[^?#\\]{0,220}$/.test(candidate.path) ||
    typeof candidate.parameter !== "string" ||
    !/^(q|query|search|s|k|keywords?|searchterm|search_query|searchtext|text|_nkw)$/i.test(
      candidate.parameter,
    )
  )
    return undefined;
  return { path: candidate.path, parameter: candidate.parameter };
}
export type BuyingPreferences = {
  condition: string;
  minPrice: string;
  maxPrice: string;
  brands: string[];
  stores: string[];
  customStores?: ShoppingStore[];
};

export const suggestedStores: ShoppingStore[] = [
  { name: "Poshmark", domain: "poshmark.com", kind: "resale" },
  { name: "eBay", domain: "ebay.com", kind: "resale" },
  { name: "Depop", domain: "depop.com", kind: "resale" },
  { name: "Amazon", domain: "amazon.com", kind: "new" },
];
export const defaultBuying: BuyingPreferences = {
  condition: "Either",
  minPrice: "",
  maxPrice: "",
  brands: [],
  stores: ["Poshmark", "eBay", "Amazon"],
};

export function domainOf(value: string): string {
  if (!value || /\s/.test(value)) return "";
  try {
    const url = new URL(value.includes("://") ? value : "https://" + value);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (
      !["https:", "http:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.port ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(host) ||
      /\.(?:localhost|local|internal)$/.test(host)
    )
      return "";
    return host;
  } catch {
    return "";
  }
}
export function preset(name: string) {
  return suggestedStores.find(
    (s) =>
      s.name.toLowerCase() === name.trim().toLowerCase() ||
      s.domain === domainOf(name.trim()),
  );
}
export function newStore(name: string): ShoppingStore {
  const known = preset(name);
  if (known) return { ...known };
  if (/^goodwill$/i.test(name))
    return {
      name: "Goodwill",
      domain: "",
      kind: "resale",
      channel: "physical",
    };
  if (/^shop\s*goodwill(?:\.com)?$/i.test(name))
    return {
      name: "ShopGoodwill",
      domain: "shopgoodwill.com",
      kind: "resale",
      channel: "online",
    };
  return { name, domain: domainOf(name), kind: "both", channel: "online" };
}
export function selectedStores(prefs: BuyingPreferences): ShoppingStore[] {
  const custom = prefs.customStores ?? [];
  return prefs.stores.map(
    (name) =>
      preset(name) ??
      custom.find((s) => s.name.toLowerCase() === name.toLowerCase()) ??
      newStore(name),
  );
}
export function storesForKind(stores: ShoppingStore[], kind: StoreKind) {
  return stores.filter(
    (store) => kind === "both" || store.kind === "both" || store.kind === kind,
  );
}
export function initialStoreKind(condition: string, item: string): StoreKind {
  if (condition === "New") return "new";
  if (
    condition === "Used" ||
    condition === "Prefer used" ||
    /\b(vintage|secondhand|pre-owned)\b/i.test(item)
  )
    return "resale";
  return "both";
}

export function buyingPreferences(
  raw: Record<string, unknown>,
): BuyingPreferences {
  function amount(v: unknown) {
    if (v === "" || v == null) return "";
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0 || n > 1e7)
      throw new AppError(400, "Enter a price from $0 to $10 million.");
    return String(n);
  }
  function terms(value: unknown) {
    if (!Array.isArray(value)) return [];
    if (value.length > 24)
      throw new AppError(
        400,
        "Choose up to 24 entries per shopping preference.",
      );
    const names = value.map((s) => field(s, "the preference name", 100, true));
    return names.filter(
      (s, i) =>
        names.findIndex((n) => n.toLowerCase() === s.toLowerCase()) === i,
    );
  }
  const minPrice = amount(raw.minPrice),
    maxPrice = amount(raw.maxPrice);
  if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice))
    throw new AppError(
      400,
      "Maximum price must be at least the minimum price.",
    );
  const stores = [
    ...new Set(
      terms(raw.stores ?? defaultBuying.stores).map(
        (name) => preset(name)?.name ?? name,
      ),
    ),
  ];
  const custom = raw.customStores ?? [];
  if (!Array.isArray(custom) || custom.length > 24)
    throw new AppError(400, "Choose up to 24 custom stores.");
  const customStores: ShoppingStore[] = [];
  for (const entry of custom) {
    const name = field(entry?.name, "the custom store name", 100, true);
    if (
      !stores.some((s) => s.toLowerCase() === name.toLowerCase()) ||
      preset(name)
    )
      continue;
    const address = field(entry.domain ?? "", "the store website", 255);
    const domain = domainOf(address || name);
    if (address && !domain)
      throw new AppError(400, "Enter a store domain such as shop.example.com.");
    if (!["resale", "new", "both"].includes(entry.kind))
      throw new AppError(400, "Choose what this store sells.");
    if (customStores.some((s) => s.name.toLowerCase() === name.toLowerCase()))
      throw new AppError(400, "Give each custom store a different name.");
    const channel = entry.channel ?? newStore(name).channel ?? "online";
    if (!["physical", "online", "both"].includes(channel))
      throw new AppError(400, "Choose where you can shop at this store.");
    const location = field(entry.location ?? "", "the store location", 200);
    const catalogSearch =
      domain && channel !== "physical"
        ? catalogMethod(entry.catalogSearch)
        : undefined;
    customStores.push({
      name,
      domain,
      kind: entry.kind,
      channel,
      ...(location && channel !== "online" && { location }),
      ...(catalogSearch && { catalogSearch }),
      ...(entry.checked === true &&
        channel !== "physical" && { checked: true }),
    });
  }
  return {
    condition: ["Used", "New", "Either", "Prefer used"].includes(
      String(raw.condition),
    )
      ? String(raw.condition)
      : "Either",
    minPrice,
    maxPrice,
    brands: terms(raw.brands),
    stores,
    customStores,
  };
}

export function storeSearchLink(
  store: ShoppingStore,
  query: string,
  kind: StoreKind,
  prefs: BuyingPreferences,
): string {
  if (!isOnline(store)) return mapLink(store);
  query = searchWords(query);
  if (store.domain && store.catalogSearch) {
    const url = new URL("https://" + store.domain);
    url.pathname = store.catalogSearch.path;
    url.searchParams.set(store.catalogSearch.parameter, query);
    return url.href;
  }
  let url: URL;
  switch (store.domain) {
    case "ebay.com":
      url = new URL("https://www.ebay.com/sch/i.html");
      url.searchParams.set("_nkw", query);
      if (kind === "resale") url.searchParams.set("LH_ItemCondition", "3000");
      if (prefs.minPrice) url.searchParams.set("_udlo", prefs.minPrice);
      if (prefs.maxPrice) url.searchParams.set("_udhi", prefs.maxPrice);
      break;
    case "poshmark.com":
      url = new URL("https://poshmark.com/search");
      url.searchParams.set("query", query);
      url.searchParams.set("type", "listings");
      break;
    case "depop.com":
      url = new URL("https://www.depop.com/search/");
      url.searchParams.set("q", query);
      break;
    case "amazon.com":
      url = new URL("https://www.amazon.com/s");
      url.searchParams.set("k", query);
      break;
    default:
      url = new URL("https://www.google.com/search");
      url.searchParams.set(
        "q",
        [store.domain ? "site:" + store.domain : store.name, query].join(" "),
      );
  }
  return url.href;
}
