import test from "node:test";
import assert from "node:assert/strict";
import {
  emptyQuiz,
  dimensions,
  readQuiz,
  styleBrief,
  wearerContext,
} from "../lib/style-quiz.ts";
import {
  garmentDetails,
  detailOverrides,
  materialTerms,
} from "../lib/garment-details.ts";
import {
  catalogCategory,
  isOutdoorGarment,
  storageCategory,
} from "../lib/categories.ts";
import { garmentDetailImage, garmentPhotos } from "../lib/garment-photos.ts";
import { angleFrom, angleKey } from "../lib/preview-angles.ts";
import { inventoryRecords } from "../lib/catalog-import.ts";
test("guest quiz round-trips all five scores, age and clothing preferences independently", () => {
  for (const age of ["Open", "Adult", "Child", "Teen"])
    for (const range of [
      "Open",
      "A mix",
      "Menswear",
      "Womenswear",
      "Gender-neutral",
    ])
      for (let score = 1; score <= 5; score++) {
        const q = {
          ...emptyQuiz,
          age,
          range,
          scores: Object.fromEntries(dimensions.map((d) => [d.key, score])),
          brief: "",
        };
        assert.deepEqual(readQuiz(q), q);
        assert.equal(wearerContext(q).ageRange, age);
        assert.match(
          styleBrief(q),
          new RegExp(dimensions[0].labels[score - 1], "i"),
        );
      }
  assert.equal(
    readQuiz({ ...emptyQuiz, scores: { ...emptyQuiz.scores, formality: 6 } }),
    null,
  );
  assert.equal(readQuiz(null), null);
});
test("fiber blends retain their imported composition and wearer overrides survive reimport", () => {
  const g = {
    category: "top",
    name: "Cable sweater",
    source_details: { material: "70% Cotton / 30% Wool", tags: ["Formal"] },
  };
  assert.deepEqual(materialTerms(g.source_details.material), [
    "Cotton",
    "Wool",
  ]);
  assert.equal(garmentDetails(g).subcategory, "Sweater");
  const overrides = detailOverrides(g, {
    ...garmentDetails(g),
    materials: ["Yak", "Wool"],
  });
  assert.deepEqual(
    garmentDetails({
      ...g,
      source_details: { material: "Cotton", wearer: overrides },
    }).materials,
    ["Yak", "Wool"],
  );
  const withoutMaterial = inventoryRecords([
    ["Item ID", "Category", "Original item description", "Status"],
    ["demo", "T-Shirts", "Tee", "Owned"],
  ]);
  assert.ok(!Object.hasOwn(withoutMaterial.records[0].details, "material"));
});
test("outerwear and tailoring remain distinct and older snapshots retain a slot", () => {
  for (const name of ["Field coat", "Down jacket", "Raincoat"])
    assert.equal(catalogCategory({ name, category: "layer" }), "outerwear");
  for (const name of [
    "Suit jacket",
    "Blazer",
    "Sweater jacket",
    "Hoodie",
    "Sport coat",
  ])
    assert.equal(isOutdoorGarment(name), false);
  assert.equal(
    catalogCategory({
      name: "Raincoat",
      category: "layer",
      source_details: { category_override: "layer" },
    }),
    "layer",
  );
  assert.equal(storageCategory("outerwear"), "layer");
});
test("a legacy cover is present once and camera angles are tied to a saved preview", () => {
  assert.equal(
    garmentPhotos({
      photo_path: "abc",
      source_details: { gallery: [{ path: "abc", id: "p", label: "Front" }] },
    }).length,
    1,
  );
  assert.equal(garmentPhotos({ photo_path: "legacy" }).at(0).path, "legacy");
  const sources = {
    photo_url: "cover",
    photo_path: "primary",
    photos: [
      { url: "back", path: "back" },
      { url: "front", path: "primary" },
    ],
    generated_url: "saved",
  };
  assert.equal(garmentDetailImage(sources), "cover");
  assert.equal(garmentDetailImage({ ...sources, photo_url: "" }), "front");
  assert.equal(
    garmentDetailImage({ ...sources, photo_url: "", photos: [] }),
    "saved",
  );
  assert.equal(angleFrom(angleKey("back", "image", "v1")), "back");
  assert.notEqual(
    angleKey("side", "image", "v1"),
    angleKey("side", "image", "v2"),
  );
});
