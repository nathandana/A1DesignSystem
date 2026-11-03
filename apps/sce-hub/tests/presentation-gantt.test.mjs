import test from "node:test";
import assert from "node:assert/strict";
import { ganttRange, ganttWeeks } from "../src/presentation-gantt.mjs";

test("Gantt positions inclusive phase windows on a UTC weekly axis", () => {
  const start = "2026-11-02", end = "2027-01-04";
  assert.deepEqual(ganttWeeks(start, end).map(week => week.label), ["Nov 2", "Nov 9", "Nov 16", "Nov 23", "Nov 30", "Dec 7", "Dec 14", "Dec 21", "Dec 28"]);
  const planning = ganttRange(start, end, "2026-11-03", "2026-11-06");
  const foundations = ganttRange(start, end, "2026-11-09", "2026-11-20");
  const pilot = ganttRange(start, end, "2026-11-16", "2026-12-04");
  assert.equal(planning.start, 1 / 63 * 100);
  assert.equal(planning.width, 4 / 63 * 100);
  assert.equal(pilot.width, 19 / 63 * 100);
  assert.ok(foundations.start < pilot.start && foundations.start + foundations.width > pilot.start);
});
