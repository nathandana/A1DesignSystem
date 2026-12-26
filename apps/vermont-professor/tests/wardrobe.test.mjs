import assert from "node:assert/strict";
import test from "node:test";
import {
  dateField,
  garmentSelection,
  missingSlots,
  outfitCalendar,
  wearerDay,
} from "../lib/wardrobe.ts";

const wardrobe = [
  { id: "shirt", category: "top", available: true },
  { id: "trousers", category: "bottom", available: true },
  { id: "boots", category: "shoes", available: true },
  { id: "jacket", category: "layer", available: true },
  { id: "laundry", category: "top", available: false },
];
test("validates owned available IDs, required categories and the optional layer", () => {
  for (const ids of [
    ["shirt", "trousers", "boots"],
    ["shirt", "trousers", "boots", "jacket"],
  ])
    assert.deepEqual(garmentSelection(ids, wardrobe), ids);
  for (const ids of [
    ["unknown", "trousers", "boots"],
    ["laundry", "trousers", "boots"],
    ["shirt", "shirt", "boots"],
    ["shirt", "jacket", "boots"],
    [],
    null,
  ])
    assert.throws(() => garmentSelection(ids, wardrobe));
});
test("identifies exactly which wearable categories are missing", () => {
  assert.deepEqual(missingSlots(wardrobe), []);
  assert.deepEqual(
    missingSlots(wardrobe.filter((g) => g.category !== "shoes")),
    ["shoes"],
  );
});
test("validates local calendar dates without converting them to another time zone", () => {
  assert.equal(dateField("2028-02-29"), "2028-02-29");
  for (const input of [
    "2027-02-29",
    "2026-11-31",
    "2026-13-01",
    "2026-01-01T00:00:00Z",
    null,
  ])
    assert.throws(() => dateField(input));
});
test("the wearer's calendar date follows their time zone across midnight", () => {
  const instant = new Date("2026-12-26T02:30:00Z");
  assert.equal(wearerDay("America/New_York", instant), "2026-12-25");
  assert.equal(wearerDay("Asia/Tokyo", instant), "2026-12-26");
  assert.equal(wearerDay(null, instant), "2026-12-25");
  assert.equal(wearerDay("Unknown/Zone", instant), "2026-12-25");
});

test("the home outfit switches at local noon and becomes today's outfit at midnight", () => {
  const zone = "America/Los_Angeles";
  const calendar = (instant) => outfitCalendar(zone, new Date(instant));
  assert.deepEqual(calendar("2030-12-31T19:59:59.999Z"), {
    today: "2030-12-31",
    day: "2030-12-31",
  });
  assert.deepEqual(calendar("2030-12-31T20:00:00Z"), {
    today: "2030-12-31",
    day: "2031-01-01",
  });
  assert.deepEqual(calendar("2031-01-01T07:59:59.999Z"), {
    today: "2030-12-31",
    day: "2031-01-01",
  });
  assert.deepEqual(calendar("2031-01-01T08:00:00Z"), {
    today: "2031-01-01",
    day: "2031-01-01",
  });
});

test("the outfit follows the next calendar date across leap days and daylight saving changes", () => {
  const instant = new Date("2028-02-28T06:15:00Z");
  assert.deepEqual(outfitCalendar("Asia/Kathmandu", instant), {
    today: "2028-02-28",
    day: "2028-02-29",
  });
  assert.deepEqual(outfitCalendar("UTC", instant), {
    today: "2028-02-28",
    day: "2028-02-28",
  });
  assert.deepEqual(
    outfitCalendar("America/Chicago", new Date("2028-03-12T05:30:00Z")),
    { today: "2028-03-11", day: "2028-03-12" },
  );
});

test("tracks basics, repeated categories and one-piece outfits without a slot ceiling", () => {
  const extra = [
    "underwear",
    "socks",
    "top",
    "layer",
    "layer",
    "accessory",
    "accessory",
    "one_piece",
    "other",
  ].map((category, index) => ({
    id: "extra" + index,
    category,
    available: true,
  }));
  const stock = [...wardrobe, ...extra];
  const ids = ["shirt", "trousers", "boots", ...extra.map((g) => g.id)];
  assert.deepEqual(garmentSelection(ids, stock), ids);
  assert.deepEqual(garmentSelection(["extra7", "boots"], stock), [
    "extra7",
    "boots",
  ]);
  assert.deepEqual(missingSlots([extra[7], wardrobe[2]]), []);
});
