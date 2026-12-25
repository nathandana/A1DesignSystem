import assert from "node:assert/strict";
import test from "node:test";
import {
  applyOutfitChanges,
  wardrobeFallback,
} from "../lib/recommendations.ts";
import { previewDirection } from "../lib/outfit-previews.ts";
import { requestTimeZone } from "../lib/server.ts";
import {
  learnedPreference,
  revisedOccasion,
  weekdayFor,
} from "../lib/stylist.ts";
import { getForecast, searchPlaces } from "../lib/weather.ts";

const garments = [
  ["shirt", "top"],
  ["jeans", "bottom"],
  ["boots", "shoes"],
  ["sneakers", "shoes"],
  ["coat", "layer"],
].map(([id, category]) => ({ id, category, available: true, rating: 4 }));
const base = garments
  .slice(0, 3)
  .map((g) => ({ category: g.category, garment_id: g.id }));
test("piece-level adjustments preserve other garments, including several in one category", () => {
  const stock = [
    ...garments,
    { id: "sweater", category: "top", available: true, rating: 4 },
  ];
  const adjust = (changes) => applyOutfitChanges(base, changes, stock);
  assert.deepEqual(
    adjust([
      { action: "remove", garment_id: "boots" },
      { action: "add", garment_id: "sneakers" },
    ]),
    ["shirt", "jeans", "sneakers"],
  );
  assert.deepEqual(
    adjust([
      { action: "add", garment_id: "sweater", before_id: "jeans" },
      { action: "add", garment_id: "coat" },
    ]),
    ["shirt", "sweater", "jeans", "boots", "coat"],
  );
  for (const changes of [
    [{ action: "remove", garment_id: "shirt" }],
    [{ action: "add", garment_id: "missing" }],

    [{ action: "move", garment_id: "coat" }],
  ])
    assert.throws(() => adjust(changes));
  assert.deepEqual(adjust([{ action: "add", garment_id: "shirt" }]), [
    "shirt",
    "jeans",
    "boots",
  ]);
  assert.deepEqual(adjust([]), ["shirt", "jeans", "boots"]);
});
test("weekday uses the supplied local calendar day and budget fallback considers cold weather", () => {
  assert.equal(weekdayFor("2026-12-25"), "Friday");
  assert.ok(
    wardrobeFallback(garments, "2026-12-25", { lowF: 35 }).ids.includes("coat"),
  );
  assert.ok(
    !wardrobeFallback(garments, "2026-12-25", null).ids.includes("coat"),
  );
});
test("Today follows the wearer's local time zone even when their forecast city is elsewhere", () => {
  const session = {
    timezone: "America/New_York",
    forecastLocation: { timezone: "Europe/London" },
  };
  const traveling = new Request("https://example.test", {
    headers: { "X-Wardrobe-Time-Zone": "Asia/Tokyo" },
  });
  const unattended = new Request("https://example.test");
  assert.equal(requestTimeZone(traveling, session), "Asia/Tokyo");
  assert.equal(requestTimeZone(unattended, session), "America/New_York");
  assert.equal(
    requestTimeZone(unattended, { ...session, timezone: null }),
    "Europe/London",
  );
});
test("portrait direction includes the saved rules and the actual activity", () => {
  const prompt = previewDirection(
    "Show me smiling.\nChoose a setting that fits the activity.",
    "Walking at the botanical garden",
  );
  assert.match(prompt, /Show me smiling/);
  assert.match(prompt, /botanical garden/);
  assert.match(prompt, /fits the activity/);
  assert.doesNotMatch(
    previewDirection(null, "Errands"),
    /Saved image instructions/,
  );
});
test("a one-day edit cannot rewrite saved notes using an old preference", () => {
  const edit = "Just for today, add the wool layer.";
  const preference = "Always wear sneakers on walks.";
  assert.equal(
    learnedPreference(preference, edit, [preference], [preference]),
    null,
  );
  assert.equal(
    learnedPreference(preference, edit, ["add the wool layer"], [preference]),
    null,
  );
  assert.equal(
    learnedPreference("", edit + " " + preference, [], []),
    preference,
  );
  assert.equal(
    learnedPreference(
      preference,
      "Forget my sneaker preference.",
      [],
      [preference],
    ),
    "",
  );
  assert.equal(
    learnedPreference(
      "Keep linen.",
      "I prefer blue. Always use boots.",
      ["I prefer blue"],
      [],
    ),
    "Keep linen.\nI prefer blue.\nAlways use boots.",
  );
});
test("adjustments keep the wearer's actual activity even across later clothing changes", () => {
  const walk = "A long walk in the park.",
    layer = "Add a warm layer.";
  const first = revisedOccasion("Everyday outfit for Friday", walk);
  assert.ok(revisedOccasion(first, layer).endsWith(walk + "\n" + layer));
  assert.equal(
    revisedOccasion("x".repeat(599) + "\n" + walk, layer),
    walk + "\n" + layer,
  );
  assert.equal(revisedOccasion(first, "x".repeat(600)), "x".repeat(600));
});
test("the weather lookup selects the requested date, preserves zero rain and handles outages", async (t) => {
  const location = {
    id: 1,
    label: "Fort Mill",
    latitude: 35,
    longitude: -81,
    timezone: "America/New_York",
  };
  const mock = t.mock.method(globalThis, "fetch", async (url) => {
    const query = new URL(url);
    assert.equal(query.searchParams.get("start_date"), "2026-12-25");
    assert.equal(query.searchParams.get("timezone"), location.timezone);
    return Response.json({
      daily: {
        time: ["2026-12-25"],
        temperature_2m_min: [32],
        temperature_2m_max: [48],
        precipitation_probability_max: [0],
        weather_code: [3],
      },
    });
  });
  assert.deepEqual(await getForecast(location, "2026-12-25"), {
    day: "2026-12-25",
    place: "Fort Mill",
    lowF: 32,
    highF: 48,
    rainChance: 0,
    conditions: "Overcast",
  });
  mock.mock.mockImplementation(async () => new Response(null, { status: 503 }));
  assert.equal(await getForecast(location, "2026-12-25"), null);
  assert.equal(await getForecast(null, "2026-12-25"), null);
});
test("five-digit ZIP searches are scoped to US results and return an editable city", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    const query = new URL(url);
    assert.equal(query.searchParams.get("name"), "29715");
    assert.equal(query.searchParams.get("countryCode"), "US");
    return Response.json({
      results: [
        {
          id: 1,
          name: "Fort Mill",
          admin1: "South Carolina",
          country_code: "US",
          latitude: 35,
          longitude: -81,
          timezone: "America/New_York",
        },
      ],
    });
  });
  assert.equal(
    (await searchPlaces("29715"))[0].label,
    "Fort Mill, South Carolina, US",
  );
});
