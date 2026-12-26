import { notFound, redirect } from "next/navigation";
import { DressingRoom } from "../../components/DressingRoom";

export const dynamic = "force-dynamic";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ view?: string[] }>;
  searchParams: Promise<{ review?: string }>;
}) {
  const { view = [] } = await params;
  const [section] = view;
  if (view.length === 1 && section === "history") {
    const { review } = await searchParams;
    redirect(
      "/?tab=history" +
        (typeof review === "string"
          ? "&review=" + encodeURIComponent(review)
          : ""),
    );
  }
  if (view.length === 1 && section === "shopping")
    redirect("/wishlist?tab=shopping");
  if (view.length === 1 && section === "planner") redirect("/?tab=future");
  if (view.length === 1 && section === "fit-check") redirect("/?tab=fit-check");
  if (view.length === 1 && section === "reference-photos")
    redirect("/settings/reference-photos");
  if (
    (view.length > 1 &&
      !(
        section === "history" &&
        view.length === 2 &&
        /^\d{4}-\d{2}-\d{2}$/.test(view[1])
      ) &&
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
      section !== "onboarding" &&
      section !== "reports" &&
      section !== "settings")
  )
    notFound();
  return (
    <DressingRoom
      section={section ?? "stylist"}
      historyDay={section === "history" ? view[1] : undefined}
      garmentId={section === "history" ? undefined : view[1]}
      editGarment={view[2] === "edit"}
    />
  );
}
