import assert from "node:assert/strict";
import test from "node:test";
import {
  criticalPath,
  defaultScenario,
  dependencies,
  effectiveTasks,
  milestones,
  phases,
  projectCapacity,
  tasks,
  weekDate,
} from "../src/roadmap-model.mjs";

test("the supplied roadmap retains its full scope and does not fabricate outcomes", () => {
  assert.equal(phases.length, 6);
  assert.equal(tasks.length, 94);
  assert.deepEqual(
    [
      phases.reduce((n, p) => n + p.min, 0),
      phases.reduce((n, p) => n + p.max, 0),
    ],
    [265, 490],
  );
  assert.deepEqual(
    milestones.map((m) => m.week),
    [4, 6, 8, 12, 16, 20, 24],
  );
  assert.equal(new Set(tasks.map((task) => task.id)).size, tasks.length);
  assert.ok(
    dependencies.every(
      (edge) =>
        tasks.some((task) => task.id === edge.from) &&
        tasks.some((task) => task.id === edge.to),
    ),
  );
  assert.ok(
    milestones.every(
      (milestone) =>
        milestone.requiredIds.length > 0 &&
        milestone.requiredIds.every((id) =>
          tasks.some((task) => task.id === id),
        ),
    ),
  );
  assert.ok(
    tasks.every(
      (task) =>
        task.status === "Not reported" &&
        task.progress === null &&
        task.actualEffort === null &&
        !task.owner,
    ),
  );
  assert.equal(criticalPath(tasks), null);
});

test("capacity simulation respects overlapping demand, exclusions, duration and task edits", () => {
  const base = projectCapacity(defaultScenario);
  assert.ok(base.weeks.some((week) => week.demand > week.capacity));
  assert.ok(base.weeks.some((week) => week.conflict && week.conflicts));
  assert.ok(base.projectedWeek > 24);
  const capacity = projectCapacity({ ...defaultScenario, contributors: 10 });
  assert.equal(capacity.projectedWeek, 24);
  assert.notEqual(
    projectCapacity({ ...defaultScenario, researchPercent: 10 }).projectedWeek,
    base.projectedWeek,
  );
  assert.equal(
    projectCapacity({ ...defaultScenario, testingPercent: 0 }).projectedWeek,
    null,
  );
  assert.equal(
    projectCapacity({ ...defaultScenario, contributors: 0 }).projectedWeek,
    null,
  );
  assert.equal(
    projectCapacity({
      ...defaultScenario,
      researchPercent: 80,
      testingPercent: 30,
    }).projectedWeek,
    null,
  );
  const reduced = projectCapacity({
    ...defaultScenario,
    excludedPhases: ["platforms"],
  });
  assert.deepEqual([reduced.min, reduced.max], [220, 390]);
  const later = effectiveTasks({ [tasks[0].id]: { start: 28, end: 30 } });
  const changed = projectCapacity(defaultScenario, later);
  assert.ok(changed.projectedWeek > 24);
  assert.ok(changed.weeks.length >= 30);
  assert.equal(weekDate("", 4), null);
  assert.equal(weekDate("2026-01-01", 4), "2026-01-22");
});

test("critical path is reported only when all included dependency durations are explicitly confirmed", () => {
  const ids = new Set(dependencies.flatMap((edge) => [edge.from, edge.to]));
  const confirmed = tasks.map((task) => ({
    ...task,
    scheduleConfirmed: ids.has(task.id),
    start: 1,
    end: 2,
  }));
  const path = criticalPath(confirmed);
  assert.ok(path.duration >= 4);
  assert.ok(path.ids.length >= 2);
  assert.equal(
    criticalPath(
      confirmed.map((task, i) =>
        i === tasks.findIndex((t) => ids.has(t.id))
          ? { ...task, scheduleConfirmed: false }
          : task,
      ),
    ),
    null,
  );
});

test("dropping or handing off work changes team effort without erasing the original plan", () => {
  const task = tasks.find((item) => item.title === "React code evaluation");
  const baseline = projectCapacity(defaultScenario);
  const dropped = projectCapacity(
    defaultScenario,
    effectiveTasks({ [task.id]: { scope: "Dropped" } }),
  );
  const handedOff = projectCapacity(
    defaultScenario,
    effectiveTasks({ [task.id]: { scope: "Handed off" } }),
  );
  assert.equal(dropped.dropped, 1);
  assert.equal(handedOff.handedOff, 1);
  assert.ok(dropped.min < baseline.min && dropped.max < baseline.max);
  assert.deepEqual([handedOff.min, handedOff.max], [dropped.min, dropped.max]);
  assert.ok(handedOff.handedOffMin > 0 && handedOff.handedOffMax > 0);
  assert.equal(task.scope, "In scope");

  const validation = tasks.filter((item) => item.phaseId === "validation");
  const allDropped = effectiveTasks(
    Object.fromEntries(
      validation.map((item) => [item.id, { scope: "Dropped" }]),
    ),
  );
  const allHandedOff = effectiveTasks(
    Object.fromEntries(
      validation.map((item) => [item.id, { scope: "Handed off" }]),
    ),
  );
  assert.equal(projectCapacity(defaultScenario, allDropped).scheduledWeek, 20);
  assert.equal(
    projectCapacity(defaultScenario, allHandedOff).scheduledWeek,
    24,
  );
  assert.deepEqual(
    [
      projectCapacity(defaultScenario, allDropped).min,
      projectCapacity(defaultScenario, allDropped).max,
    ],
    [225, 420],
  );
  assert.deepEqual(
    [
      projectCapacity(defaultScenario, allHandedOff).min,
      projectCapacity(defaultScenario, allHandedOff).max,
    ],
    [225, 420],
  );

  const confirmed = tasks.map((item) => ({
    ...item,
    scheduleConfirmed: true,
    start: 1,
    end: 2,
  }));
  assert.ok(criticalPath(confirmed));
  assert.equal(
    criticalPath(
      confirmed.map((item) =>
        item.id === task.id ? { ...item, scope: "Dropped" } : item,
      ),
    ),
    null,
  );
});
