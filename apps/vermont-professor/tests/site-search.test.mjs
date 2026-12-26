import test from "node:test";
import assert from "node:assert/strict";
import {
  findResults,
  itemResult,
  pageResults,
  planResult,
  wearResult,
} from "../lib/site-search.ts";
import { garmentCondition } from "../lib/garment-condition.ts";

test("app search combines fields, ranks names first and opens matching plans and day details", () => {
  const piece = {
    id: "a",
    name: "Café trousers",
    brand: "Levi’s",
    color: "Olive",
    category: "bottom",
    source_details: { condition: "Good", wearer: { tags: ["smart casual"] } },
  };
  const rows = [
    ...pageResults({ garments: [piece], wears: [], outfit: null }),
    itemResult(piece, "Shopping"),
    wearResult({
      day: "2026-12-11",
      feedback: "Office dinner",
      pieces: [piece],
    }),
    planResult(
      {
        day: "2027-01-14",
        id: "p",
        occasion: "Winter gala",
        ids: ["a"],
        additions: ["Linen tie"],
      },
      new Map([["a", piece.name]]),
    ),
  ];
  assert.deepEqual(
    findResults(rows, "  OLIVE   cafe good casual  ").map((r) => r.href),
    ["/wardrobe/a", "/shopping/a/edit"],
  );
  assert.equal(
    findResults(rows, "dinner trousers")[0].href,
    "/history/2026-12-11",
  );
  assert.equal(findResults(rows, "gala tie")[0].href, "/?tab=future&plan=p");
  assert.equal(findResults(rows, "history")[0].href, "/?tab=history");
  assert.equal(findResults(rows, "///").length, 0);
});
test("condition accepts grades, clearing and a previous value only for the existing garment", () => {
  assert.equal(garmentCondition("Good"), "Good");
  assert.equal(garmentCondition(""), "");
  assert.equal(garmentCondition("Frayed hem", "Frayed hem"), "Frayed hem");
  assert.throws(() => garmentCondition("Frayed hem"), /condition/);
});
