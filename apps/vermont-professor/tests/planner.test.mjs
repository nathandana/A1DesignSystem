import assert from "node:assert/strict";
import test from "node:test";
import { planFields, studioAdvice } from "../lib/studio.ts";

const today = "2030-04-01";
const brief = {
  day: "2030-04-02",
  occasion: "Gallery visit",
  reason: "Comfortable layers for walking.",
  additions: ["Light jacket"],
};
const garments = [
  { id: "shirt", name: "Cotton shirt", category: "top", available: true },
  { id: "coat", name: "Wool coat", category: "outerwear", available: false },
  { id: "jeans", name: "Jeans", category: "bottom", available: true },
  { id: "boots", name: "Ankle boots", category: "shoes", available: true },
  {
    id: "scarf",
    name: "Wool scarf",
    category: "accessory",
    catalog_state: "wishlist",
    available: false,
  },
];

async function suggest(catalog, choose) {
  const row = await studioAdvice(
    { profile: "", learnedStyle: "" },
    "plan",
    brief.occasion,
    catalog,
    { today },
    undefined,
    async (_session, request) => {
      const { wardrobe } = JSON.parse(request.input[0].content[0].text);
      const ids = choose(wardrobe, request.text.format.schema.properties.ids);
      const text = JSON.stringify({ ...brief, ids });
      return {
        output: [{ type: "message", content: [{ type: "output_text", text }] }],
      };
    },
  );
  return planFields(row, catalog, today);
}

test("the planner can select only available wardrobe pieces and keeps their wearing order", async () => {
  const plan = await suggest(garments, (wardrobe, selection) => {
    assert.deepEqual(
      wardrobe.map(({ id, name }) => [id, name]),
      [
        [1, "Cotton shirt"],
        [2, "Jeans"],
        [3, "Ankle boots"],
      ],
    );
    assert.deepEqual(selection.items, {
      type: "integer",
      minimum: 1,
      maximum: 3,
    });
    return [2, 1, 3];
  });
  assert.deepEqual(plan.ids, ["jeans", "shirt", "boots"]);
  assert.deepEqual(plan.additions, brief.additions);
});

test("a stray model choice preserves the other pieces and suggested additions", async () => {
  const plan = await suggest(garments, () => [2, 90, "coat", 1, 2]);
  assert.deepEqual(plan.ids, ["jeans", "shirt"]);
  assert.deepEqual(plan.additions, brief.additions);
});

test("a wardrobe with no available pieces can still produce an additions-only plan", async () => {
  const plan = await suggest([garments[1]], (wardrobe, selection) => {
    assert.deepEqual(wardrobe, []);
    assert.equal(selection.maxItems, 0);
    return [];
  });
  assert.deepEqual(plan.ids, []);
  assert.deepEqual(plan.additions, brief.additions);
});

test("saving rechecks garment IDs against the current wardrobe", () => {
  const draft = { ...brief, ids: ["shirt", "boots"] };
  assert.deepEqual(planFields(draft, garments, today).ids, draft.ids);
  const changed = garments.map((g) =>
    g.id === "boots" ? { ...g, available: false } : g,
  );
  assert.throws(() => planFields(draft, changed, today), { status: 409 });
  for (const id of ["unknown", "scarf", 1])
    assert.throws(() => planFields({ ...draft, ids: [id] }, garments, today), {
      status: 409,
    });
});
