import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";
import { shoppingAdvice, saveShoppingSelection } from "../lib/shopping.ts";

const session = { owner: "member", profile: "", learnedStyle: "" };
const item = (name, category, extra = {}) => ({
  name,
  category,
  color: "",
  brand: "",
  size: "",
  targetPrice: "",
  note: "",
  ...extra,
});
const jacket = item("Packable rain jacket", "outerwear", {
  color: "Yellow",
  size: "M",
  targetPrice: "Under $60",
  note: "A light shell would layer over the cotton pullover.",
});
const bag = item("Canvas tote", "accessory");
const catalog = [
  {
    id: crypto.randomUUID(),
    name: "Cotton pullover",
    category: "top",
    available: true,
  },
  {
    id: crypto.randomUUID(),
    name: "Walking shoes",
    category: "shoes",
    available: false,
    catalog_state: "wardrobe",
  },
  {
    id: crypto.randomUUID(),
    name: "Wool hat",
    category: "hat",
    catalog_state: "wishlist",
    available: false,
  },
  {
    id: crypto.randomUUID(),
    name: bag.name,
    category: bag.category,
    catalog_state: "deleted",
    available: false,
  },
];
function modelReply(items, inspect = () => {}) {
  return async (_session, payload) => {
    assert.equal(payload.store, false);
    const properties = payload.text.format.schema.properties;
    if (properties.changes) {
      assert.equal(properties.items.minItems, 1);
      assert.equal(properties.changes.minItems, 1);
    }
    inspect(JSON.parse(payload.input[0].content[0].text));
    const text = JSON.stringify({
      message: items.length
        ? "Review the pieces below."
        : "What kind of piece would you like?",
      items,
      ...(payload.text.format.schema.properties.changes && {
        changes: [
          {
            pieces: [1, 1],
            suggestion:
              "Roll the sleeves of the cotton pullover to expose the cuffs.",
          },
          { pieces: [2, 37], suggestion: "Invalid reference." },
        ],
      }),
    });
    return {
      output: [{ type: "message", content: [{ type: "output_text", text }] }],
    };
  };
}

test("shopping chat can clarify a request, revise a draft and reuse a wishlist item's identity", async () => {
  const ask = (prompt, previous, reply) =>
    shoppingAdvice(
      session,
      "shopping_chat",
      catalog,
      { prompt, previous },
      undefined,
      reply,
    );
  const initial = "I need something for the rain.";
  const description = "A packable jacket, size M, under $60.";
  const vague = await ask(initial, undefined, modelReply([]));
  assert.deepEqual(vague.items, []);
  const clarification = { prompt: initial, message: vague.message };
  const first = await ask(
    description,
    { messages: [clarification], items: vague.items },
    modelReply([jacket]),
  );
  const next = await ask(
    "Make it green and include the hat on my wishlist.",
    {
      messages: [
        clarification,
        { prompt: description, message: first.message },
      ],
      items: first.items,
    },
    modelReply(
      [{ ...jacket, color: "Green" }, item("Wool hat", "hat")],
      (input) => {
        assert.deepEqual(input.previous.items, [jacket]);
        assert.equal(input.previous.messages[0].prompt, initial);
        assert.match(input.brief, /green/);
      },
    ),
  );
  assert.equal(next.items[0].id, first.items[0].id);
  assert.equal(next.items[0].color, "Green");
  assert.equal(next.items[0].targetPrice, "Under $60");
  assert.equal(next.items[1].id, catalog[2].id);
});

test("wardrobe review uses all owned pieces and shopping preferences and offers distinct new items", async () => {
  const preferences = { condition: "Prefer used" };
  const answer = await shoppingAdvice(
    session,
    "wardrobe_review",
    catalog,
    {},
    preferences,
    modelReply(
      [
        item(" walking   SHOES ", "shoes"),
        item("Wool hat", "hat"),
        jacket,
        { ...jacket, name: jacket.name.toUpperCase() },
        bag,
      ],
      (input) => {
        assert.deepEqual(
          input.wardrobe.map((g) => [g.name, g.available]),
          [
            ["Cotton pullover", true],
            ["Walking shoes", false],
          ],
        );
        assert.deepEqual(input.wishlist, ["Wool hat"]);
        assert.deepEqual(input.buyingPreferences, preferences);
      },
    ),
  );
  assert.equal(answer.wardrobeCount, 2);
  assert.deepEqual(answer.changes, [
    {
      pieces: [{ id: catalog[0].id, name: catalog[0].name }],
      suggestion:
        "Roll the sleeves of the cotton pullover to expose the cuffs.",
    },
  ]);
  assert.deepEqual(
    answer.items.map((i) => i.name),
    [jacket.name, bag.name],
  );
  assert.equal(answer.items[0].note, jacket.note);
  assert.notEqual(answer.items[1].id, catalog[3].id);

  const empty = await shoppingAdvice(
    session,
    "wardrobe_review",
    catalog.slice(2),
    {},
    null,
    () => {
      assert.fail("An empty wardrobe does not need a model request");
    },
  );
  assert.deepEqual(empty.items, []);
  assert.match(empty.message, /add a garment/i);
});

test("saving selected suggestions creates only checked pieces and retries preserve existing catalog and purchase states", async () => {
  const advice = await shoppingAdvice(
    session,
    "wardrobe_review",
    catalog,
    {},
    null,
    modelReply([bag, jacket]),
  );
  const selected = [advice.items[1]];
  const id = selected[0].id;
  const replies = [[{ id }], [], null, [{ id }], [], null, []];
  const calls = [];
  const db = createClient("https://example.invalid", "test-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (url, options) => {
        calls.push({
          method: options.method,
          query: new URL(url).searchParams,
          body: options.body && JSON.parse(options.body),
          headers: new Headers(options.headers),
        });
        assert.ok(replies.length);
        const response = replies.shift();
        return new Response(response && JSON.stringify(response), {
          status: response ? 200 : 204,
        });
      },
    },
  });
  const save = (items) =>
    saveShoppingSelection({ ...session, db }, "wardrobe_review", items, db);
  await assert.rejects(save([]), { status: 400 });
  await assert.rejects(
    save([selected[0], { ...selected[0], category: "invalid" }]),
    { status: 400 },
  );
  assert.equal(calls.length, 0);
  assert.deepEqual(await save(selected), { count: 1 });
  const [row] = calls[0].body;
  assert.equal(calls[0].body.length, 1);
  assert.equal(row.id, id);
  assert.equal(row.owner_id, session.owner);
  assert.equal(row.catalog_state, "wishlist");
  assert.equal(row.available, false);
  assert.ok(row.shopping_at);
  assert.equal(row.category, "layer");
  assert.equal(row.source_details.category_override, "outerwear");
  assert.equal(row.source_details.target_price, jacket.targetPrice);
  assert.equal(row.source_details.size, jacket.size);
  assert.equal(row.note, jacket.note);
  assert.match(calls[0].headers.get("prefer"), /resolution=ignore-duplicates/);

  assert.deepEqual(await save(selected), { count: 1 });
  assert.deepEqual(await save(selected), { count: 0 });
  for (const call of calls.filter((c) => c.method === "PATCH")) {
    assert.deepEqual(Object.keys(call.body), ["shopping_at"]);
    assert.equal(call.query.get("id"), `in.(${id})`);
    assert.equal(call.query.get("owner_id"), "eq." + session.owner);
    assert.equal(call.query.get("catalog_state"), "eq.wishlist");
    assert.equal(call.query.get("shopping_at"), "is.null");
  }
  assert.equal(replies.length, 0);
});

test("wardrobe analysis reaches the last piece of a large catalog and respects the optional focus", async () => {
  const all = Array.from({ length: 1005 }, (_, index) => ({
    ...catalog[0],
    id: crypto.randomUUID(),
    name: "Shirt " + index,
  }));
  const result = await shoppingAdvice(
    session,
    "wardrobe_review",
    all,
    { prompt: "Refresh my office style" },
    undefined,
    modelReply([jacket], (input) => {
      assert.equal(input.wardrobe.length, all.length);
      assert.equal(input.wardrobe.at(-1).id, 1005);
      assert.equal(input.wardrobe.at(-1).name, all.at(-1).name);
      assert.equal(input.brief, "Refresh my office style");
    }),
  );
  assert.equal(result.wardrobeCount, 1005);
});
