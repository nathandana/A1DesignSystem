import { AppError, field } from "./wardrobe.ts";
import {
  buyingPreferences,
  newStore,
  preset,
  selectedStores,
  type BuyingPreferences,
  type ShoppingStore,
} from "./store-preferences.ts";

type StoreEdit = {
  action: "add" | "remove" | "clear" | "update";
  name: string;
  kind: string;
  channel: string;
  domain: string;
  location: string;
};
export function applyShoppingRequest(
  current: BuyingPreferences,
  proposal: {
    changedFields: string[];
    condition: string;
    minPrice: string;
    maxPrice: string;
    brands: string[];
    storeActions: StoreEdit[];
  },
) {
  const fields = new Set(proposal.changedFields ?? []);
  const next = { ...current };
  for (const key of ["condition", "minPrice", "maxPrice"] as const)
    if (fields.has(key)) next[key] = proposal[key];
  if (fields.has("brands")) next.brands = proposal.brands;
  let stores = selectedStores(current);
  for (const op of proposal.storeActions ?? []) {
    if (op.action === "clear") {
      stores = [];
      continue;
    }
    const name = field(op.name, "the store name", 100, true);
    const base = newStore(name);
    const existing = stores.find(
      (s) => s.name.toLowerCase() === base.name.toLowerCase(),
    );
    if (op.action === "remove") {
      stores = stores.filter((s) => s !== existing);
      continue;
    }
    if (op.action !== "add" && op.action !== "update")
      throw new AppError(
        502,
        "The shopping assistant returned an unreadable store change.",
      );
    if (op.action === "update" && !existing) continue;
    let store: ShoppingStore = { ...(existing ?? base) };
    if (!preset(name)) {
      if (op.kind === "resale" || op.kind === "new" || op.kind === "both")
        store.kind = op.kind;
      if (
        op.channel === "online" ||
        op.channel === "physical" ||
        op.channel === "both"
      )
        store.channel = op.channel;
      if (op.domain && op.domain !== store.domain)
        store = {
          ...store,
          domain: op.domain,
          checked: false,
          catalogSearch: undefined,
        };
      if (op.location) store.location = op.location;
    }
    if (existing) stores = stores.map((s) => (s === existing ? store : s));
    else stores.push(store);
  }
  return buyingPreferences({
    ...next,
    stores: stores.map((s) => s.name),
    customStores: stores.filter((s) => !preset(s.name)),
  });
}
