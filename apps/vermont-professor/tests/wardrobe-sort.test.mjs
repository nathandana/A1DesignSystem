import assert from "node:assert/strict";
import test from "node:test";
import { sortWardrobe, wardrobeOrder } from "../lib/wardrobe-sort.ts";

const garments = [
  { id: "b", name: "Shirt 10", rating: 4.5, last_worn: "2026-09-03" },
  { id: "a", name: "Shirt 2", rating: 4.5, last_worn: "2026-12-25" },
  { id: "z", name: "Boots", rating: null, last_worn: null },
  { id: "c", name: "Gloves", rating: 2, last_worn: "2026-09-03" },
];
test("wardrobe sorting handles never-worn and unrated pieces and uses stable ties", () => {
  for (const [order, expected] of Object.entries({
    "worn-asc": "zcba",
    "worn-desc": "acbz",
    "rating-desc": "abcz",
    "rating-asc": "cabz",
    "name-asc": "zcab",
    "name-desc": "bacz",
  }))
    assert.equal(
      sortWardrobe(garments, order)
        .map((g) => g.id)
        .join(""),
      expected,
      order,
    );
  assert.equal(garments[0].id, "b");
  assert.equal(wardrobeOrder("unknown"), "name-asc");
});
