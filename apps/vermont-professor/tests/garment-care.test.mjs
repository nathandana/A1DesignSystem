import assert from "node:assert/strict";
import test from "node:test";
import { careFields, emptyCare, garmentCare } from "../lib/garment-care.ts";
const garment = (name, category, material, care = "") => ({
  name,
  category,
  source_details: { material, care },
});
test("care guidance follows labels and custom instructions before material defaults", () => {
  const knit = garment("Blue cardigan", "layer", "Wool");
  assert.match(garmentCare(knit, emptyCare).dry, /flat/);
  const labeled = garment(
    "Silk dress",
    "one_piece",
    "Silk",
    "Professional dry clean only",
  );
  assert.equal(
    garmentCare(labeled, emptyCare).wash,
    "Professional dry clean only",
  );
  assert.ok(!garmentCare(labeled, emptyCare).dry);
  const rules = garmentCare(
    labeled,
    careFields({
      wash: "Take to my cleaner",
      label: "Specialist cleaning only",
      interval_wears: 7,
    }),
  );
  assert.equal(rules.label, "Specialist cleaning only");
  assert.equal(rules.wash, "Take to my cleaner");
  assert.equal(rules.wears, 7);
  assert.match(
    garmentCare(garment("Chukka boots", "shoes", "Suede"), emptyCare).wash,
    /brush/i,
  );
  assert.equal(
    garmentCare(garment("Merino socks", "socks", "Wool"), emptyCare).wears,
    1,
  );
  assert.throws(() => careFields({ interval_wears: 0 }));
  assert.throws(() => careFields(null));
  assert.equal(careFields({ interval_wears: null }).interval_wears, null);
});
