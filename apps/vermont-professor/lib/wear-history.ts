import { bucket, check, usageClient, type Session } from "./server.ts";
import {
  AppError,
  dateField,
  uuidField,
  type ChatHistoryLook,
  type Wear,
  type WearPage,
} from "./wardrobe.ts";

export async function getChatHistory({
  db,
  owner,
}: Session): Promise<ChatHistoryLook[]> {
  const store = usageClient().storage.from("vp-history-imports");
  const listed = await store.list(owner, { search: "outfits.json", limit: 2 });
  check(listed.error);
  if (!listed.data?.some((item) => item.name === "outfits.json")) return [];
  const file = await store.download(owner + "/outfits.json");
  check(file.error);
  const invalid = () =>
    new AppError(
      500,
      "The private outfit history file is unreadable. Check the imported entries and try again.",
      "invalid_history_preview",
    );
  let rows;
  try {
    rows = JSON.parse(await file.data!.text());
  } catch {
    throw invalid();
  }
  if (!Array.isArray(rows)) throw invalid();
  const looks = rows.map((row): ChatHistoryLook & { path?: string } => {
    if (
      !row ||
      typeof row.title !== "string" ||
      !["fit_check", "idea", "plan"].includes(row.kind) ||
      !Array.isArray(row.pieces) ||
      !row.pieces.every((piece: unknown) => typeof piece === "string") ||
      typeof row.note !== "string" ||
      (row.photo !== undefined &&
        (typeof row.photo !== "string" ||
          !/^[a-z0-9-]+\.(?:jpg|jpeg|png|webp)$/.test(row.photo)))
    )
      throw invalid();
    return {
      day: dateField(row.day),
      conversation: uuidField(row.conversation),
      title: row.title,
      kind: row.kind,
      pieces: row.pieces,
      note: row.note,
      path: row.photo ? owner + "/history-preview/" + row.photo : undefined,
    };
  });
  const paths = looks.flatMap((look) => (look.path ? [look.path] : []));
  const signed = paths.length
    ? await db.storage.from(bucket).createSignedUrls(paths, 3600)
    : null;
  check(signed?.error ?? null);
  const urls = new Map(
    signed?.data?.map((item) => [item.path, item.signedUrl]),
  );
  return looks
    .sort((a, b) => b.day.localeCompare(a.day))
    .map(({ path, ...look }) => ({
      ...look,
      imageUrl: path ? (urls.get(path) ?? undefined) : undefined,
    }));
}

const pageSize = 12;
export async function getWearPage(
  { db, owner }: Session,
  { before, wear }: { before?: string; wear?: string } = {},
): Promise<WearPage> {
  let query = db
    .from("vp_wears")
    .select(
      "id,outfit_id,day,feedback,pieces,vp_outfits!inner(preview_path,verified_from,wear_review)",
    )
    .eq("owner_id", owner);
  if (wear) query = query.eq("id", wear);
  if (before) {
    const cursor = await db
      .from("vp_wears")
      .select("day,created_at")
      .eq("owner_id", owner)
      .eq("id", before)
      .maybeSingle();
    check(cursor.error);
    if (!cursor.data)
      throw new AppError(
        404,
        "This wear is unavailable. Reopen History to refresh the list.",
      );
    const { day, created_at } = cursor.data;
    query = query.or(
      [
        "day.lt." + day,
        "and(day.eq." + day + ",created_at.lt." + created_at + ")",
        "and(day.eq." +
          day +
          ",created_at.eq." +
          created_at +
          ",id.lt." +
          before +
          ")",
      ].join(","),
    );
  }
  const result = await query
    .order("day", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(pageSize + 1)
    .overrideTypes<
      (Wear & {
        vp_outfits: {
          preview_path: string | null;
          verified_from: string | null;
          wear_review: Wear["review"];
        };
      })[],
      { merge: false }
    >();
  check(result.error);
  const rows = result.data ?? [];
  const page = rows.slice(0, pageSize);
  const paths = page.flatMap((r) =>
    r.vp_outfits.preview_path ? [r.vp_outfits.preview_path] : [],
  );
  const missing = page
    .filter((r) => !r.vp_outfits.preview_path)
    .map((r) => r.outfit_id);
  const origins = page.flatMap((row) =>
    row.vp_outfits.verified_from ? [row.vp_outfits.verified_from] : [],
  );
  const [signed, jobs, originals] = await Promise.all([
    paths.length ? db.storage.from(bucket).createSignedUrls(paths, 3600) : null,
    missing.length && process.env.SUPABASE_SERVICE_ROLE_KEY
      ? usageClient()
          .from("vp_image_jobs")
          .select("outfit_id")
          .eq("owner_id", owner)
          .in("outfit_id", missing)
          .in("status", ["queued", "running"])
      : null,
    origins.length
      ? db
          .from("vp_outfits")
          .select("id,wear_review")
          .eq("owner_id", owner)
          .in("id", origins)
      : null,
  ]);
  check(signed?.error ?? null);
  check(jobs?.error ?? null);
  check(originals?.error ?? null);
  const reviews = new Map(originals?.data?.map((o) => [o.id, o.wear_review]));
  const urls = new Map(
    signed?.data?.map((item) => [item.path, item.signedUrl]),
  );
  const pending = new Set(jobs?.data?.map((job) => job.outfit_id));
  return {
    wears: page.map(({ vp_outfits, ...row }) => {
      const review = vp_outfits.verified_from
        ? reviews.get(vp_outfits.verified_from)
        : vp_outfits.wear_review;
      return {
        ...row,
        review: review
          ? {
              outcome: review.outcome,
              changes: review.changes,
              suggested: review.suggested,
            }
          : null,
        preview_url: vp_outfits.preview_path
          ? (urls.get(vp_outfits.preview_path) ?? undefined)
          : undefined,
        preview_pending: pending.has(row.outfit_id),
      };
    }),
    nextWear: rows.length > pageSize ? rows[pageSize - 1].id : null,
  };
}
