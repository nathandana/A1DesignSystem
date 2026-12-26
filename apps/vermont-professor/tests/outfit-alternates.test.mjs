import assert from "node:assert/strict";
import test from "node:test";
import {
  garmentAlternates,
  replacementChoices,
} from "../lib/outfit-alternates.ts";
import { applyAlternateItems } from "../lib/alternate-swaps.ts";

const owner = crypto.randomUUID();
const item = (name, category, rating = 3) => ({
  id: crypto.randomUUID(),
  name,
  category,
  rating,
  color: "",
  available: true,
  catalog_state: "wardrobe",
});
const shirt = item("Oxford shirt", "top"),
  pants = item("Chinos", "bottom"),
  boots = item("Boots", "shoes");
const basics = [shirt, pants, boots];
const outfit = basics.map((g) => ({ garment_id: g.id, category: g.category }));
const ids = basics.map((g) => g.id);
const options = (g, wardrobe = basics) =>
  garmentAlternates(g, replacementChoices(g, wardrobe, ids));

test("each position offers two or three same-category alternatives and favors available owned pieces", () => {
  const belt = item("Brown belt", "accessory"),
    better = item("Woven belt", "accessory", 5),
    spare = item("Black belt", "accessory", 4);
  const watch = item("Gold watch", "accessory", 5),
    socks = item("Wool socks", "accessory", 5);
  const ranked = replacementChoices(
    belt,
    [
      watch,
      socks,
      belt,
      spare,
      better,
      pants,
      { ...item("Red belt", "accessory", 5), available: false },
    ],
    [belt.id],
  );
  assert.deepEqual(
    garmentAlternates(belt, ranked).map((c) => c.name),
    ["Woven belt", "Black belt", "Gold watch"],
  );
  for (const g of basics) {
    const choices = options(g);
    assert.equal(choices.length, 2);
    assert.ok(choices.every((c) => !c.garment && c.category === g.category));
    assert.notEqual(choices[0].value, choices[1].value);
  }
});

test("applying selected owned and proposed swaps preserves all other positions and saves only selected proposals", () => {
  const jeans = item("Jeans", "bottom"),
    catalog = [...basics, jeans];
  const shoe = options(boots, catalog)[0];
  const swaps = [
    { from: pants.id, to: jeans.id },
    { from: boots.id, to: shoe.value },
  ];
  const saved = applyAlternateItems(owner, outfit, catalog, swaps);
  assert.deepEqual(
    saved.proposals.map((p) => p.name),
    [shoe.name],
  );
  assert.deepEqual(saved.ids, [shirt.id, jeans.id, saved.proposals[0].id]);
  assert.deepEqual(applyAlternateItems(owner, outfit, catalog, swaps), saved);
  const otherOwner = applyAlternateItems(
    crypto.randomUUID(),
    outfit,
    catalog,
    swaps,
  );
  assert.notEqual(otherOwner.proposals[0].id, saved.proposals[0].id);
  assert.throws(() =>
    applyAlternateItems(
      owner,
      outfit,
      [...basics, { ...jeans, available: false }],
      swaps,
    ),
  );
  assert.throws(() =>
    applyAlternateItems(owner, outfit, catalog, [
      { from: shirt.id, to: jeans.id },
    ]),
  );
  assert.throws(() =>
    applyAlternateItems(owner, outfit, catalog, [
      { from: pants.id, to: shirt.id },
    ]),
  );
  assert.throws(() =>
    applyAlternateItems(owner, outfit, catalog, [
      { from: pants.id, to: "proposed:Invented item" },
    ]),
  );
});

test("two layers can be replaced separately and cannot share the same replacement", () => {
  const sweater = item("Navy sweater", "top"),
    tee = item("Red tee", "top");
  const layered = [
    ...outfit,
    { garment_id: sweater.id, category: sweater.category },
  ];
  const catalog = [...basics, sweater, tee];
  assert.deepEqual(
    applyAlternateItems(owner, layered, catalog, [
      { from: sweater.id, to: tee.id },
    ]).ids,
    [...ids, tee.id],
  );
  assert.throws(
    () =>
      applyAlternateItems(owner, layered, catalog, [
        { from: sweater.id, to: tee.id },
        { from: shirt.id, to: tee.id },
      ]),
    /different item/,
  );
});
