import type { ReactNode } from "react";
import { MessageEmptyState } from "./ui";

export function LoadingState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div role="status">
      <MessageEmptyState
        scale="page"
        icon="refresh"
        title={title}
        description={description}
        action={action}
      />
    </div>
  );
}
