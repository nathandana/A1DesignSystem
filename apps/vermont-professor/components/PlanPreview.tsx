"use client";
import { useEffect, useState } from "react";
import type { Plan } from "../lib/studio";
import { LoadingState } from "./LoadingState";
import { OutfitPreviewImage } from "./OutfitPreviewImage";
import { Button, ErrorNote, Stack, jsonPost, type Api } from "./ui";

type Preview = {
  url: string | null;
  job: { id: string; status: string; message: string | null } | null;
};

export function PlanPreview({
  plan,
  api,
}: {
  plan: Plan & { id: string };
  api: Api;
}) {
  // Date and wishlist edits leave the selected pieces and their illustration intact.
  const [original] = useState(plan);
  const [attempt, setAttempt] = useState({ retry: "", version: 0 });
  const [result, setResult] = useState<Preview | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true,
      timer: number;
    async function load(start: boolean) {
      try {
        const data = start
          ? await api<Preview>(
              "plan-previews",
              jsonPost({
                id: original.id,
                plan: original,
                retry: attempt.retry,
              }),
            )
          : await api<Preview>("plan-previews?id=" + original.id);
        if (!active) return;
        setResult(data);
        if (data.url) return;
        if (data.job?.status === "failed") {
          setError(
            data.job.message || "The plan illustration could not be created.",
          );
        } else if (data.job) {
          timer = window.setTimeout(() => void load(false), 3000);
        } else {
          setError("The illustration request could not be found. Try again.");
        }
      } catch (e) {
        if (active)
          setError(
            e instanceof Error
              ? e.message
              : "The illustration could not be loaded.",
          );
      }
    }
    void load(true);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [api, original, attempt]);
  function retry() {
    setAttempt({ retry: result?.job?.id ?? "", version: attempt.version + 1 });
    setError("");
    setResult(null);
  }
  return (
    <section aria-label="Planned outfit illustration">
      {result?.url ? (
        <OutfitPreviewImage
          src={result.url}
          description={
            "Illustration of the planned outfit for " + plan.occasion
          }
          onUnavailable={async () => retry()}
        />
      ) : error ? (
        <Stack gap={12} align="start">
          <ErrorNote message={error} />
          <Button variant="secondary" onClick={retry}>
            Retry illustration
          </Button>
        </Stack>
      ) : (
        <div className="portrait-placeholder">
          <LoadingState
            title="Creating your outfit illustration"
            description="You can review the pieces and save your plan while it’s being drawn."
          />
        </div>
      )}
    </section>
  );
}
