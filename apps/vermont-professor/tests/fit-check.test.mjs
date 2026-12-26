import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { fitSwapLink } from "../lib/fit-advice.ts";
import { studioAdvice } from "../lib/studio.ts";

const shoes = {
  id: randomUUID(),
  name: "Canvas sneakers",
  category: "shoes",
  available: true,
};
const belt = {
  ...shoes,
  id: randomUUID(),
  name: "Woven belt",
  category: "accessory",
};
const stored = { ...belt, id: randomUUID(), available: false };
const wishlist = { ...shoes, id: randomUUID(), catalog_state: "wishlist" };
const wardrobe = [shoes, stored, wishlist, belt];
const advice = {
  rating: 8,
  works: "The colors work together.",
  adjustment: "Try the woven belt for a closer fit.",
  uncertainty: "A side view would help.",
  swapId: 2,
};

function evaluate(reply, catalog = wardrobe, inspect = () => {}) {
  return studioAdvice(
    { profile: "", learnedStyle: "" },
    "fit",
    "",
    catalog,
    {},
    undefined,
    async (_session, request) => {
      const { wardrobe } = JSON.parse(request.input[0].content[0].text);
      inspect(wardrobe, request.text.format.schema);
      const text = JSON.stringify(reply);
      return {
        output: [{ type: "message", content: [{ type: "output_text", text }] }],
      };
    },
  );
}

test("fit check maps a numbered swap to the selected available wardrobe item", async () => {
  const result = await evaluate(advice, wardrobe, (items, schema) => {
    assert.deepEqual(
      items.map(({ id, name }) => [id, name]),
      [
        [1, shoes.name],
        [2, belt.name],
      ],
    );
    assert.deepEqual(schema.properties.rating, {
      type: ["integer", "null"],
      minimum: 1,
      maximum: 10,
    });
    assert.deepEqual(schema.properties.swapId, {
      type: "integer",
      minimum: 0,
      maximum: 2,
    });
  });
  assert.deepEqual(result, { ...advice, swapId: belt.id });
});

test("an inline item ID identifies the swap and stays out of every advice field", async () => {
  const result = await evaluate({
    rating: 7,
    works: `The shape of ${shoes.id} works here.`,
    adjustment: `Try the woven belt (ID: ${belt.id.toUpperCase()}) at your waist.`,
    uncertainty: `Another view would help (ID: ${randomUUID()}).`,
    swapId: 0,
  });
  assert.deepEqual(result, {
    rating: 7,
    works: "The shape of Canvas sneakers works here.",
    adjustment: "Try the woven belt at your waist.",
    uncertainty: "Another view would help.",
    swapId: belt.id,
  });
  assert.deepEqual(fitSwapLink(result, wardrobe), {
    href: "/wardrobe/" + belt.id,
    label: "woven belt",
    index: "Try the ".length,
  });
});

test("a paraphrased recommendation still links by the garment's saved name", async () => {
  const result = await evaluate({
    ...advice,
    adjustment: "Try a tighter weave.",
  });
  assert.deepEqual(fitSwapLink(result, wardrobe), {
    href: "/wardrobe/" + belt.id,
    label: belt.name,
    index: undefined,
  });
  assert.equal(fitSwapLink(result, [shoes]), null);
});

test("unavailable and unknown references produce readable advice without a wardrobe link", async () => {
  for (const id of [stored.id, wishlist.id, randomUUID()]) {
    const result = await evaluate({
      ...advice,
      adjustment: `Move the belt (ID: ${id}) up 2 cm.`,
      swapId: 9,
    });
    assert.deepEqual(result, {
      ...advice,
      adjustment: "Move the belt up 2 cm.",
      swapId: "",
    });
    assert.equal(fitSwapLink(result, wardrobe), null);
  }
  const plain = {
    ...advice,
    adjustment: "Loosen the belt by 2 cm.",
    swapId: 0,
  };
  assert.deepEqual(await evaluate(plain, []), { ...plain, swapId: "" });
});

test("ratings cover the whole scale, allow an obscured view and reject invalid values", async () => {
  for (const rating of [1, 10, null])
    assert.equal((await evaluate({ ...advice, rating })).rating, rating);
  for (const rating of [0, 11, -1, 4.5, "8", undefined])
    await assert.rejects(
      evaluate({ ...advice, rating }),
      (e) => e.code === "invalid_advice",
    );
});
