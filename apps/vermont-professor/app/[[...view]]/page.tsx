import { notFound, redirect } from "next/navigation";
import { publicConfig } from "../../lib/server";
import { DressingRoom } from "../../components/DressingRoom";

export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ view?: string[] }>;
}) {
  const { view = [] } = await params;
  const [section] = view;
  if (view.length === 1 && section === "reference-photos")
    redirect("/settings#reference-photos");
  if (
    view.length > 1 ||
    (section !== undefined &&
      section !== "wardrobe" &&
      section !== "history" &&
      section !== "wishlist" &&
      section !== "shopping" &&
      section !== "settings")
  )
    notFound();
  return <DressingRoom section={section ?? "today"} config={publicConfig()} />;
}
