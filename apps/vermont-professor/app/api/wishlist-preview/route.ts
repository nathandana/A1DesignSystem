import { bucket, endpoint } from "../../../lib/server";
import { privateRecord } from "../../../lib/private-records";
import type { WishlistPreviewItem } from "../../../lib/wardrobe";
export function GET(request: Request) {
  return endpoint(request, async ({ owner, db }) => {
    const items =
      (await privateRecord<WishlistPreviewItem[]>(owner, "wishlist.json")) ??
      [];
    if (!items.length) return { items };
    const image = await db.storage
      .from(bucket)
      .createSignedUrl(owner + "/wishlist-preview/catalog.webp", 3600);
    return { items, plate: image.data?.signedUrl };
  });
}
