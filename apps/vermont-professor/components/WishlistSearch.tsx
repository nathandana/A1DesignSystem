"use client";
import { useId, useEffect, useState } from "react";
import {
  defaultBuying,
  initialStoreKind,
  isOnline,
  isPhysical,
  mapLink,
  selectedStores,
  storeSearchLink,
  storesForKind,
  type BuyingPreferences,
  type StoreKind,
} from "../lib/store-preferences";
import { emptySizing, searchSizing, type Sizing } from "../lib/sizing";
import type { Listing } from "../lib/store-search";
import type { Garment } from "../lib/wardrobe";
import {
  Button,
  ButtonContainer,
  Dialog,
  ErrorNote,
  Heading,
  Link,
  Paragraph,
  SelectField,
  Switch,
  Stack,
  TextField,
  jsonPost,
  useAction,
  type Api,
} from "./ui";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});
export function WishlistSearch({
  item,
  api,
  aiEnabled,
  close,
}: {
  item?: Garment;
  api: Api;
  aiEnabled: boolean;
  close: () => void;
}) {
  const formId = useId();
  const [prefs, setPrefs] = useState<BuyingPreferences | null>(null);
  const [sizing, setSizing] = useState<Sizing>(emptySizing),
    [useSizes, setUseSizes] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState(() => {
    if (!item) return "";
    const name = item.name.toLowerCase();
    const size =
      item.source_details?.size_override || item.source_details?.size;
    return [
      item.brand && !name.includes(item.brand.toLowerCase()) ? item.brand : "",
      item.name,
      size && !name.includes(size.toLowerCase()) ? size : "",
    ]
      .filter(Boolean)
      .join(" ")
      .slice(0, 240);
  });
  const [kind, setKind] = useState<StoreKind>("both");
  const [store, setStore] = useState("");
  const [matches, setMatches] = useState<Listing[] | null>(null);
  const task = useAction();
  useEffect(() => {
    let active = true;
    Promise.all([
      api<BuyingPreferences | null>("style-studio?collection=shopping"),
      api<Sizing>("sizing"),
    ])
      .then(([saved, profile]) => {
        if (!active) return;
        const initial = saved ?? defaultBuying;
        setPrefs(initial);
        setSizing(profile);
        setKind(initialStoreKind(initial.condition, item?.name ?? ""));
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [api, item?.name]);
  const eligible = prefs ? storesForKind(selectedStores(prefs), kind) : [];
  const stores = eligible.filter(isOnline),
    local = eligible.filter(isPhysical);
  const activeStores = store ? stores.filter((s) => s.name === store) : stores;
  const sizes = searchSizing(
    sizing,
    query,
    item?.category,
    item?.source_details?.size_override || item?.source_details?.size,
  );
  const canFind =
    aiEnabled && activeStores.some((s) => s.domain) && Boolean(query.trim());
  return (
    <Dialog
      open
      title="Search stores"
      aria-label="Search stores"
      onClose={close}
      footer={
        <ButtonContainer align="end">
          {" "}
          {prefs && aiEnabled && activeStores.some((s) => s.domain) && (
            <Button
              type="submit"
              form={formId}
              loading={task.pending}
              disabled={!canFind || task.pending}
            >
              Find listings
            </Button>
          )}
          <Button type="button" variant="secondary" onClick={close}>
            Close
          </Button>
        </ButtonContainer>
      }
    >
      <Stack gap={16}>
        {!prefs && !error && (
          <Paragraph role="status">Loading your stores…</Paragraph>
        )}
        <ErrorNote message={error || task.error} />
        {prefs && (
          <>
            <form
              id={formId}
              onSubmit={(event) => {
                event.preventDefault();
                if (!canFind || task.pending) return;
                setMatches(null);
                void task.run(async () => {
                  const result = await api<{ listings: Listing[] }>(
                    "store-search",
                    jsonPost({
                      id: item?.id,
                      query: query.trim(),
                      kind,
                      useSizes,
                      store,
                    }),
                  );
                  setMatches(result.listings);
                });
              }}
            >
              <Stack gap={12}>
                <TextField
                  label="Search for"
                  hint="For example, find me green corduroy blazers or Levi’s 501 lightwash jeans."
                  value={query}
                  maxLength={240}
                  disabled={task.pending}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setMatches(null);
                  }}
                />
                {!!sizes.length && (
                  <Stack gap={4}>
                    <Switch
                      label="Use my saved sizes"
                      checked={useSizes}
                      onChange={(v) => {
                        setUseSizes(v);
                        setMatches(null);
                      }}
                    />
                    <Paragraph size="sm">{sizes.join(" · ")}</Paragraph>
                  </Stack>
                )}
                <SelectField
                  label="Item condition"
                  value={kind}
                  disabled={task.pending}
                  onChange={(e) => {
                    setKind(e.target.value as StoreKind);
                    setStore("");
                    setMatches(null);
                  }}
                >
                  <option value="both">New or resale</option>
                  <option value="resale">Vintage and resale</option>
                  <option value="new">New items</option>
                </SelectField>
                {stores.length > 1 && (
                  <SelectField
                    label="Search in"
                    value={store}
                    disabled={task.pending}
                    onChange={(e) => {
                      setStore(e.target.value);
                      setMatches(null);
                    }}
                  >
                    <option value="">All selected stores</option>
                    {stores.map((s) => (
                      <option key={s.name} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </SelectField>
                )}
                {(prefs.minPrice || prefs.maxPrice) && (
                  <Paragraph size="sm">
                    Budget{" "}
                    {prefs.minPrice && prefs.maxPrice
                      ? usd.format(Number(prefs.minPrice)) +
                        " to " +
                        usd.format(Number(prefs.maxPrice))
                      : prefs.maxPrice
                        ? "up to " + usd.format(Number(prefs.maxPrice))
                        : "from " + usd.format(Number(prefs.minPrice))}
                  </Paragraph>
                )}
              </Stack>
            </form>
            {task.pending && (
              <Paragraph role="status">Looking up listings…</Paragraph>
            )}
            {matches !== null && (
              <Stack gap={8} aria-live="polite">
                <Heading as="h3" size="sm">
                  Matching listings
                </Heading>
                {matches.length ? (
                  <ul>
                    {matches.map((m) => (
                      <li key={m.url}>
                        <Stack gap={0}>
                          <Link
                            href={m.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {m.title}
                          </Link>
                          <Paragraph size="sm">
                            {[
                              m.store,
                              m.priceUsd !== null
                                ? usd.format(m.priceUsd)
                                : "Price on seller’s site",
                              m.condition,
                              m.size,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </Paragraph>
                        </Stack>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Paragraph>
                    No matching product listings were found. Try different terms
                    or open a store search.
                  </Paragraph>
                )}
              </Stack>
            )}
            {!!activeStores.length && query.trim() && (
              <Stack gap={8}>
                <Heading as="h3" size="sm">
                  Search on the web
                </Heading>
                <Stack direction="row" wrap gap={12}>
                  {activeStores.map((s) => (
                    <Link
                      key={s.name}
                      href={storeSearchLink(
                        s,
                        [query.trim(), ...(useSizes ? sizes : [])].join(" "),
                        kind,
                        prefs,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {s.name}
                    </Link>
                  ))}
                </Stack>
              </Stack>
            )}
            {local.length > 0 && (
              <Stack gap={8}>
                <Heading as="h3" size="sm">
                  Stores to visit
                </Heading>
                {local.map((s) => (
                  <Link
                    key={s.name}
                    href={mapLink(s)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {[s.name, s.location].filter(Boolean).join(" · ")}
                  </Link>
                ))}
              </Stack>
            )}
            {!activeStores.length && !local.length && (
              <Paragraph>
                Choose stores for this condition in Shopping preferences.
              </Paragraph>
            )}
            {activeStores.length > 0 &&
              activeStores.every((s) => !s.domain) && (
                <Paragraph>
                  Add a store website in Settings to display its product
                  listings here.
                </Paragraph>
              )}
            <Link href="/settings/shopping-preferences">
              Edit shopping preferences
            </Link>
          </>
        )}
      </Stack>
    </Dialog>
  );
}
