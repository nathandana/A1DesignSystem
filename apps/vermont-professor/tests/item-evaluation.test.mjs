import assert from "node:assert/strict";
import test from "node:test";
import { studioAdvice } from "../lib/studio.ts";

const tote = {
  name: "Canvas tote",
  category: "accessory",
  subcategory: "Bag",
  materials: ["Canvas"],
  tags: [],
  brand: "",
  color: "Green",
  size: "",
  condition: "Worn handles",
  fit: "Check the strap drop.",
  note: "",
  advice: "The handles need repair before the bag can carry groceries.",
  purchaseScore: 2,
  identificationConfidence: 95,
  identificationEvidence: "The open top and two long handles suggest a tote.",
};
const photo = new Blob([
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO9Wn0kAAAAASUVORK5CYII=",
    "base64",
  ),
], { type: "image/png" });

function evaluate(reply, inspect = () => {}) {
  return studioAdvice(
    { profile: "", learnedStyle: "" },
    "evaluate",
    "",
    [],
    {},
    photo,
    async (_session, request) => {
      inspect(request.text.format.schema);
      return {
        output: [
          {
            type: "message",
            content: [{ type: "output_text", text: JSON.stringify(reply) }],
          },
        ],
      };
    },
  );
}

test("an item evaluation returns independent purchase and identification estimates with supporting details", async () => {
  const result = await evaluate(tote, ({ required, properties }) => {
    for (const [key, maximum] of [
      ["purchaseScore", 10],
      ["identificationConfidence", 100],
    ]) {
      assert.ok(required.includes(key));
      assert.deepEqual(properties[key], {
        type: "integer",
        minimum: 0,
        maximum,
      });
    }
    assert.ok(required.includes("identificationEvidence"));
  });
  assert.deepEqual(result, tote);
  for (const [purchaseScore, identificationConfidence] of [
    [0, 100],
    [10, 0],
  ]) {
    const reply = { ...tote, purchaseScore, identificationConfidence };
    assert.deepEqual(await evaluate(reply), reply);
  }
});

test("malformed evaluation estimates and missing evidence produce a retryable provider error", async () => {
  for (const [key, value] of [
    ["purchaseScore", -1],
    ["purchaseScore", 11],
    ["purchaseScore", 2.5],
    ["purchaseScore", undefined],
    ["identificationConfidence", -1],
    ["identificationConfidence", 101],
    ["identificationConfidence", "50"],
    ["identificationConfidence", null],
    ["identificationEvidence", ""],
  ]) {
    await assert.rejects(evaluate({ ...tote, [key]: value }), {
      status: 502,
      code: "invalid_advice",
    });
  }
});
