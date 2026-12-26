import test from "node:test";
import assert from "node:assert/strict";
import { WorkspaceCache, workspaceKey } from "../lib/workspace-cache.ts";

test("default and explicit Stylist tabs share only the same wearer date and timezone", () => {
  const zone = "America/New_York";
  const am = new Date("2026-12-25T16:59:59Z"),
    pm = new Date("2026-12-25T17:00:00Z"),
    midnight = new Date("2026-12-26T05:00:00Z");
  const key = (path, now) => workspaceKey(path, zone, now);
  assert.equal(key("workspace", am), key("workspace?day=today", am));
  assert.equal(key("workspace", pm), key("workspace?day=tomorrow", pm));
  assert.notEqual(key("workspace", am), key("workspace", pm));
  assert.notEqual(key("workspace", pm), key("workspace", midnight));
  assert.notEqual(
    key("workspace", am),
    workspaceKey("workspace", "America/Los_Angeles", am),
  );
});

test("concurrent visits share the request and an invalidated response cannot refill the cache", async () => {
  const cache = new WorkspaceCache(),
    key = "America/New_York/2026-12-25/2026-12-25";
  let finish,
    calls = 0;
  const load = () => {
    calls++;
    return new Promise((ok) => {
      finish = ok;
    });
  };
  const a = cache.load(key, load),
    b = cache.load(key, load);
  assert.equal(calls, 1);
  cache.clear();
  const fresh = { today: "2026-12-25", day: "2026-12-25", outfit: "updated" };
  await cache.load(key, async () => fresh);
  finish({ ...fresh, outfit: "old" });
  await Promise.all([a, b]);
  assert.deepEqual(cache.read(key).data, fresh);
});
