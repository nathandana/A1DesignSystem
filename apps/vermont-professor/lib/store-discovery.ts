import type { Session } from "./server.ts";
import { styleModel, listingSearchModel } from "./style-model.ts";
import {
  catalogMethod,
  domainOf,
  isOnline,
  type BuyingPreferences,
  type ShoppingStore,
} from "./store-preferences.ts";
import { searchSourceUrls } from "./store-search.ts";

function publicPage(raw: unknown) {
  try {
    const url = new URL(String(raw));
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      !domainOf(url.origin)
    )
      return null;
    url.hash = "";
    for (const key of [...url.searchParams.keys()])
      if (/^utm_/i.test(key)) url.searchParams.delete(key);
    return url;
  } catch {
    return null;
  }
}
export function resolvedStores(
  stores: ShoppingStore[],
  rows: { name: string; officialUrl: string; searchUrl: string }[],
  sources: string[],
): ShoppingStore[] {
  const pages = sources.map(publicPage).filter((p) => p !== null);
  return stores.map((store) => {
    const row = rows.find(
      (r) => r.name?.toLowerCase() === store.name.toLowerCase(),
    );
    const official = publicPage(row?.officialUrl),
      example = publicPage(row?.searchUrl);
    const found = official && pages.find((p) => p.href === official.href);
    const domain = store.domain || (found && domainOf(found.origin)) || "";
    if (!domain) return { ...store, checked: true };
    const onStore = (p: URL) =>
      p.hostname === domain || p.hostname.endsWith("." + domain);
    const candidates = pages
      .filter(onStore)
      .sort(
        (a, b) =>
          Number(b.href === example?.href) - Number(a.href === example?.href),
      );
    for (const p of candidates)
      for (const [key, value] of p.searchParams) {
        if (
          !value ||
          (!/search|find|^\/(?:s|sch|shop)\b/i.test(p.pathname) &&
            p.pathname !== "/")
        )
          continue;
        const method = catalogMethod({ path: p.pathname, parameter: key });
        if (method)
          return { ...store, domain, checked: true, catalogSearch: method };
      }
    return { ...store, domain, checked: true };
  });
}
export async function discoverStores(
  session: Session,
  prefs: BuyingPreferences,
  request = styleModel,
) {
  const pending = (prefs.customStores ?? []).filter(
    (s) => isOnline(s) && !s.checked,
  );
  if (!pending.length) return { prefs, message: "" };
  if (!process.env.OPENAI_API_KEY)
    return {
      prefs,
      message:
        "Store preferences saved. Online lookup is currently unavailable.",
    };
  let resolved: ShoppingStore[];
  try {
    const domains = pending.map((s) => s.domain).filter(Boolean);
    const result = await request(session, {
      model: listingSearchModel,
      store: false,
      max_tool_calls: 1,
      max_output_tokens: Math.min(4500, 700 + pending.length * 180),
      reasoning: { effort: "low" },
      tools: [
        {
          type: "web_search",
          search_context_size: "low",
          ...(domains.length === pending.length && {
            filters: { allowed_domains: [...new Set(domains)] },
          }),
        },
      ],
      tool_choice: "required",
      include: ["web_search_call.action.sources"],
      instructions:
        "Find the official storefront and, where possible, a real on-site keyword search results URL for each named retailer. Use exact URLs from retrieved sources. Match the actual retailer, not directories, social profiles, marketplaces or similarly named companies. If identity or a search URL cannot be supported, leave the corresponding field empty. Keep each input name exactly. Only public store names and domains are supplied.",
      input: JSON.stringify(
        pending.map(({ name, domain }) => ({ name, domain })),
      ),
      text: {
        format: {
          type: "json_schema",
          name: "official_store_search",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            required: ["stores"],
            properties: {
              stores: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: ["name", "officialUrl", "searchUrl"],
                  properties: {
                    name: { type: "string" },
                    officialUrl: { type: "string" },
                    searchUrl: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
    });
    const output = result.output ?? [];
    const message = output.find((p: { type: string }) => p.type === "message");
    const raw = message?.content?.find(
      (p: { type: string }) => p.type === "output_text",
    )?.text;
    if (result.status !== "completed" || !raw)
      throw Error("The online lookup did not finish.");
    const rows = JSON.parse(raw).stores;
    if (!Array.isArray(rows))
      throw Error("The online lookup returned an incomplete result.");
    resolved = resolvedStores(pending, rows, searchSourceUrls(output));
  } catch (e) {
    return {
      prefs,
      message:
        "Store preferences saved. " +
        (e instanceof Error ? e.message : "Online lookup could not finish."),
    };
  }
  const customStores = (prefs.customStores ?? []).map(
    (s) => resolved.find((r) => r.name === s.name) ?? s,
  );
  return {
    prefs: { ...prefs, customStores },
    message: resolved.some((s) => !s.domain)
      ? "Store preferences saved. A store website still needs verification."
      : "",
  };
}
