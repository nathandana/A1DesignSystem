import assert from "node:assert/strict";
import test from "node:test";
import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { verifyAndPushReport } from "../scripts/report-release.mjs";

test("a concurrent release is included and reverified before the monitor publishes its preview", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "professor-release-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const git = (cwd) => async (args) =>
    (await promisify(execFile)("git", ["-c", "user.name=Release Test", "-c", "user.email=test@example.com", ...args], { cwd })).stdout;
  await git(dir)(["init", "--bare", "--initial-branch=release", "remote.git"]);
  for (const name of ["first", "second"])
    await git(dir)(["clone", "remote.git", name]);
  const first = git(path.join(dir, "first"));
  const second = git(path.join(dir, "second"));
  await first(["commit", "--allow-empty", "-m", "Base"]);
  await first(["push", "-u", "origin", "release"]);
  await second(["pull", "origin", "release"]);
  await writeFile(path.join(dir, "first", "fix"), "report fix");
  await first(["add", "fix"]);
  await first(["commit", "-m", "Report fix"]);
  const checked = [];
  const published = await verifyAndPushReport(first, "release", async () => {
    const head = (await first(["rev-parse", "HEAD"])).trim();
    checked.push(head);
    if (checked.length === 1) {
      await writeFile(path.join(dir, "second", "other"), "another release");
      await second(["add", "other"]);
      await second(["commit", "-m", "Concurrent release"]);
      await second(["push", "origin", "release"]);
    }
    return { head };
  });
  assert.equal(checked.length, 2);
  assert.notEqual(checked[0], checked[1]);
  assert.equal(published.head, checked[1]);
  assert.equal((await first(["rev-parse", "origin/release"])).trim(), published.head);
  assert.equal(await first(["show", "HEAD:other"]), "another release");
});

test("a push permission error is returned without retrying", async () => {
  let attempts = 0;
  const denied = Object.assign(new Error("Permission denied"), { stderr: "Permission denied" });
  await assert.rejects(verifyAndPushReport(async ([cmd]) => {
    if (cmd === "push") throw denied;
    return "";
  }, "release", async () => ++attempts), denied);
  assert.equal(attempts, 1);
});
