import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
const owner = process.env.VP_OWNER_ID,
  folder = process.argv[2];
if (!owner || !folder)
  throw Error(
    "Provide the enrolled VP_OWNER_ID and a new private output directory.",
  );
const db = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);
const enrolled = await db
  .from("vp_members")
  .select("user_id")
  .eq("user_id", owner)
  .single();
if (!enrolled.data) throw Error("A verified enrolled owner is required.");
const store = db.storage.from("vp-history-imports"),
  groups = new Map();
for (let offset = 0; ; offset += 100) {
  const r = await store.list(owner + "/corrections", { limit: 100, offset });
  if (r.error) throw r.error;
  for (const f of r.data ?? []) {
    if (!/^[0-9a-f-]{36}\.json$/.test(f.name)) continue;
    const data = await store.download(owner + "/corrections/" + f.name);
    if (data.error) throw data.error;
    const c = JSON.parse(await data.data.text());
    if (c.approvedForTraining !== true) continue;
    const prompt = c.prompt.trim().toLowerCase();
    const exemplars = groups.get(prompt) ?? [];
    exemplars.push({
      messages: [
        { role: "user", content: c.prompt },
        { role: "assistant", content: c.answer },
        { role: "user", content: "Please correct the advice." },
        { role: "assistant", content: c.preferred },
      ],
    });
    groups.set(prompt, exemplars);
  }
  if ((r.data?.length ?? 0) < 100) break;
}
if (groups.size < 2) {
  console.log(
    "No separate training and evaluation sets are available from the approved examples.",
  );
  process.exit(0);
}
const ranked = [...groups].sort((a, b) =>
  createHash("sha256")
    .update(a[0])
    .digest("hex")
    .localeCompare(createHash("sha256").update(b[0]).digest("hex")),
);
const holdout = Math.max(1, Math.round(ranked.length * 0.2));
await mkdir(folder, { mode: 0o700 });
for (const [name, set] of [
  ["evaluation", ranked.slice(0, holdout)],
  ["training", ranked.slice(holdout)],
]) {
  const rows = set.flatMap(([, values]) => values);
  await writeFile(
    path.join(folder, name + ".jsonl"),
    rows.map((x) => JSON.stringify(x)).join("\n") + "\n",
    { mode: 0o600, flag: "wx" },
  );
  console.log(name + " examples: " + rows.length);
}
