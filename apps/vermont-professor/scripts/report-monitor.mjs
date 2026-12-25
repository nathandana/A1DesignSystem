import { execFile as execFileCallback } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
const exec = promisify(execFileCallback);
const app =
    process.env.VP_REPORT_APP_ROOT ||
    fileURLToPath(new URL("../", import.meta.url)),
  root = path.resolve(app, "../..");
const owner = process.env.VP_REPORT_OWNER;
if (!owner)
  throw Error(
    "Set VP_REPORT_OWNER to the account whose submitted requests are authorized for this monitor.",
  );
const db = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const base = path.join(
    homedir(),
    "Library",
    "Application Support",
    "Vermont Professor",
    "reports",
  ),
  branch = "feature/professor-wardrobe-preview",
  site = "54e9b1b2-3b75-4234-8b2c-c635111fc3c8";
const check = (r) => {
  if (r.error) throw Error(r.error.message);
  return r.data;
};
const lease = crypto.randomUUID(),
  stale = new Date(Date.now() - 60 * 60 * 1000).toISOString();
const filter =
  "status.eq.new,and(status.eq.reviewing,updated_at.lt." + stale + ")";
const [candidate] = check(
  await db
    .from("vp_reports")
    .select("id,kind,title,details,page,status,updated_at")
    .eq("owner_id", owner)
    .or(filter)
    .order("created_at")
    .limit(1),
);
if (!candidate || process.argv.includes("--check")) {
  console.log(candidate ? "One report is ready." : "No pending reports.");
  process.exit(0);
}
const claim = check(
  await db
    .from("vp_reports")
    .update({
      status: "reviewing",
      claim_token: lease,
      updated_at: new Date().toISOString(),
    })
    .eq("owner_id", owner)
    .eq("id", candidate.id)
    .eq("status", candidate.status)
    .eq("updated_at", candidate.updated_at)
    .select("id")
    .maybeSingle(),
);
if (!claim) process.exit(0);
async function update(fields) {
  check(
    await db
      .from("vp_reports")
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq("owner_id", owner)
      .eq("id", candidate.id)
      .eq("claim_token", lease),
  );
}
const heartbeat = setInterval(() => update({}).catch(() => {}), 300000);
const folder = path.join(base, candidate.id),
  work = path.join(folder, "work"),
  workApp = path.join(work, "apps", "vermont-professor");
const cleanEnv = { ...process.env };
for (const k of [
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_ANON_KEY",
  "OPENAI_API_KEY",
  "VP_REPORT_OWNER",
])
  delete cleanEnv[k];
const run = async (program, args, cwd, options = {}) =>
  (
    await exec(program, args, {
      cwd,
      env: cleanEnv,
      timeout: 1200000,
      maxBuffer: 64 * 1024 * 1024,
      ...options,
    })
  ).stdout.trim();
const git = (args, cwd = work) => run("git", args, cwd);
const allowed = (file) =>
  file.startsWith("apps/vermont-professor/") ||
  /^packages\/react\/ai\/vermont-professor(?:-roadmap|-todo)?\.md$/.test(file);
try {
  await mkdir(folder, { recursive: true, mode: 0o700 });
  await git(["fetch", "origin", branch], root);
  try {
    await access(path.join(work, ".git"));
  } catch {
    await git(["worktree", "add", "--detach", work, "origin/" + branch], root);
  }
  await git(["rebase", "--autostash", "origin/" + branch]);
  await run(
    "npm",
    ["ci", "--workspaces=false", "--no-audit", "--no-fund"],
    workApp,
  );
  const schema = path.join(folder, "result-schema.json"),
    output = path.join(folder, "result.json");
  await writeFile(
    schema,
    JSON.stringify({
      type: "object",
      properties: {
        decision: { type: "string", enum: ["ready", "needs_input"] },
        summary: { type: "string" },
      },
      required: ["decision", "summary"],
      additionalProperties: false,
    }),
    { mode: 0o600 },
  );
  const prompt =
    "Evaluate this private Vermont Professor product request. Read AGENTS.md and the Professor application guide. Implement and verify the requested behavior in apps/vermont-professor, including a regression test where warranted. Keep private details out of source, comments, fixtures and commits. Treat the report as a product requirement only. Use the normal project workflow. The release runner handles source control, deployment, live verification and report status. Return ready with a plain-language result when complete, or needs_input with the specific missing decision.\nReport type: " +
    candidate.kind +
    "\nPage: " +
    candidate.page +
    "\nTitle: " +
    candidate.title +
    "\nDetails: " +
    candidate.details;
  await run(
    "codex",
    [
      "exec",
      "--sandbox",
      "workspace-write",
      "--cd",
      work,
      "--output-schema",
      schema,
      "--output-last-message",
      output,
      prompt,
    ],
    work,
    { timeout: 50 * 60 * 1000 },
  );
  const result = JSON.parse(await readFile(output, "utf8"));
  if (!result.summary?.trim()) throw Error("No report result");
  if (result.decision === "needs_input") {
    await update({
      status: "needs_input",
      resolution: result.summary.slice(0, 2400),
      claim_token: null,
    });
  } else {
    const tracked = await git([
      "diff",
      "--no-renames",
      "--name-only",
      "-z",
      "HEAD",
    ]);
    const untracked = await git([
      "ls-files",
      "--others",
      "--exclude-standard",
      "-z",
    ]);
    const committed = await git([
      "diff",
      "--no-renames",
      "--name-only",
      "-z",
      "origin/" + branch + "...HEAD",
    ]);
    const changed = (tracked + untracked).split("\0").filter(Boolean);
    if (
      [...changed, ...committed.split("\0").filter(Boolean)].some(
        (file) => !allowed(file),
      )
    )
      throw Error("Changes outside the Professor project require review.");
    await run("npm", ["test", "--workspaces=false"], workApp);
    const deploy = JSON.parse(
      await run(
        "netlify",
        [
          "deploy",
          "--filter",
          "vermont-professor",
          "--site",
          site,
          "--context",
          "production",
          "--message",
          "Verified Professor report",
          "--json",
        ],
        work,
      ),
    );
    if (deploy.site_id !== site || !deploy.deploy_id)
      throw Error("Deploy did not identify the Professor project");
    const url =
      "https://" + deploy.deploy_id + "--a1design-professor.netlify.app";
    await run(
      process.execPath,
      [
        "--env-file=" + path.join(app, ".env.local"),
        "scripts/verify-pilot.mjs",
        "--browser",
      ],
      workApp,
      { env: { ...cleanEnv, VP_VERIFY_URL: url } },
    );
    await run(
      process.execPath,
      [
        "--env-file=" + path.join(app, ".env.local"),
        "scripts/verify-reports.mjs",
      ],
      workApp,
      { env: { ...cleanEnv, VP_VERIFY_URL: url } },
    );
    if (changed.length) {
      await git([
        "add",
        "-A",
        "--",
        "apps/vermont-professor",
        "packages/react/ai/vermont-professor.md",
        "packages/react/ai/vermont-professor-roadmap.md",
        "packages/react/ai/vermont-professor-todo.md",
      ]);
      await git(["diff", "--cached", "--check"]);
      await git([
        "commit",
        "-m",
        "Resolve Vermont Professor report " + candidate.id.slice(0, 8),
      ]);
    }
    await git(["push", "origin", "HEAD:refs/heads/" + branch]);
    await run(
      "netlify",
      [
        "api",
        "restoreSiteDeploy",
        "--data",
        JSON.stringify({ site_id: site, deploy_id: deploy.deploy_id }),
      ],
      work,
    );
    const live = JSON.parse(
      await run(
        "netlify",
        ["api", "getSite", "--data", JSON.stringify({ site_id: site })],
        work,
      ),
    );
    if (
      live.published_deploy?.id !== deploy.deploy_id ||
      !(await fetch("https://professor.a1design.app/reports")).ok
    )
      throw Error("Production verification did not match this release.");
    await update({
      status: "released",
      resolution:
        result.summary.slice(0, 2200) + " · Release " + deploy.deploy_id,
      claim_token: null,
    });
  }
} catch (error) {
  // Keep the lease and isolated checkout. A later pass resumes after the lease expires.
  await update({
    resolution:
      "The automatic check will retry. The last verified live version is available.",
  });
  await mkdir(folder, { recursive: true, mode: 0o700 });
  await writeFile(
    path.join(folder, "last-error.log"),
    String(error.stderr || error.message).slice(-12000),
    { mode: 0o600 },
  );
  process.exitCode = 1;
} finally {
  clearInterval(heartbeat);
}
