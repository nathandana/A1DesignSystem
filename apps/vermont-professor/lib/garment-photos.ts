import type { Garment } from "./wardrobe.ts";
export type GarmentPhoto = {
  id: string;
  path: string;
  label: string;
  url?: string;
};
export function garmentDetailImage(
  g: Pick<Garment, "photo_url" | "photo_path" | "photos" | "generated_url">,
) {
  return (
    g.photo_url ||
    g.photos?.find((photo) => photo.path === g.photo_path && photo.url)?.url ||
    g.photos?.find((photo) => photo.url)?.url ||
    g.generated_url
  );
}
export function garmentPhotos(
  g: Pick<Garment, "photo_path" | "source_details">,
) {
  const entries = [...(g.source_details?.gallery ?? [])];
  if (g.photo_path && !entries.some((p) => p.path === g.photo_path))
    entries.unshift({
      id: "original",
      label: "Original photo",
      path: g.photo_path,
    });
  return entries.filter(
    (p, i) => p.path && entries.findIndex((item) => item.path === p.path) === i,
  );
}
