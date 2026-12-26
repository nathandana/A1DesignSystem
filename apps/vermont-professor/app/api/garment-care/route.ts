import {
  bucket,
  check,
  endpoint,
  requestTimeZone,
  usageClient,
  type Session,
} from "../../../lib/server";
import {
  AppError,
  dateField,
  uuidField,
  wearerDay,
} from "../../../lib/wardrobe";
import { careFields, emptyCare } from "../../../lib/garment-care";
import { photoFormat } from "../../../lib/photo-format";
import { studioAdvice } from "../../../lib/studio";

async function owned({ db, owner }: Session, id: string) {
  const row = await db
    .from("vp_garments")
    .select("id")
    .eq("owner_id", owner)
    .eq("id", id)
    .eq("catalog_state", "wardrobe")
    .maybeSingle();
  check(row.error);
  if (!row.data)
    throw new AppError(
      404,
      "This wardrobe garment is unavailable.",
      "garment_unavailable",
    );
}
export function GET(request: Request) {
  return endpoint(request, async (session) => {
    const { db, owner } = session,
      id = uuidField(new URL(request.url).searchParams.get("id"));
    await owned(session, id);
    const [record, tags, stats] = await Promise.all([
      db
        .from("vp_garment_care")
        .select("wash,dry,label,notes,interval_wears,updated_at")
        .eq("owner_id", owner)
        .eq("garment_id", id)
        .maybeSingle(),
      db
        .from("vp_garment_care_tags")
        .select("id,path")
        .eq("owner_id", owner)
        .eq("garment_id", id)
        .order("created_at"),
      db.rpc("vp_garment_wear_stats", { p_garment: id }),
    ]);
    for (const result of [record, tags, stats]) check(result.error);
    const rows = tags.data ?? [];
    const signed = rows.length
      ? await db.storage.from(bucket).createSignedUrls(
          rows.map((t) => t.path),
          3600,
        )
      : null;
    check(signed?.error ?? null);
    const urls = new Map(
      signed?.data?.flatMap((t) =>
        t.path && t.signedUrl ? [[t.path, t.signedUrl] as const] : [],
      ),
    );
    return {
      record: record.data ?? emptyCare,
      tags: rows.map((t) => ({ id: t.id, url: urls.get(t.path) })),
      stats: stats.data,
      today: wearerDay(requestTimeZone(request, session)),
    };
  });
}
export function POST(request: Request) {
  return endpoint(request, async (session) => {
    const { db, owner } = session,
      writer = usageClient();
    if (request.headers.get("content-type")?.includes("multipart/form-data")) {
      const form = await request.formData(),
        id = uuidField(form.get("garment")),
        tag = uuidField(form.get("tag"));
      await owned(session, id);
      const store = db.storage.from(bucket),
        prior = await db
          .from("vp_garment_care_tags")
          .select("path")
          .eq("owner_id", owner)
          .eq("garment_id", id)
          .eq("id", tag)
          .maybeSingle();
      check(prior.error);
      if (prior.data) return { id: tag };
      const f = form.get("photo");
      if (!(f instanceof File) || !f.size || f.size > 4194304)
        throw new AppError(400, "Choose a wash-tag photo up to 4 MB.");
      const bytes = new Uint8Array(await f.arrayBuffer()),
        [ext, mime] = photoFormat(bytes),
        path = [owner, id, "care", crypto.randomUUID() + "." + ext].join("/");
      check(
        (await store.upload(path, bytes, { contentType: mime, upsert: false }))
          .error,
      );
      const saved = await writer
        .from("vp_garment_care_tags")
        .insert({ id: tag, owner_id: owner, garment_id: id, path });
      if (saved.error) {
        check((await store.remove([path])).error);
        if (saved.error.code !== "23505") check(saved.error);
      }
      return { id: tag };
    }
    const b = await request.json(),
      id = uuidField(b.garment);
    await owned(session, id);
    if (b.action === "save") {
      const fields = careFields(b.record),
        table = writer.from("vp_garment_care");
      const saved = b.previous
        ? await table
            .update(fields)
            .eq("owner_id", owner)
            .eq("garment_id", id)
            .eq("updated_at", b.previous)
            .select("garment_id")
            .maybeSingle()
        : await table
            .insert({ owner_id: owner, garment_id: id, ...fields })
            .select("garment_id")
            .single();
      if (saved.error?.code === "23505" || (!saved.error && !saved.data))
        throw new AppError(
          409,
          "Care instructions changed. Reload this garment before saving your edits.",
          "care_changed",
        );
      check(saved.error);
      return { saved: true };
    }
    if (b.action === "wear" || b.action === "wash") {
      const event = uuidField(b.event),
        day = dateField(b.day);
      if (day > wearerDay(requestTimeZone(request, session)))
        throw new AppError(400, "Choose today or an earlier date.");
      const result = await writer
        .from("vp_garment_care_events")
        .insert({
          owner_id: owner,
          garment_id: id,
          id: event,
          kind: b.action,
          day,
        });
      if (result.error?.code === "23505") {
        const existing = await db
          .from("vp_garment_care_events")
          .select("kind,day")
          .eq("owner_id", owner)
          .eq("garment_id", id)
          .eq("id", event)
          .single();
        check(existing.error);
        if (existing.data?.kind !== b.action || existing.data?.day !== day)
          throw new AppError(
            409,
            "This event was already recorded with different details.",
          );
      } else check(result.error);
      return { saved: true };
    }
    if (b.action === "read-tag" || b.action === "remove-tag") {
      const tag = uuidField(b.tag),
        row = await db
          .from("vp_garment_care_tags")
          .select("path")
          .eq("owner_id", owner)
          .eq("garment_id", id)
          .eq("id", tag)
          .maybeSingle();
      check(row.error);
      if (!row.data) {
        if (b.action === "remove-tag") return { saved: true };
        throw new AppError(404, "This wash tag is unavailable.");
      }
      const storage = db.storage.from(bucket);
      if (b.action === "read-tag") {
        const photo = await storage.download(row.data.path);
        check(photo.error);
        return studioAdvice(
          session,
          "care_label",
          "Read this garment’s care label.",
          [],
          {},
          photo.data!,
        );
      }
      check((await storage.remove([row.data.path])).error);
      check(
        (
          await writer
            .from("vp_garment_care_tags")
            .delete()
            .eq("owner_id", owner)
            .eq("garment_id", id)
            .eq("id", tag)
        ).error,
      );
      return { saved: true };
    }
    throw new AppError(400, "Choose a garment care action.");
  });
}
