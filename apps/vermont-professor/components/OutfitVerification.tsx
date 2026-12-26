"use client";
import { LoadingState } from "./LoadingState";
import { useEffect, useId, useRef, useState } from "react";
import {
  localDay,
  reviewLabels,
  slotLabels,
  type GarmentFeedback,
  type ReviewOutcome,
  type ReviewSuggestion,
  type Workspace,
} from "../lib/wardrobe";
import {
  Autocomplete,
  Button,
  ButtonContainer,
  ChoiceGroup,
  Dialog,
  ErrorNote,
  Heading,
  Paragraph,
  SelectField,
  Stack,
  TextareaField,
  TextField,
  jsonPost,
  useAction,
  type Api,
} from "./ui";

const choices = Object.entries(reviewLabels).map(([value, label]) => ({
  value,
  label,
}));
export function reviewDate(day: string) {
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(day + "T12:00:00"));
}

function ReviewForm({
  suggestion,
  garments,
  api,
  saved,
  task,
  formId,
  onCanSave,
}: {
  suggestion: ReviewSuggestion;
  garments: Workspace["garments"];
  api: Api;
  saved: () => Promise<void>;
  task: ReturnType<typeof useAction>;
  formId: string;
  onCanSave: (ready: boolean) => void;
}) {
  const review = suggestion.review;
  const [outcome, setOutcome] = useState<ReviewOutcome | "">(
    review?.outcome ?? (suggestion.feedback != null ? "as_suggested" : ""),
  );
  const [ids, setIds] = useState(
    (review?.outcome === "changed" ? review.actual : suggestion.suggested).map(
      (p) => p.id,
    ),
  );
  const [changes, setChanges] = useState(review?.changes ?? "");
  const [feeling, setFeeling] = useState(
    review?.feeling ?? suggestion.feedback ?? "",
  );
  const [notes, setNotes] = useState<Record<string, string>>(
    review?.item_notes ?? {},
  );
  const [noteId, setNoteId] = useState("");
  const request = useRef<string | null>(null);
  const canSave = !!outcome && (outcome !== "changed" || ids.length > 0);
  useEffect(() => onCanSave(canSave), [canSave, onCanSave]);
  const actualIds =
    outcome === "skipped"
      ? []
      : outcome === "changed"
        ? ids
        : suggestion.suggested.map((p) => p.id);
  const pieces = new Map(suggestion.suggested.map((p) => [p.id, p]));
  for (const id of actualIds) {
    const garment = garments.find((g) => g.id === id);
    if (garment && !pieces.has(id)) pieces.set(id, garment);
  }
  return (
    <form
      id={formId}
      onChange={() => {
        request.current = null;
      }}
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSave) return;
        void task.run(async () => {
          request.current ??= crypto.randomUUID();
          await api("outfit-reviews", {
            ...jsonPost({
              outfit: suggestion.id,
              previous: review?.version,
              request: request.current,
              outcome,
              ids: actualIds,
              changes: outcome === "as_suggested" ? "" : changes,
              feeling,
              item_notes: Object.fromEntries(
                Object.entries(notes).filter(
                  ([id, value]) => pieces.has(id) && value.trim(),
                ),
              ),
            }),
            method: "PUT",
          });
          await saved();
        });
      }}
    >
      <Stack gap={16}>
        <Stack gap={4}>
          <Heading as="h3" size="sm">
            Suggested pieces
          </Heading>
          <Paragraph>
            {suggestion.suggested.map((p) => p.name).join(", ") ||
              "No saved pieces"}
          </Paragraph>
        </Stack>
        <ChoiceGroup
          label="Did you wear this outfit?"
          name="wear-outcome"
          required
          options={choices}
          size="compact"
          columns={{ xs: 1, sm: 3 }}
          value={outcome}
          onChange={(value) => {
            if (typeof value === "string" && Object.hasOwn(reviewLabels, value))
              setOutcome(value as ReviewOutcome);
          }}
        />
        {outcome === "changed" && (
          <Autocomplete
            multiple
            label="Pieces you actually wore"
            maxVisible={10}
            hint="Remove anything you left out and add anything you wore instead."
            value={ids}
            options={garments.map((g) => ({
              value: g.id,
              label: g.name,
              group: slotLabels[g.category],
            }))}
            onChange={(values) => {
              if (Array.isArray(values)) {
                request.current = null;
                setIds(values);
              }
            }}
          />
        )}
        {(outcome === "changed" || outcome === "skipped") && (
          <TextareaField
            label={
              outcome === "skipped" ? "Why did you skip it?" : "What changed?"
            }
            rows={2}
            maxLength={800}
            value={changes}
            onChange={(e) => setChanges(e.target.value)}
          />
        )}
        <TextareaField
          label="How did you feel?"
          rows={2}
          maxLength={800}
          value={feeling}
          onChange={(e) => setFeeling(e.target.value)}
        />
        {!!pieces.size && (
          <Stack gap={8}>
            <SelectField
              label="Add a note about a garment"
              value={pieces.has(noteId) ? noteId : ""}
              onChange={(e) => setNoteId(e.target.value)}
            >
              <option value="">Choose a garment (optional)</option>
              {[...pieces.values()].map((g) => (
                <option value={g.id} key={g.id}>
                  {g.name}
                  {notes[g.id]?.trim() ? " · has a note" : ""}
                </option>
              ))}
            </SelectField>
            {pieces.has(noteId) && (
              <TextareaField
                label={"Note for " + pieces.get(noteId)!.name}
                rows={2}
                maxLength={400}
                value={notes[noteId] ?? ""}
                onChange={(e) =>
                  setNotes({ ...notes, [noteId]: e.target.value })
                }
              />
            )}
          </Stack>
        )}
        <ErrorNote message={task.error} />
      </Stack>
    </form>
  );
}

export function OutfitVerification({
  outfit,
  api,
  garments,
  close,
  saved,
}: {
  outfit: string | null;
  api: Api;
  garments: Workspace["garments"];
  close: () => void;
  saved: () => Promise<void>;
}) {
  const task = useAction();
  const formId = useId();
  const [canSave, setCanSave] = useState(false);
  const [day, setDay] = useState(localDay());
  const [suggestions, setSuggestions] = useState<ReviewSuggestion[] | null>(
    null,
  );
  const [id, setId] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    let current = true;
    setSuggestions(null);
    setError("");
    if (outfit || day)
      void api<ReviewSuggestion[]>(
        "outfit-reviews?" + (outfit ? "outfit=" + outfit : "day=" + day),
      )
        .then((rows) => {
          if (current) {
            setSuggestions(rows);
            setId(rows[0]?.id ?? "");
          }
        })
        .catch((e) => {
          if (current) setError(e.message);
        });
    return () => {
      current = false;
    };
  }, [api, outfit, day]);
  const current = suggestions?.find((o) => o.id === id);
  return (
    <Dialog
      open
      title="Verify an outfit"
      aria-label="Verify an outfit"
      onClose={task.pending ? undefined : close}
      footer={
        <ButtonContainer align="end">
          {current && (
            <Button
              type="submit"
              form={formId}
              loading={task.pending}
              disabled={!canSave}
            >
              Save verification
            </Button>
          )}
          <Button disabled={task.pending} variant="secondary" onClick={close}>
            {current ? "Cancel" : "Close"}
          </Button>
        </ButtonContainer>
      }
    >
      <Stack gap={16}>
        {outfit ? (
          current && <Paragraph>{reviewDate(current.day)}</Paragraph>
        ) : (
          <TextField
            type="date"
            label="Outfit date"
            disabled={task.pending}
            max={localDay()}
            value={day}
            onChange={(e) => {
              setSuggestions(null);
              setDay(e.target.value);
            }}
          />
        )}
        {suggestions && suggestions.length > 1 && (
          <SelectField
            label="Saved outfit"
            disabled={task.pending}
            value={id}
            onChange={(e) => setId(e.target.value)}
          >
            {suggestions.map((o, i) => (
              <option key={o.id} value={o.id}>
                {i + 1}.{" "}
                {o.occasion || o.suggested.map((p) => p.name).join(", ")}
                {o.review ? " · verified" : ""}
              </option>
            ))}
          </SelectField>
        )}
        <ErrorNote message={error} />
        {current ? (
          <ReviewForm
            key={current.id}
            suggestion={current}
            garments={garments}
            api={api}
            saved={saved}
            task={task}
            formId={formId}
            onCanSave={setCanSave}
          />
        ) : !suggestions && !error && (day || outfit) ? (
          <LoadingState title="Loading outfits for this date" />
        ) : (
          <Paragraph role="status">
            {suggestions
              ? "No saved outfit for this date."
              : error
                ? ""
                : "Choose an outfit date."}
          </Paragraph>
        )}
      </Stack>
    </Dialog>
  );
}

export function GarmentWearNotes({ id, api }: { id: string; api: Api }) {
  const [entries, setEntries] = useState<GarmentFeedback[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    let current = true;
    void api<GarmentFeedback[]>("outfit-reviews?garment=" + id)
      .then((rows) => {
        if (current) setEntries(rows);
      })
      .catch((e) => {
        if (current) setError(e.message);
      });
    return () => {
      current = false;
    };
  }, [api, id]);
  if (error) return <ErrorNote message={error} />;
  if (!entries.length) return null;
  return (
    <Stack as="section" gap={12} aria-label="Wear feedback">
      <Heading as="h3" size="sm">
        Wear feedback
      </Heading>
      {entries.map((e) => (
        <Stack key={e.outfit} gap={4}>
          <Paragraph weight="semibold">
            {reviewDate(e.day)} · {e.worn ? "Worn" : "Left out"}
          </Paragraph>
          {e.garment_note && <Paragraph>{e.garment_note}</Paragraph>}
          {e.combination.length > 0 && (
            <Paragraph size="sm">
              Outfit · {e.combination.map((p) => p.name).join(", ")}
            </Paragraph>
          )}
          {e.changes && (
            <Paragraph size="sm">What changed · {e.changes}</Paragraph>
          )}
          {e.feeling && (
            <Paragraph size="sm">How it felt · {e.feeling}</Paragraph>
          )}
        </Stack>
      ))}
    </Stack>
  );
}
