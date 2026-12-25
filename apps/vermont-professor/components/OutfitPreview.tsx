"use client";
import { useEffect, useRef, useState } from "react";
import NextLink from "next/link";
import { OutfitPreviewImage } from "./OutfitPreviewImage";
import { ImageInstructions } from "./ImageInstructions";
import {
  referenceViews,
  type Outfit,
  type ReferencePhoto,
} from "../lib/wardrobe";
import {
  Button,
  ButtonContainer,
  CheckboxGroup,
  Dialog,
  ErrorNote,
  Heading,
  IconButton,
  Link,
  Paragraph,
  SelectField,
  Stack,
  jsonPost,
  useAction,
  type Actions,
} from "./ui";

type Job = { id: string; status: string; message: string | null };
export function OutfitPreview({
  outfit,
  references,
  aiEnabled,
  instructions,
  wornOn,
  previewPending = false,
  api,
  refresh,
}: Actions & {
  outfit: Pick<Outfit, "id" | "preview_url">;
  references: ReferencePhoto[];
  aiEnabled: boolean;
  instructions: string;
  wornOn?: string;
  previewPending?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [main, setMain] = useState("");
  const [extras, setExtras] = useState<string[]>([]);
  const [job, setJob] = useState<Job | null>(null);
  const [statusError, setStatusError] = useState("");
  const [instructionNotice, setInstructionNotice] = useState("");
  const [reload, setReload] = useState(0);
  const [checking, setChecking] = useState(!wornOn || previewPending);
  const observed = useRef<string | null>(null);
  const requestId = useRef<string | null>(null);
  const task = useAction();
  const active = job?.status === "queued" || job?.status === "running";
  const defaultPhoto = references.find((p) => p.is_default) ?? references[0];
  const referenceVersion = defaultPhoto
    ? defaultPhoto.id + defaultPhoto.updated_at
    : "";
  const hasPreview = Boolean(outfit.preview_url);
  useEffect(() => {
    if (!aiEnabled || (wornOn && !previewPending && !requestId.current)) return;
    let current = true,
      timer: ReturnType<typeof setTimeout>;
    setChecking(true);
    async function poll(ensure: boolean) {
      try {
        const response = ensure
          ? await api<{ job: Job | null; ready?: boolean }>(
              "outfit-previews",
              jsonPost({ outfit: outfit.id, automatic: true }),
            )
          : await api<{ job: Job | null; ready?: boolean }>(
              "outfit-previews?outfit=" + outfit.id,
            );
        if (!current) return;
        const latest = response.job;
        setStatusError("");
        setJob(latest);
        setChecking(false);
        if (response.ready && !hasPreview) {
          await refresh();
          return;
        }
        if (latest?.status === "queued" || latest?.status === "running")
          timer = setTimeout(() => void poll(false), 3500);
        else if (latest) {
          if (
            latest.status === "failed" &&
            !wornOn &&
            !ensure &&
            !hasPreview &&
            referenceVersion
          ) {
            void poll(true);
            return;
          }
          if (latest.status === "completed" && observed.current !== latest.id) {
            observed.current = latest.id;
            await refresh();
          }
          if (latest.id === requestId.current) requestId.current = null;
        }
      } catch (error) {
        if (current) {
          setChecking(false);
          setStatusError(
            error instanceof Error
              ? error.message
              : "Couldn’t check the outfit preview. Try checking again.",
          );
        }
      }
    }
    void poll(Boolean(!wornOn && referenceVersion));
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [
    aiEnabled,
    api,
    outfit.id,
    refresh,
    reload,
    referenceVersion,
    hasPreview,
    wornOn,
    previewPending,
  ]);

  function choose() {
    setMain(defaultPhoto?.id ?? "");
    setExtras([]);
    setOpen(true);
  }
  async function requestPreview(referenceIds: string[]) {
    requestId.current ??= crypto.randomUUID();
    try {
      const result = await api<{ job: Job }>(
        "outfit-previews",
        jsonPost({
          outfit: outfit.id,
          request_id: requestId.current,
          references: referenceIds,
        }),
      );
      setJob(result.job);
    } finally {
      setReload((n) => n + 1);
    }
  }
  async function generate(e: React.FormEvent) {
    e.preventDefault();
    await task.run(async () => {
      await requestPreview([main, ...extras.filter((id) => id !== main)]);
      setOpen(false);
    });
  }
  const chosen = references.find((r) => r.id === main);
  const overlay = hasPreview && !wornOn;
  const instructionsButton = !wornOn && (
    <ImageInstructions
      iconOnly={overlay}
      onNotice={overlay ? setInstructionNotice : undefined}
      api={api}
      refresh={refresh}
      instructions={instructions}
      regenerate={
        aiEnabled &&
        defaultPhoto &&
        !checking &&
        !active &&
        (hasPreview || job?.status === "failed")
          ? {
              photo: defaultPhoto.label,
              run: () => requestPreview([defaultPhoto.id]),
            }
          : undefined
      }
    />
  );
  const refreshDisabled =
    !aiEnabled ||
    !references.length ||
    active ||
    task.pending ||
    (Boolean(wornOn) && checking);
  return (
    <Stack
      as="section"
      aria-label="Outfit preview"
      className="outfit-preview-section"
      gap={12}
      align="start"
    >
      {outfit.preview_url ? (
        <OutfitPreviewImage
          src={outfit.preview_url}
          wornOn={wornOn}
          onUnavailable={refresh}
          controls={
            overlay && (
              <>
                {instructionsButton}
                <IconButton
                  icon="refresh"
                  variant="secondary"
                  size="sm"
                  label="Refresh preview"
                  title="Refresh preview"
                  disabled={refreshDisabled}
                  aria-haspopup="dialog"
                  onClick={choose}
                />
              </>
            )
          }
        />
      ) : (
        !wornOn && (
          <Heading as="h2" size="md">
            Outfit preview
          </Heading>
        )
      )}
      {instructionNotice && (
        <Paragraph size="sm" role="status">
          {instructionNotice}
        </Paragraph>
      )}
      {(active ||
        (checking && aiEnabled && referenceVersion && !hasPreview)) && (
        <Paragraph role="status">
          Creating your outfit preview. You can leave this page and come back.
        </Paragraph>
      )}
      <ErrorNote
        message={
          statusError ||
          (job?.status === "failed"
            ? (job.message || "The preview could not be saved.") +
              " (Image job " +
              job.id +
              ")"
            : "")
        }
      />
      {statusError && (
        <Button
          variant="tertiary"
          size="sm"
          onClick={() => setReload((n) => n + 1)}
        >
          Check preview status
        </Button>
      )}
      {!references.length && (
        <Paragraph>
          <Link as={NextLink} href="/settings#reference-photos">
            Add a reference photo
          </Link>{" "}
          {wornOn
            ? "to illustrate this outfit."
            : "to generate your outfit preview automatically."}
        </Paragraph>
      )}
      {!aiEnabled && !hasPreview && references.length > 0 && (
        <Paragraph>Image generation is unavailable right now.</Paragraph>
      )}
      {!overlay && (
        <ButtonContainer>
          {instructionsButton}
          {aiEnabled &&
            references.length > 0 &&
            (wornOn || hasPreview || job?.status === "failed") && (
              <Button
                variant="secondary"
                disabled={refreshDisabled}
                onClick={choose}
              >
                {wornOn
                  ? "Create illustration"
                  : hasPreview
                    ? "Refresh preview"
                    : "Retry preview"}
              </Button>
            )}
        </ButtonContainer>
      )}
      {open && (
        <Dialog
          open
          title="Preview this outfit on you"
          aria-label="Preview this outfit on you"
          onClose={task.pending ? undefined : () => setOpen(false)}
        >
          <form onSubmit={generate}>
            <Stack gap={16}>
              <SelectField
                label="Main reference photo"
                required
                value={main}
                onChange={(e) => {
                  setMain(e.target.value);
                  setExtras((views) =>
                    views.filter((id) => id !== e.target.value),
                  );
                }}
              >
                {references.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                    {p.is_default ? " · Default" : ""}
                  </option>
                ))}
              </SelectField>
              {chosen?.photo_url && (
                <div className="edit-photo">
                  <img src={chosen.photo_url} alt={chosen.label} />
                </div>
              )}
              {references.length > 1 && (
                <CheckboxGroup
                  label="Additional views"
                  options={references
                    .filter((p) => p.id !== main)
                    .map((p) => ({
                      value: p.id,
                      label: p.label,
                      hint: referenceViews[p.view_kind],
                      disabled: extras.length >= 15 && !extras.includes(p.id),
                    }))}
                  value={extras}
                  onChange={setExtras}
                />
              )}
              <Paragraph size="sm" color="muted">
                Generating sends the selected photos and outfit details to
                OpenAI and uses your monthly AI budget.
              </Paragraph>
              <ErrorNote message={task.error} />
              <ButtonContainer align="end">
                <Button
                  type="submit"
                  loading={task.pending}
                  disabled={!chosen || active}
                >
                  Generate preview
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={task.pending}
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </Button>
              </ButtonContainer>
            </Stack>
          </form>
        </Dialog>
      )}
    </Stack>
  );
}
