"use client";
import { LoadingState } from "./LoadingState";
import { useEffect, useRef, useState } from "react";
import { type Outfit, type OutfitVersion } from "../lib/wardrobe";
import {
  Button,
  ButtonContainer,
  Dialog,
  ErrorNote,
  Heading,
  MessageBadge,
  Paragraph,
  Stack,
  jsonPost,
  useAction,
  type Actions,
} from "./ui";

const labels: Record<OutfitVersion["kind"], string> = {
  suggested: "New outfit",
  manual: "Chose pieces",
  adjusted: "Adjusted outfit",
  preview: "Refreshed preview",
  restored: "Restored outfit",
};

export function OutfitVersions({
  outfit,
  api,
  refresh,
  close,
  restored,
}: Actions & {
  outfit: Outfit;
  close: () => void;
  restored: (versionNumber: number, outfitId: string) => void;
}) {
  const [versions, setVersions] = useState<OutfitVersion[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  const [target, setTarget] = useState("");
  const request = useRef<{ version: string; id: string } | null>(null);
  const task = useAction();
  const current = outfit.adjustment_version ?? outfit.id;
  useEffect(() => {
    let live = true;
    setLoadError("");
    api<{ versions: OutfitVersion[] }>(
      "outfit-versions?day=" + encodeURIComponent(outfit.day),
    )
      .then((result) => {
        if (live) setVersions(result.versions);
      })
      .catch((error: Error) => {
        if (live) setLoadError(error.message);
      });
    return () => {
      live = false;
    };
  }, [api, outfit.day, reload]);
  function restore(v: OutfitVersion, number: number) {
    setTarget(v.version_id);
    void task.run(async () => {
      if (request.current?.version !== v.version_id)
        request.current = { version: v.version_id, id: crypto.randomUUID() };
      const saved = await api<{ id: string }>(
        "outfit-versions",
        jsonPost({
          day: outfit.day,
          target: v.version_id,
          outfit: outfit.id,
          version: outfit.adjustment_version ?? null,
          request_id: request.current.id,
        }),
      );
      await refresh();
      restored(number, saved.id);
    });
  }
  return (
    <Dialog
      open
      title="Outfit version history"
      aria-label="Outfit version history"
      onClose={task.pending ? undefined : close}
      footer={
        <ButtonContainer align="end">
          <Button
            type="button"
            variant="secondary"
            disabled={task.pending}
            onClick={close}
          >
            Close
          </Button>
        </ButtonContainer>
      }
    >
      <Stack gap={16}>
        <ErrorNote message={loadError || task.error} />
        {task.error && (
          <Button
            variant="secondary"
            onClick={() =>
              void task.run(async () => {
                await refresh();
                request.current = null;
                setReload((n) => n + 1);
              })
            }
          >
            Reload versions
          </Button>
        )}
        {loadError && (
          <Button variant="secondary" onClick={() => setReload((n) => n + 1)}>
            Retry
          </Button>
        )}
        {!versions && !loadError && (
          <LoadingState title="Loading outfit versions" />
        )}
        {versions && (
          <ol className="version-list" aria-label="Outfit versions">
            {versions.map((v, i) => {
              const number = versions.length - i;
              const source = v.restored_from
                ? versions.findIndex(
                    (entry) => entry.version_id === v.restored_from,
                  )
                : -1;
              const label =
                source >= 0
                  ? "Restored version " + (versions.length - source)
                  : number === 1 && v.kind === "suggested"
                    ? "First suggestion"
                    : labels[v.kind];
              return (
                <li key={v.version_id}>
                  {v.preview_url && (
                    <img
                      src={v.preview_url}
                      alt={"Outfit illustration for version " + number}
                      loading="lazy"
                    />
                  )}
                  <Stack gap={4} align="start">
                    <Stack direction="row" gap={8} align="center" wrap>
                      <Heading as="h3" size="sm">
                        Version {number}
                      </Heading>
                      {v.version_id === current && (
                        <MessageBadge
                          status="info"
                          size="sm"
                          subtle
                          icon={null}
                        >
                          Current
                        </MessageBadge>
                      )}
                    </Stack>
                    <Paragraph size="sm" color="muted">
                      {label} ·{" "}
                      <time dateTime={v.saved_at}>
                        {new Date(v.saved_at).toLocaleTimeString(undefined, {
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </time>
                    </Paragraph>
                    {v.kind === "adjusted" && v.prompt && (
                      <Paragraph>{v.prompt}</Paragraph>
                    )}
                    <Paragraph>
                      {v.pieces.map((p) => p.name).join(", ")}
                    </Paragraph>
                    {v.version_id !== current && (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={task.pending}
                        loading={task.pending && target === v.version_id}
                        onClick={() => restore(v, number)}
                      >
                        Restore version {number}
                      </Button>
                    )}
                  </Stack>
                </li>
              );
            })}
          </ol>
        )}
        {versions?.length === 0 && (
          <Paragraph>
            There are no saved outfit versions for this date.
          </Paragraph>
        )}
      </Stack>
    </Dialog>
  );
}
