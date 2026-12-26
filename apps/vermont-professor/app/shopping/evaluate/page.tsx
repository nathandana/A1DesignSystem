import { DressingRoom } from "../../../components/DressingRoom";
import { publicConfig } from "../../../lib/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Evaluate an item | Vermont Professor" };

export default function Page() {
  return <DressingRoom section="evaluate" config={publicConfig()} />;
}
