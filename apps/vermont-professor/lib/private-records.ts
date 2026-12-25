import { AppError } from "./wardrobe.ts";
import { check, usageClient } from "./server.ts";

// Callers pass the verified session owner and a server-chosen object key.
export async function privateRecord<T>(
  owner: string,
  key: string,
): Promise<T | null> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  const store = usageClient().storage.from("vp-history-imports");
  const file = await store.download([owner, key].join("/"), {
    cacheNonce: crypto.randomUUID(),
  });
  if (file.error) {
    if (
      ["not_found", "NoSuchKey", "not_found_object"].includes(
        "code" in file.error ? String(file.error.code) : "",
      ) ||
      /not found|does not exist/i.test(file.error.message)
    )
      return null;
    check(file.error);
  }
  return JSON.parse(await file.data!.text()) as T;
}
export async function addRecord<T>(
  owner: string,
  collection: string,
  id: string,
  value: T,
) {
  const store = usageClient().storage.from("vp-history-imports");
  const key = collection + "/" + id + ".json";
  const saved = await store.upload(owner + "/" + key, JSON.stringify(value), {
    contentType: "application/json",
    upsert: false,
  });
  if (
    saved.error &&
    !["Duplicate", "ResourceAlreadyExists", "KeyAlreadyExists"].includes(
      "code" in saved.error ? String(saved.error.code) : "",
    ) &&
    String(saved.error.statusCode) !== "409"
  )
    check(saved.error);
  if (saved.error) {
    const prior = await privateRecord<T>(owner, key);
    if (JSON.stringify(prior) !== JSON.stringify(value))
      throw new AppError(
        409,
        "This record has already changed. Refresh and try again.",
      );
  }
}
export async function recentRecords<T>(
  owner: string,
  collection: string,
  limit = 12,
) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return [];
  const listed = await usageClient()
    .storage.from("vp-history-imports")
    .list(owner + "/" + collection, {
      limit,
      sortBy: { column: "created_at", order: "desc" },
    });
  check(listed.error);
  const results = await Promise.all(
    (listed.data ?? [])
      .filter((f) => /^[0-9a-f-]{36}\.json$/.test(f.name))
      .map((f) => privateRecord<T>(owner, collection + "/" + f.name)),
  );
  return results.filter((v) => v != null);
}
