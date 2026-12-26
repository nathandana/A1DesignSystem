import { notFound } from "next/navigation";
import { DressingRoom } from "../../../components/DressingRoom";
import { isSettingsPage, settingsPages } from "../../../lib/settings-pages";
import { publicConfig } from "../../../lib/server";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ topic: string }> };
export async function generateMetadata({ params }: Props) {
  const { topic } = await params;
  if (!isSettingsPage(topic)) notFound();
  return { title: settingsPages[topic] + " | Vermont Professor" };
}
export default async function Page({ params }: Props) {
  const { topic } = await params;
  if (!isSettingsPage(topic)) notFound();
  return (
    <DressingRoom
      section="settings"
      settingsPage={topic}
      config={publicConfig()}
    />
  );
}
