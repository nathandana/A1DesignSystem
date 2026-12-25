import { catalogCategory } from "../../../lib/categories";
import { bucket, check, endpoint, usageClient } from "../../../lib/server";
import { startPreviewAfterSave } from "../../../lib/daily-preview";
import {
  AppError,
  dateField,
  uuidField,
  type OutfitVersion,
} from "../../../lib/wardrobe";

type VersionRow = Omit<OutfitVersion, "preview_url"> & {
  preview_path: string | null;
};

export function GET(request: Request) {
  return endpoint(request, async ({ db, owner }) => {
    const day = dateField(new URL(request.url).searchParams.get("day"));
    const versions: VersionRow[] = [];
    for (let offset = 0; ; offset += 100) {
      const result = await db
        .from("vp_outfit_versions")
        .select(
          "version_id,saved_at,kind,prompt,occasion,explanation,pieces,preview_path,restored_from",
        )
        .eq("owner_id", owner)
        .eq("day", day)
        .order("saved_at", { ascending: false })
        .order("version_id", { ascending: false })
        .range(offset, offset + 99)
        .overrideTypes<VersionRow[], { merge: false }>();
      check(result.error);
      versions.push(...(result.data ?? []));
      if (!result.data || result.data.length < 100) break;
    }
    const paths = [
      ...new Set(
        versions.flatMap((v) => (v.preview_path ? [v.preview_path] : [])),
      ),
    ];
    const urls = new Map<string, string>();
    if (paths.length) {
      const signed = await db.storage
        .from(bucket)
        .createSignedUrls(paths, 3600);
      check(signed.error);
      for (const image of signed.data ?? [])
        if (image.path && image.signedUrl)
          urls.set(image.path, image.signedUrl);
    }
    return {
      versions: versions.map(({ preview_path, ...v }) => ({
        ...v,
        pieces: v.pieces.map((p) => ({ ...p, category: catalogCategory(p) })),
        preview_url: preview_path ? urls.get(preview_path) : undefined,
      })),
    };
  });
}

export function POST(request: Request) {
  return endpoint(request, async (session) => {
    const body = await request.json();
    const result = await usageClient().rpc("vp_restore_outfit_version", {
      p_owner: session.owner,
      p_day: dateField(body.day),
      p_target: uuidField(body.target),
      p_base: uuidField(body.outfit),
      p_version: body.version == null ? null : uuidField(body.version),
      p_request: uuidField(body.request_id),
    });
    check(result.error);
    if (result.data.reason === "stale")
      throw new AppError(
        409,
        "Today’s outfit changed while version history was open. Reopen it to restore against the latest outfit.",
        "stale_outfit",
      );
    if (result.data.reason === "unavailable") {
      const missing = result.data.pieces as string[];
      throw new AppError(
        409,
        missing.length
          ? "To restore this version, make these pieces available in Wardrobe: " +
              missing.join(", ") +
              "."
          : "This version has no restorable pieces. Choose another version.",
        "version_pieces_unavailable",
      );
    }
    if (!result.data.id)
      throw new AppError(
        404,
        "This version is unavailable for the selected date. Reopen version history.",
        "outfit_version_missing",
      );
    await startPreviewAfterSave(request, session, result.data.id);
    return { id: result.data.id };
  });
}
