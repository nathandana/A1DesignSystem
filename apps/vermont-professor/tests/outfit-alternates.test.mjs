import assert from "node:assert/strict";
import test from "node:test";
import {
  distinctAlternates,
  replacementChoices,
} from "../lib/outfit-alternates.ts";
import { completeAlternates, selectOutfitAlternate } from "../lib/stylist.ts";

const owner = "2bb2e718-8452-4cf6-b291-c36ba8be160e";
const item = (name, category, rating = 3) => ({
  id: crypto.randomUUID(),
  name,
  category,
  rating,
  available: true,
  catalog_state: "wardrobe",
});
const shirt = item("Oxford shirt", "top"),
  pants = item("Chinos", "bottom"),
  boots = item("Boots", "shoes");
const current = [shirt.id, pants.id, boots.id];
const basics = [shirt, pants, boots];
const idsKey = (ids) => [...ids].sort().join(",");

test("alternates exclude the displayed outfit, reordered duplicates, unavailable pieces and overlapping footwear", () => {
  const tee = item("Tee", "top"),
    runner = item("Running shoes", "shoes"),
    jeans = item("Jeans", "bottom");
  const unavailable = { ...item("Shirt in laundry", "top"), available: false };
  const option = (ids) => ({ ids, explanation: "For a walk." });
  const valid = [tee.id, pants.id, boots.id];
  const choices = distinctAlternates(
    [
      option([...current].reverse()),
      option([unavailable.id, pants.id, boots.id]),
      option([...valid, runner.id]),
      option(valid),
      option([...valid].reverse()),
    ],
    [...basics, tee, runner, jeans, unavailable],
    current,
  );
  assert.equal(choices.length, 3);
  assert.deepEqual(choices[0].ids, valid);
  assert.equal(
    new Set([current, ...choices.map((c) => c.ids)].map(idsKey)).size,
    4,
  );
  assert.ok(
    choices.every(
      (c) =>
        !c.ids.includes(unavailable.id) &&
        !(c.ids.includes(boots.id) && c.ids.includes(runner.id)),
    ),
  );
});

test("a small wardrobe can compare two proposed looks and save only the pieces in the chosen one", () => {
  const choices = completeAlternates(
    owner,
    basics,
    current,
    "An ordinary day",
    [],
  );
  assert.equal(choices.length, 2);
  assert.notEqual(idsKey(choices[0].ids), idsKey(choices[1].ids));
  for (const choice of choices) {
    assert.ok(choice.proposals.length > 0);
    const saved = selectOutfitAlternate(owner, basics, choice);
    assert.deepEqual(saved.ids, choice.ids);
    assert.deepEqual(saved.proposals, choice.proposals);
    assert.ok(saved.proposals.every((p) => saved.ids.includes(p.id)));
    assert.throws(() =>
      selectOutfitAlternate(crypto.randomUUID(), basics, choice),
    );
  }
  assert.throws(() =>
    selectOutfitAlternate(owner, basics, {
      ...choices[0],
      ids: [crypto.randomUUID(), ...current],
    }),
  );
});

test("suggested replacements favor the same role, then rating, and exclude unavailable or already worn garments", () => {
  const belt = item("Brown belt", "accessory"),
    better = item("Woven belt", "accessory", 5),
    spare = item("Black belt", "accessory", 4);
  const watch = item("Gold watch", "accessory", 5),
    socks = item("Wool socks", "accessory", 5);
  const options = replacementChoices(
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
    options.map((g) => g.name),
    ["Woven belt", "Black belt", "Gold watch"],
  );
});
