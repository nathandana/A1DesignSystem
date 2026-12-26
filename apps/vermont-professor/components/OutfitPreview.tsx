"use client";
import { LoadingState } from "./LoadingState";
import { useId, useEffect, useRef, useState, type ReactNode } from "react";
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
  mobileHeader,
  api,
  refresh,
}: Actions & {
  outfit: Pick<Outfit, "id" | "preview_url">;
  references: ReferencePhoto[];
  aiEnabled: boolean;
  instructions: string;
  wornOn?: string;
  previewPending?: boolean;
  mobileHeader?: (image: {
    edit: () => void;
    refresh: () => void;
    disabled: boolean;
    triggerId: string;
  }) => ReactNode;
}) {
  const formId = useId();
  const [open, setOpen] = useState(false);
  const [angle, setAngle] = useState("front"),
    [shown, setShown] = useState("front"),
    [views, setViews] = useState<Record<string, string>>({}),
    [comparisonNote, setComparisonNote] = useState("");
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
    let current = true;
    if (hasPreview && !wornOn)
      api<{ views: Record<string, string> }>(
        "outfit-previews?views=1&outfit=" + outfit.id,
      )
        .then((r) => {
          if (current) setViews(r.views ?? {});
        })
        .catch((e) => {
          if (current) setStatusError(e.message);
        });
    return () => {
      current = false;
    };
  }, [api, outfit.id, outfit.preview_url, hasPreview, wornOn, job?.status]);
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
    void poll(
      Boolean(!wornOn && referenceVersion && !requestId.current && !hasPreview),
    );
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
    setAngle("front");
    setMain(defaultPhoto?.id ?? "");
    setExtras([]);
    setOpen(true);
  }
  async function requestPreview(referenceIds: string[], angle = "front") {
    requestId.current ??= crypto.randomUUID();
    try {
      const result = await api<{ job: Job }>(
        "outfit-previews",
        jsonPost({
          outfit: outfit.id,
          request_id: requestId.current,
          references: referenceIds,
          angle,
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
      await requestPreview(
        [main, ...extras.filter((id) => id !== main)],
        angle,
      );
      setShown(angle);
      setOpen(false);
    });
  }
  const chosen = references.find((r) => r.id === main);
  const overlay = hasPreview && !wornOn;
  const refreshDisabled =
    !aiEnabled ||
    !references.length ||
    active ||
    task.pending ||
    (Boolean(wornOn) && checking);
  const instructionsButton = !wornOn && (
    <ImageInstructions
      trigger={
        mobileHeader
          ? (edit, triggerId) =>
              mobileHeader({
                edit,
                triggerId,
                refresh: choose,
                disabled: refreshDisabled,
              })
          : undefined
      }
      iconOnly={overlay}
      onNotice={overlay || mobileHeader ? setInstructionNotice : undefined}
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
  return (
    <Stack
      as="section"
      aria-label="Outfit preview"
      className="outfit-preview-section"
      gap={12}
      align="start"
    >
      {mobileHeader && instructionsButton}
      {outfit.preview_url ? (
        <OutfitPreviewImage
          src={views[shown] || outfit.preview_url}
          angle={views[shown] ? shown : "front"}
          wornOn={wornOn}
          onUnavailable={refresh}
          controls={
            overlay &&
            !mobileHeader && (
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
      {!wornOn && Object.keys(views).length > 0 && (
        <Stack gap={8} className="preview-views">
          <SelectField
            label="Outfit view"
            value={views[shown] ? shown : "front"}
            onChange={(e) => setShown(e.target.value)}
          >
            <option value="front">Front</option>
            {Object.keys(views).map((v) => (
              <option key={v} value={v}>
                {v === "comparison"
                  ? "Additional reference comparison"
                  : v === "back"
                    ? "Back"
                    : "Side"}
              </option>
            ))}
          </SelectField>
          {shown === "comparison" && views.comparison && (
            <>
              <figure className="catalog-figure">
                <img
                  src={outfit.preview_url}
                  alt="Original front preview for comparison"
                />
                <figcaption>Original front preview</figcaption>
              </figure>
              <Paragraph size="sm">
                Which better captures the wearer and the clothing?
              </Paragraph>
              <ButtonContainer>
                {["Original references", "Additional references"].map(
                  (choice) => (
                    <Button
                      key={choice}
                      size="sm"
                      variant="secondary"
                      disabled={task.pending}
                      onClick={() =>
                        void task.run(async () => {
                          await api(
                            "style-studio",
                            jsonPost({
                              action: "likeness",
                              id: crypto.randomUUID(),
                              outfit: outfit.id,
                              choice,
                            }),
                          );
                          setComparisonNote(
                            "Saved your preference for " +
                              choice.toLowerCase() +
                              ".",
                          );
                        })
                      }
                    >
                      {choice}
                    </Button>
                  ),
                )}
              </ButtonContainer>
              {comparisonNote && (
                <Paragraph role="status">{comparisonNote}</Paragraph>
              )}
            </>
          )}
        </Stack>
      )}
      {instructionNotice && (
        <Paragraph size="sm" role="status">
          {instructionNotice}
        </Paragraph>
      )}
      {(active ||
        (checking && aiEnabled && referenceVersion && !hasPreview)) && (
        <div
          className={
            !hasPreview
              ? "image-generating portrait-placeholder"
              : "image-generating generation-status"
          }
        >
          <LoadingState
            title="Creating your outfit preview"
            description="You can leave this page and come back."
          />
        </div>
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
          <Link as={NextLink} href="/settings/reference-photos">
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
      {!overlay && !mobileHeader && (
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
          footer={
            <ButtonContainer align="end">
              <Button
                type="submit"
                form={formId}
                loading={task.pending}
                disabled={
                  !chosen ||
                  active ||
                  (angle === "comparison" && !extras.length)
                }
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
          }
        >
          <form id={formId} onSubmit={generate}>
            <Stack gap={16}>
              {hasPreview && !wornOn && (
                <SelectField
                  label="Generate a view"
                  value={angle}
                  onChange={(e) => setAngle(e.target.value)}
                >
                  <option value="front">Front</option>
                  <option value="side">Side</option>
                  <option value="back">Back</option>
                  {references.length > 1 && (
                    <option value="comparison">
                      Compare additional references
                    </option>
                  )}
                </SelectField>
              )}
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
            </Stack>
          </form>
        </Dialog>
      )}
    </Stack>
  );
}
