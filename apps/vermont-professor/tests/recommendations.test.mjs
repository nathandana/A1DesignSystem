import assert from "node:assert/strict";
import test from "node:test";
import { chooseRecommendation } from "../lib/recommendations.ts";
import { ratingField } from "../lib/wardrobe.ts";

const garment = (id, category, rating, available = true) => ({
  id,
  category,
  rating,
  available,
});
const garments = [
  garment("favorite", "top", 4.5),
  garment("everyday", "top", 3.5),
  garment("unrated", "top", null),
  garment("neutral", "top", 3),
  garment("occasional", "top", 2),
  garment("laundry", "top", 5, false),
  garment("slacks", "bottom", 4),
  garment("boots", "shoes", 5),
  garment("hat", "hat", null),
];
const outfit = (top, extra = []) => ({
  ids: [top, "slacks", "boots", ...extra],
  explanation: "Wear " + top + ".",
});

function frequency(options, recent = [], draws = 600) {
  const counts = new Map();
  for (let i = 0; i < draws; i++) {
    const choice = chooseRecommendation(
      options,
      garments,
      recent,
      () => (i + 0.5) / draws,
    );
    counts.set(choice.explanation, (counts.get(choice.explanation) || 0) + 1);
  }
  return counts;
}

test("half-star ratings change selection frequency and a lower-rated piece stays eligible", () => {
  assert.deepEqual(
    [...frequency([outfit("favorite"), outfit("everyday")]).values()],
    [400, 200],
  );
  const counts = frequency([
    outfit("favorite"),
    outfit("unrated"),
    outfit("occasional"),
  ]);
  assert.ok(counts.get("Wear favorite.") > counts.get("Wear unrated."));
  assert.ok(counts.get("Wear unrated.") > counts.get("Wear occasional."));
  assert.ok(counts.get("Wear occasional.") > 0);
});
test("unrated is neutral and an extra unrated accessory gives no advantage", () => {
  assert.deepEqual(
    [...frequency([outfit("unrated", ["hat"]), outfit("neutral")]).values()],
    [300, 300],
  );
});
test("recent stylist suggestions gently reduce repeat appearances", () => {
  const recent = Array(4).fill(["favorite", "boots"]);
  assert.deepEqual(
    [...frequency([outfit("favorite"), outfit("everyday")], recent).values()],
    [300, 300],
  );
});
test("reordered duplicates cannot increase the odds and invalid pieces never enter a recommendation", () => {
  const matching = outfit("everyday");
  const options = [
    outfit("laundry"),
    outfit("unknown"),
    { ids: ["boots"], explanation: "Incomplete" },
    { ...matching, explanation: "" },
    matching,
    { ...matching, ids: [...matching.ids].reverse() },
  ];
  assert.deepEqual(chooseRecommendation(options, garments, []), matching);
  assert.deepEqual(
    [...frequency([...options, outfit("favorite")]).values()],
    [200, 400],
  );
  assert.throws(() => chooseRecommendation([outfit("laundry")], garments, []));
});
test("the garment editor accepts all half stars, clears ratings, and rejects malformed scores", () => {
  for (let rating = 1; rating <= 5; rating += 0.5)
    assert.equal(ratingField(String(rating)), rating);
  assert.equal(ratingField(""), null);
  for (const bad of [null, {}, "0", "5.5", "3.25", "3 Favorite", "NaN"])
    assert.throws(() => ratingField(bad));
});
