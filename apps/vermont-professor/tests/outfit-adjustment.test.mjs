import assert from "node:assert/strict";
import test from "node:test";
import {
  keepSelectedPieces,
  resolveOutfitOverlaps,
  wornCategory,
} from "../lib/outfit-overlaps.ts";
import {
  referencedDescription,
  explicitOutfitEdit,
  requestedLayerOrder,
  namedOutfitEdit,
  prepareOutfitEdit,
  adjustmentRequest,
  requestedKinds,
} from "../lib/outfit-adjustment.ts";
import {
  applyOutfitChanges,
  chooseRecommendation,
} from "../lib/recommendations.ts";
import { garmentSelection } from "../lib/wardrobe.ts";
import { resolveOutfitPieces } from "../lib/proposed-pieces.ts";
const inventory = [
  ["shirt", "White Oxford shirt", "top", "white"],
  ["green", "Cable-knit sweater", "top", "green"],
  ["red", "Cable-knit sweater in burgundy", "top", "burgundy"],
  ["pants", "Brown trousers", "bottom", "brown"],
  ["boots", "Boots", "shoes", "brown"],
  ["hat", "Wool hat", "hat", "gray"],
  ["socks", "Cotton socks", "socks", "gray"],
].map(([id, name, category, color]) => ({
  id,
  name,
  category,
  color,
  available: true,
  rating: 3,
}));
const ids = ["socks", "shirt", "green", "pants", "boots", "hat"];
test("the stylist can fill around a few selections without swapping, reordering or duplicating them", () => {
  const [shirt, sweater, , pants, boots, hat] = inventory;
  const secondHat = { ...hat, id: "cap", name: "Brown cap" };
  const loafers = { ...boots, id: "loafers", name: "Loafers" };
  const picks = [hat, boots];
  const offered = [shirt, sweater, boots, loafers, pants, secondHat];
  const result = keepSelectedPieces(picks, offered, "For dinner");
  assert.deepEqual(
    result.filter((g) => picks.includes(g)),
    picks,
  );
  assert.deepEqual(
    new Set(result),
    new Set([hat, boots, shirt, sweater, pants]),
  );
  assert.deepEqual(
    keepSelectedPieces([hat, secondHat], [secondHat, shirt, hat], ""),
    [hat, shirt, secondHat],
  );
});
test("a suggestion chooses one pair of shoes and one belt while keeping compatible layers and accessories", () => {
  const extras = [
    ["belt1", "Brown leather belt", "accessory"],
    ["sock2", "Midweight boot socks", "accessory"],
    ["loafers", "Penny loafers", "shoes"],
    ["coat", "Long overcoat", "outerwear"],
    ["blazer", "Tweed blazer", "layer"],
    ["belt2", "Burgundy leather belt", "accessory"],
    ["bag", "Belt bag", "accessory"],
  ].map(([id, name, category]) => ({ id, name, category }));
  const look = [
    ...inventory.filter((g) =>
      ["shirt", "green", "pants", "boots"].includes(g.id),
    ),
    ...extras,
  ];
  assert.equal(wornCategory(extras[1]), "socks");
  const first = resolveOutfitOverlaps(look);
  assert.deepEqual(first.overlaps.sort(), ["belts", "footwear"]);
  assert.deepEqual(
    first.pieces.map((g) => g.id),
    look.map((g) => g.id).filter((id) => !["belt2", "loafers"].includes(id)),
  );
  const changed = resolveOutfitOverlaps(look, "wear the burgundy belt", [
    "loafers",
  ]);
  assert.deepEqual(
    changed.pieces.map((g) => g.id),
    first.pieces.map((g) =>
      g.id === "belt1" ? "belt2" : g.id === "boots" ? "loafers" : g.id,
    ),
  );
  assert.doesNotMatch(changed.explanation, /boots|brown leather belt/i);
});
test("the garment list can include every reference from an outfit description", () => {
  const result = referencedDescription(
    "Wear [[G1]] under [[G2]] with [[G6]].",
    inventory,
  );
  assert.deepEqual(result.ids, ["shirt", "green", "hat"]);
  assert.equal(
    result.description,
    "Wear White Oxford shirt under Cable-knit sweater with Wool hat.",
  );
});
test("explicitly named inner and outer garments keep their requested relative order", () => {
  const wrong = ["socks", "green", "shirt", "pants", "boots", "hat"];
  assert.deepEqual(
    requestedLayerOrder(
      wrong,
      "Add the White Oxford shirt underneath the Cable-knit sweater.",
      inventory,
    ),
    ids,
  );
  assert.deepEqual(
    requestedLayerOrder(
      wrong,
      "Wear the Cable-knit sweater over the White Oxford shirt.",
      inventory,
    ),
    ids,
  );
});
const base = (ids) => ({
  id: "original",
  occasion: "Outdoor lunch",
  explanation: "A shirt under a sweater.",
  vp_outfit_pieces: ids.map((garment_id) => ({
    garment_id,
    category: inventory.find((g) => g.id === garment_id).category,
  })),
});
test("a bare garment request swaps just the sweater in its original position, or corrects the preview if the saved sweater already matches", () => {
  const revised = namedOutfitEdit("Burgundy Sweater", base(ids), inventory);
  const expected = ids.map((id) => (id === "green" ? "red" : id));
  assert.deepEqual(revised.ids, expected);
  assert.deepEqual(
    namedOutfitEdit(
      "Please wear the burgundy sweater",
      base(expected),
      inventory,
    ).ids,
    expected,
  );
  assert.equal(
    namedOutfitEdit(
      "Put the coat on top and change my shoes",
      base(ids),
      inventory,
    ),
    null,
  );
  assert.throws(
    () =>
      namedOutfitEdit("burgundy sweater", base(ids), [
        ...inventory,
        { ...inventory[2], id: "other", name: "Burgundy lambswool sweater" },
      ]),
    /Several garments/,
  );
});
test("keeps the existing pieces when adding several named layers and accessories", () => {
  const initial = ["green", "pants", "boots"];
  const edit = explicitOutfitEdit(
    "Keep every current item. Add the White Oxford shirt under the Cable-knit sweater, and the Wool hat. Also include the Cotton socks.",
    base(initial),
    inventory,
  );
  assert.deepEqual(
    new Set(edit.ids),
    new Set([...initial, "shirt", "hat", "socks"]),
  );
  assert.ok(edit.ids.indexOf("shirt") < edit.ids.indexOf("green"));
  assert.deepEqual(
    explicitOutfitEdit("Tuck in the sweater", base(initial), inventory).ids,
    initial,
  );
  assert.equal(
    explicitOutfitEdit(
      "Add the Wool hat and something waterproof",
      base(initial),
      inventory,
    ),
    null,
  );
});
test("the saved suggestion precedes the exact new request, with every existing piece in dressing order", () => {
  const { input } = adjustmentRequest(
    base(ids),
    inventory,
    { weekday: "Friday" },
    "Burgundy Sweater",
  );
  const [background, current, last] = input;
  assert.equal(background.role, "user");
  assert.equal(current.role, "assistant");
  assert.deepEqual(last, { role: "user", content: "Burgundy Sweater" });
  const { currentOutfit } = JSON.parse(current.content);
  assert.equal(currentOutfit.explanation, base(ids).explanation);
  assert.deepEqual(
    currentOutfit.pieces.map((p) => p.name),
    ids.map((id) => inventory.find((g) => g.id === id).name),
  );
  assert.equal(currentOutfit.pieces[2].color, "green");
  assert.deepEqual(
    [...requestedKinds("Only change the green sweater to burgundy", inventory)],
    ["green", "red"],
  );
});
test("stylist removals, moves and swaps target only the saved outfit, while additions can use new pieces", () => {
  const { text } = adjustmentRequest(
    base(ids),
    inventory,
    {},
    "Change a layer",
  );
  const edits = text.format.schema.properties.changes.items.anyOf;
  const targetFor = (action) =>
    edits.find((edit) => edit.properties.action.enum.includes(action))
      .properties.garment_id;
  const selectedRefs = ["G7", "G1", "G2", "G4", "G5", "G6"];
  for (const action of ["remove", "move", "replace"]) {
    assert.deepEqual(targetFor(action).enum, selectedRefs);
  }
  assert.deepEqual(targetFor("add"), { type: "string" });
});

test("editing a saved outfit drops stale pieces, preserves proposed layers and validates new selections", () => {
  const original = base(ids);
  original.vp_outfit_pieces.push({ garment_id: "gone", category: "accessory" });
  const stock = inventory.map((g) =>
    g.id === "hat"
      ? { ...g, available: false, catalog_state: "deleted" }
      : g.id === "green"
        ? { ...g, available: false, catalog_state: "wishlist" }
        : g,
  );
  const edit = prepareOutfitEdit(original, stock);
  assert.deepEqual([...edit.omitted], ["hat", "gone"]);
  const expected = ids.filter((id) => id !== "hat");
  assert.deepEqual(
    edit.outfit.vp_outfit_pieces.map((p) => p.garment_id),
    expected,
  );
  assert.deepEqual(
    garmentSelection([...ids, "gone"], edit.catalog, edit.omitted),
    expected,
  );
  assert.equal(original.vp_outfit_pieces.at(-1).garment_id, "gone");
  assert.equal(stock.find((g) => g.id === "green").available, false);
  const request = adjustmentRequest(
    edit.outfit,
    edit.catalog,
    {},
    "Change my sweater",
  );
  assert.ok(
    !JSON.parse(request.input[1].content).currentOutfit.pieces.some(
      (p) => p.name === "Wool hat",
    ),
  );
  assert.throws(
    () =>
      garmentSelection([...expected, "unknown"], edit.catalog, edit.omitted),
    { code: "unavailable_garment" },
  );
  assert.throws(() => garmentSelection(["hat"], stock), /Wool hat was removed/);
});
test("repair an unavailable essential after applying the requested changes, with owned or proposed replacements", () => {
  for (const hasSpare of [true, false]) {
    const stock = inventory.map((g) =>
      g.id === "pants" ? { ...g, available: false } : g,
    );
    if (hasSpare)
      stock.push({
        id: "chinos",
        name: "Olive chinos",
        category: "bottom",
        available: true,
      });
    const edit = prepareOutfitEdit(base(ids), stock);
    const current = edit.outfit.vp_outfit_pieces.map((p) => p.garment_id);
    const resolver = resolveOutfitPieces(
      "wearer",
      edit.catalog,
      [],
      "",
      current,
    );
    const swapped = applyOutfitChanges(
      edit.outfit.vp_outfit_pieces,
      [{ action: "replace", garment_id: "green", replacement_id: "red" }],
      edit.catalog,
      false,
    );
    const selected = garmentSelection(
      resolver.complete(swapped),
      resolver.catalog,
    );
    assert.deepEqual(selected.slice(0, -1), [
      "socks",
      "shirt",
      "red",
      "boots",
      "hat",
    ]);
    assert.equal(
      resolver.catalog.find((g) => g.id === selected.at(-1)).name,
      hasSpare ? "Olive chinos" : "Everyday trousers",
    );
    assert.equal(resolver.selected(selected).length, hasSpare ? 0 : 1);
    assert.throws(
      () => garmentSelection(ids, edit.catalog, edit.omitted),
      /a bottom/,
    );
  }
});
test("replacement keeps the original position and a fresh suggestion prefers a different valid combination", () => {
  const changed = applyOutfitChanges(
    base(ids).vp_outfit_pieces,
    [{ action: "replace", garment_id: "green", replacement_id: "red" }],
    inventory,
  );
  assert.deepEqual(
    changed,
    ids.map((id) => (id === "green" ? "red" : id)),
  );
  const choices = [
    { ids, explanation: "First" },
    { ids: changed, explanation: "Second" },
  ];
  assert.deepEqual(
    chooseRecommendation(choices, inventory, [], () => 0, ids).ids,
    changed,
  );
  assert.deepEqual(
    chooseRecommendation([choices[0]], inventory, [], () => 0, ids).ids,
    ids,
  );
});

test("removing an absent piece preserves the selected one and allows the remaining edits", () => {
  const initial = ["shirt", "green", "pants", "boots"];
  const pieces = base(initial).vp_outfit_pieces;
  const remove = (garment_id) => ({ action: "remove", garment_id });
  assert.deepEqual(
    applyOutfitChanges(pieces, [remove("red")], inventory),
    initial,
  );
  assert.deepEqual(
    applyOutfitChanges(
      pieces,
      [
        remove("red"),
        { action: "replace", garment_id: "green", replacement_id: "red" },
        remove("green"),
      ],
      inventory,
    ),
    ["shirt", "red", "pants", "boots"],
  );
  assert.throws(
    () => applyOutfitChanges(pieces, [remove("unknown")], inventory),
    { code: "piece_not_selected" },
  );
});

test("checkbox targets constrain the model and preserve every other piece and layer position", () => {
  const base = {
    occasion: "Lunch",
    explanation: "",
    vp_outfit_pieces: ids.map((garment_id) => ({
      garment_id,
      category: inventory.find((g) => g.id === garment_id).category,
    })),
  };
  const request = adjustmentRequest(base, inventory, {}, "Make it warmer.", [
    "green",
    "boots",
  ]);
  assert.deepEqual(JSON.parse(request.input.at(-1).content).piecesToReplace, [
    "G2",
    "G5",
  ]);
  assert.deepEqual(
    request.text.format.schema.properties.replacements.required,
    ["G2", "G5"],
  );
  const pieces = resolveOutfitPieces(
    "test",
    inventory,
    [{ ref: "P1", name: "Leather loafers", category: "shoes", color: "black" }],
    "",
    ids,
  );
  const swapped = pieces.swapSelected(
    new Map([
      ["green", "G3"],
      ["boots", "P1"],
    ]),
    "Lunch",
  );
  const loafers = pieces.selected(swapped.ids)[0];
  assert.equal(loafers.name, "Leather loafers");
  assert.deepEqual(swapped.ids, [
    "socks",
    "shirt",
    "red",
    "pants",
    loafers.id,
    "hat",
  ]);
  assert.match(swapped.explanation, /Leather loafers/);
  const wrong = pieces.swapSelected(
    new Map([
      ["green", "G2"],
      ["boots", "G1"],
    ]),
    "Lunch",
  );
  assert.deepEqual(wrong.ids.slice(0, 4), ["socks", "shirt", "red", "pants"]);
  assert.ok(!wrong.ids.includes("boots"));
  assert.equal(new Set(wrong.ids).size, ids.length);
  assert.equal(wrong.ids.at(-1), "hat");
});
