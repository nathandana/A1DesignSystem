import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, readFile, writeFile, rm, access } from "node:fs/promises";
import path from "node:path";
import { homedir, tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const run = promisify(execFile);
const app = fileURLToPath(new URL("../", import.meta.url));
const base = path.join(
  homedir(),
  "Library",
  "Application Support",
  "Vermont Professor",
);
const runner = path.join(base, "report-runtime", "report-monitor.mjs");
const reportId = crypto.randomUUID();
const folder = path.join(base, "reports", reportId);
const work = path.join(folder, "work");
const db = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: { persistSession: false, autoRefreshToken: false },
  },
);
const checked = (response) => {
  assert.ifError(response.error);
  return response.data;
};
await access(runner);
const directory = await mkdtemp(path.join(tmpdir(), "vp-report-probe-"));
let member;
try {
  // This scenario exercises triage and must never publish a release.
  await writeFile(path.join(directory, "netlify"), "#!/bin/sh\nexit 64\n", {
    mode: 0o700,
  });
  const gitPath = (await run("which", ["git"])).stdout.trim();
  await writeFile(
    path.join(directory, "git"),
    '#!/bin/sh\nif [ "$1" = push ]; then exit 64; fi\nexec "$VP_TEST_GIT" "$@"\n',
    { mode: 0o700 },
  );
  member = checked(
    await db.auth.admin.createUser({
      email: "vp-report-probe-" + crypto.randomUUID() + "@example.com",
      password: crypto.randomUUID() + "A2!",
      email_confirm: true,
    }),
  ).user;
  checked(await db.from("vp_members").insert({ user_id: member.id }));
  checked(
    await db.from("vp_reports").insert({
      id: reportId,
      owner_id: member.id,
      kind: "feature",
      title: "Choosing between two features",
      details:
        "I am still deciding which of two different features I want. I have not described either option or selected one. Please hold this request for my decision.",
      page: "/wardrobe",
    }),
  );
  try {
    await run(process.execPath, [runner], {
      cwd: app,
      env: {
        ...process.env,
        VP_REPORT_APP_ROOT: app,
        VP_REPORT_OWNER: member.id,
        VP_TEST_GIT: gitPath,
        PATH: directory + path.delimiter + process.env.PATH,
      },
      timeout: 9 * 60 * 1000,
    });
  } catch (error) {
    const reason = await readFile(
      path.join(folder, "last-error.log"),
      "utf8",
    ).catch(() => error.message);
    throw new Error("The monitor failed its triage check.\n" + reason);
  }
  const row = checked(
    await db
      .from("vp_reports")
      .select("status,resolution,claim_token")
      .eq("owner_id", member.id)
      .eq("id", reportId)
      .single(),
  );
  assert.equal(row.status, "needs_input");
  assert.ok(row.resolution.trim());
  assert.equal(row.claim_token, null);
  console.log(
    "The installed report monitor claimed a private request, used the coding agent, and saved the missing decision on the request.",
  );
} finally {
  if (member) checked(await db.auth.admin.deleteUser(member.id));
  const checkout = await access(path.join(work, ".git")).then(
    () => true,
    () => false,
  );
  if (checkout)
    await run("git", ["worktree", "remove", "--force", work], { cwd: app });
  await rm(folder, { recursive: true, force: true });
  await rm(directory, { recursive: true, force: true });
}
