import test from "node:test";
import assert from "node:assert/strict";
import {
  sizingProfile,
  displayMeasure,
  measurementCm,
  fitContext,
  searchSizing,
} from "../lib/sizing.ts";
import { applyShoppingRequest } from "../lib/store-changes.ts";
import { retailSizeOptions, garmentSizeField } from "../lib/retail-sizes.ts";
import {
  buyingPreferences,
  selectedStores,
  isOnline,
  isPhysical,
  searchWords,
} from "../lib/store-preferences.ts";
import { resolvedStores } from "../lib/store-discovery.ts";
test("retail sizing is scoped to the search and explicit sizes win", () => {
  const p = sizingProfile({
    clothingSystem: "US",
    shoeSystem: "UK",
    sizes: {
      pants: "34",
      jeanLength: "30",
      shoe: "9",
      shoeWidth: "E",
      jacket: "42R",
    },
    measurements: { neck: measurementCm("15.5", "in") },
    other: [{ name: "Boot shaft", value: "12 in" }],
  });
  assert.equal(displayMeasure(p.measurements.neck, "in"), "15.5");
  assert.equal(displayMeasure(p.measurements.neck, "cm"), "39.37");
  assert.deepEqual(searchSizing(p, "find me green corduroy blazers"), [
    "Jacket size 42R",
    "US",
  ]);
  assert.deepEqual(searchSizing(p, "leather boots"), [
    "Shoe size 9",
    "Shoe width E",
    "UK",
  ]);
  assert.deepEqual(searchSizing(p, "Levi's 501 lightwash jeans"), [
    "Jeans inseam size 30",
    "Pant size 34",
    "US",
  ]);
  assert.deepEqual(searchSizing(p, "jeans 36x30"), []);
  assert.deepEqual(searchSizing(p, "running shoes size 8"), []);
  assert.deepEqual(searchSizing(p, "loafers", "shoes", "8"), []);
  assert.equal(fitContext(p).bodyMeasurements["Neck circumference"], "15.5 in");
  assert.equal(fitContext(sizingProfile({})), undefined);
  assert.throws(() => sizingProfile({ measurements: { waist: -1 } }));
});
test("retail presets respect sizing systems, normalize equivalent labels and preserve custom measurements and sizes", () => {
  const p = sizingProfile({
    clothingSystem: "US women’s",
    shoeSystem: "eu",
    sizes: {
      shirt: "Large",
      pants: "00",
      shoe: "38.5",
      shoeWidth: "ee",
      jacket: "Brand 2, petite",
    },
    measurements: { waist: 76.42 },
  });
  assert.equal(p.clothingSystem, "US women's");
  assert.equal(p.shoeSystem, "EU");
  assert.deepEqual(p.sizes, {
    shirt: "L",
    pants: "00",
    shoe: "38.5",
    shoeWidth: "EE",
    jacket: "Brand 2, petite",
  });
  assert.ok(retailSizeOptions("shoe", "EU").includes("38.5"));
  assert.ok(retailSizeOptions("shoe", "US youth").includes("5Y"));
  assert.ok(retailSizeOptions("youth", "US youth").includes("2T"));
  assert.ok(!retailSizeOptions("shoe", "US men's").includes("38.5"));
  assert.equal(sizingProfile({ ...p, shoeSystem: "UK" }).sizes.shoe, "38.5");
  assert.equal(fitContext(p).retailSizes["Shirt size"], "L");
  assert.equal(p.measurements.waist, 76.42);
  assert.equal(garmentSizeField("hat"), "hat");
  assert.equal(garmentSizeField("bottom", "Skirt"), "skirt");
});
test("natural-language deltas preserve untouched choices and distinguish local shops", () => {
  const prefs = buyingPreferences({
    stores: ["Poshmark", "Amazon"],
    minPrice: "20",
    brands: ["Pendleton"],
  });
  const next = applyShoppingRequest(prefs, {
    changedFields: [],
    storeActions: [
      { action: "remove", name: "Amazon" },
      {
        action: "add",
        name: "Goodwill",
        channel: "physical",
        kind: "resale",
        location: "Main Street",
      },
    ],
  });
  assert.deepEqual(next.stores, ["Poshmark", "Goodwill"]);
  assert.deepEqual(next.brands, ["Pendleton"]);
  assert.equal(next.minPrice, "20");
  const goodwill = selectedStores(next)[1];
  assert.equal(isOnline(goodwill), false);
  assert.equal(isPhysical(goodwill), true);
  assert.equal(
    searchWords("find me green corduroy blazers"),
    "green corduroy blazers",
  );
  assert.deepEqual(
    applyShoppingRequest(next, {
      changedFields: [],
      storeActions: [{ action: "clear" }],
    }).stores,
    [],
  );
});
test("native search discovery requires a retrieved same-store search URL", () => {
  const s = {
      name: "Example",
      kind: "both",
      channel: "online",
      domain: "example.com",
    },
    native = "https://example.com/search?q=jeans";
  const r = resolvedStores(
    [s],
    [{ name: s.name, officialUrl: "https://example.com", searchUrl: native }],
    ["https://other.com/search?q=example", native],
  )[0];
  assert.deepEqual(r.catalogSearch, { path: "/search", parameter: "q" });
  assert.equal(
    resolvedStores(
      [{ ...s, domain: "" }],
      [
        {
          name: s.name,
          officialUrl: "https://unsourced.com",
          searchUrl: native,
        },
      ],
      [native],
    )[0].domain,
    "",
  );
});
