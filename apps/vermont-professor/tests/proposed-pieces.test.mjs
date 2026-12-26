import test from "node:test";
import assert from "node:assert/strict";
import { resolveOutfitPieces } from "../lib/proposed-pieces.ts";
const owner = "wearer-1",
  g = (id, name, category, extra = {}) => ({
    id,
    name,
    category,
    available: true,
    rating: null,
    color: "",
    ...extra,
  });
const wardrobe = [
  g("a", "Blue shirt", "top", { code: "VP-007" }),
  g("b", "Jeans", "bottom"),
  g("c", "Boots", "shoes"),
];
test("resolves owned names, codes and bracketed refs without adding wishlist entries", () => {
  const r = resolveOutfitPieces(owner, wardrobe, [], "");
  assert.equal(r.resolve("[[g1]]"), "a");
  assert.equal(r.resolve("vp-007"), "a");
  assert.equal(r.resolve("blue shirt"), "a");
  assert.deepEqual(r.selected(["a"]), []);
});
test("a proposal cannot redirect an edit away from a selected wardrobe reference", () => {
  const r = resolveOutfitPieces(
    owner,
    wardrobe,
    [{ ref: "G1", name: "Linen vest", category: "layer", color: "blue" }],
    "",
    ["a", "b", "c"],
  );
  assert.equal(r.resolve("G1", false), "a");
  assert.deepEqual(r.describe("[[G1]]"), {
    ids: ["a"],
    description: "Blue shirt",
  });
});
test("turns unknown additions into named proposals and deduplicates the selected look", () => {
  const r = resolveOutfitPieces(
    owner,
    wardrobe,
    [
      {
        ref: "P1",
        name: "Emerald lapel pin",
        category: "accessory",
        color: "green",
      },
      { ref: "P2", name: "Silk scarf", category: "accessory", color: "blue" },
    ],
    "Add an emerald lapel pin",
  );
  const id = r.resolve("P1");
  assert.equal(
    r.describe("Finish with [[P1]].").description,
    "Finish with Emerald lapel pin.",
  );
  assert.deepEqual(
    r.selected(r.complete(["a", "b", "c", id, id])).map((x) => x.name),
    ["Emerald lapel pin"],
  );
  const missing = resolveOutfitPieces(
    owner,
    wardrobe,
    [],
    "Add an emerald lapel pin",
  );
  assert.equal(
    missing.selected([missing.resolve("G999")])[0].name,
    "emerald lapel pin",
  );
});
test("a sparse wardrobe can support an outfit with proposed essentials", () => {
  const r = resolveOutfitPieces(owner, [wardrobe[0]], [], "");
  const ids = r.complete(["a"]);
  assert.deepEqual(
    r.selected(ids).map((i) => i.category),
    ["bottom", "shoes"],
  );
  const other = resolveOutfitPieces("another wearer", [wardrobe[0]], [], "");
  assert.notEqual(other.complete(["a"])[1], ids[1]);
});
