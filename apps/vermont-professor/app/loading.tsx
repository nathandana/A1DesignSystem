"use client";
import { usePathname } from "next/navigation";
import { useOptionalProfessorSession } from "../components/ProfessorSession";
import { DressingRoom } from "../components/DressingRoom";
import { workspaceKey } from "../lib/workspace-cache";
import { LoadingState } from "../components/LoadingState";
import { Section } from "../components/ui";

export default function Loading() {
  const account = useOptionalProfessorSession();
  const path = usePathname();
  if (
    path === "/" &&
    account?.session &&
    account.cache.read(
      workspaceKey(
        "workspace",
        Intl.DateTimeFormat().resolvedOptions().timeZone,
      ),
    )
  )
    return <DressingRoom section="stylist" />;
  return (
    <Section as="main" id="main" padding="md">
      <LoadingState title="Opening Vermont Professor" />
    </Section>
  );
}
