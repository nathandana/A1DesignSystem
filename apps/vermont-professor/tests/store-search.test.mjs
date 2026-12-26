import assert from "node:assert/strict";
import test from "node:test";
import {
  buyingPreferences,
  defaultBuying,
  initialStoreKind,
  selectedStores,
  storeSearchLink,
  storesForKind,
} from "../lib/store-preferences.ts";
import { findListings, sourceListings } from "../lib/store-search.ts";

test("store defaults, explicit removal, legacy names and custom sourcing survive preference edits", () => {
  assert.deepEqual(defaultBuying.stores, ["Poshmark", "eBay", "Amazon"]);
  assert.deepEqual(buyingPreferences({ stores: [] }).stores, []);
  const old = buyingPreferences({
    stores: ["EBAY", "ebay.com", "a shop", "AMAZON", "patagonia.com"],
  });
  assert.deepEqual(old.stores, ["eBay", "a shop", "Amazon", "patagonia.com"]);
  assert.deepEqual(
    selectedStores(old).map((s) => s.domain),
    ["ebay.com", "", "amazon.com", "patagonia.com"],
  );
  const custom = {
    name: "Sample shop",
    domain: "https://www.sample-shop.com/",
    kind: "new",
  };
  const prefs = buyingPreferences({
    stores: ["Poshmark", "Depop", custom.name],
    customStores: [custom],
  });
  assert.deepEqual(storesForKind(selectedStores(prefs), "new"), [
    { ...custom, domain: "sample-shop.com", channel: "online" },
  ]);
  assert.deepEqual(
    storesForKind(selectedStores(prefs), "resale").map((s) => s.name),
    ["Poshmark", "Depop"],
  );
  assert.equal(initialStoreKind("New", "Vintage jacket"), "new");
  assert.equal(initialStoreKind("Either", "Vintage jacket"), "resale");
  assert.throws(() =>
    buyingPreferences({
      stores: ["Shop"],
      customStores: [{ name: "Shop", kind: "both", domain: "not a website" }],
    }),
  );
  assert.throws(() => buyingPreferences({ minPrice: "210", maxPrice: "100" }));
});

test("store links preserve the item query, price ranges, and custom domain or store name", () => {
  const prefs = buyingPreferences({
    stores: [
      "eBay",
      "Poshmark",
      "Depop",
      "Amazon",
      "custom.store",
      "My vintage shop",
    ],
    minPrice: "10",
    maxPrice: "100",
  });
  const links = selectedStores(prefs).map(
    (s) => new URL(storeSearchLink(s, "Wool & silk", "resale", prefs)),
  );
  assert.equal(links[0].searchParams.get("_nkw"), "Wool & silk");
  assert.equal(links[0].searchParams.get("_udhi"), "100");
  assert.equal(links[0].searchParams.get("LH_ItemCondition"), "3000");
  assert.equal(links[1].searchParams.get("query"), "Wool & silk");
  assert.equal(links[2].searchParams.get("q"), "Wool & silk");
  assert.equal(links[3].searchParams.get("k"), "Wool & silk");
  assert.equal(links[4].searchParams.get("q"), "site:custom.store Wool & silk");
  assert.equal(links[5].searchParams.get("q"), "My vintage shop Wool & silk");
});

test("listing results must match a retrieved product URL, condition and saved budget", () => {
  const prefs = buyingPreferences({
    stores: ["eBay", "Poshmark"],
    minPrice: "0",
    maxPrice: "90",
  });
  const urls = [
    "https://www.ebay.com/itm/123456789012",
    "https://poshmark.com/listing/black-jacket",
    "https://poshmark.com/search?query=coat",
    "https://www.ebay.com/itm/123456789013",
    "https://www.ebay.com/itm/123456789014",
    "https://other.store/product/jacket",
  ];
  const row = (url, priceUsd, condition = "Pre-owned") => ({
    title: "Jacket",
    url,
    priceUsd,
    condition,
    size: "M",
  });
  const listings = [
    row(urls[0] + "?utm_source=search", 65),
    row(urls[0], 65),
    row(urls[1], null),
    row(urls[2], 45),
    row(urls[3], 95),
    row(urls[4], 35, "New"),
    row(urls[5], 50),
    row("https://poshmark.com/listing/unsourced", 28),
  ];
  const output = [
    {
      type: "web_search_call",
      action: { sources: urls.map((url) => ({ url })) },
    },
    {
      type: "message",
      content: [{ type: "output_text", text: JSON.stringify({ listings }) }],
    },
  ];
  assert.deepEqual(
    sourceListings(output, selectedStores(prefs), prefs, "resale"),
    [{ ...row(urls[0], 65), store: "eBay" }],
  );
  assert.throws(
    () => sourceListings([], selectedStores(prefs), prefs, "resale"),
    /incomplete result/,
  );
});

test("live search is restricted to eligible selected websites and sends shopping details only", async () => {
  const prefs = buyingPreferences({
    stores: ["Poshmark", "Amazon", "Local store"],
    brands: ["Levi's"],
  });
  const item = {
    brand: "",
    source_details: { target_price: "under $100", notes: "private note" },
  };
  const session = { owner: "private owner", profile: "private profile" };
  let payload;
  const model = async (_session, p) => {
    payload = p;
    return {
      status: "completed",
      output: [
        {
          type: "message",
          content: [{ type: "output_text", text: '{"listings":[]}' }],
        },
      ],
    };
  };
  assert.deepEqual(
    await findListings(session, item, "denim", "new", prefs, "", model),
    { listings: [] },
  );
  assert.deepEqual(payload.tools[0].filters.allowed_domains, ["amazon.com"]);
  assert.equal(payload.max_tool_calls, 1);
  assert.equal(payload.store, false);
  assert.doesNotMatch(payload.input, /private|Local store|Poshmark/);
  assert.deepEqual(JSON.parse(payload.input).preferredBrands, ["Levi's"]);
  await assert.rejects(
    findListings(session, item, "denim", "new", prefs, "Poshmark", model),
    /store choices changed/,
  );
  await assert.rejects(
    findListings(session, item, "denim", "both", prefs, "Local store", model),
    /store with a website/,
  );
});
