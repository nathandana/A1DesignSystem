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
    redirect("/settings/reference-photos");
  if (
    (view.length > 1 &&
      !(
        ((section === "wardrobe" && view.length === 2) ||
          (["wardrobe", "shopping", "wishlist"].includes(section) &&
            view.length === 3 &&
            view[2] === "edit")) &&
        /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(view[1])
      )) ||
    (section !== undefined &&
      section !== "wardrobe" &&
      section !== "history" &&
      section !== "wishlist" &&
      section !== "shopping" &&
      section !== "planner" &&
      section !== "fit-check" &&
      section !== "onboarding" &&
      section !== "reports" &&
      section !== "settings")
  )
    notFound();
  return (
    <DressingRoom
      section={section ?? "today"}
      garmentId={view[1]}
      editGarment={view[2] === "edit"}
      config={publicConfig()}
    />
  );
}
