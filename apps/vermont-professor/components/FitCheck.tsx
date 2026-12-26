"use client";
import { OutfitPreviewImage } from "./OutfitPreviewImage";
import { StylistSplit } from "./StylistSplit";
import { LoadingState } from "./LoadingState";
import { useEffect, useRef, useState } from "react";
import { fitSwapLink, type FitAdvice } from "../lib/fit-advice";
import type { Garment, Workspace } from "../lib/wardrobe";
import {
  Button,
  Card,
  CheckboxGroup,
  ErrorNote,
  Heading,
  Link,
  MessageEmptyState,
  Paragraph,
  Stack,
  TextareaField,
  TextField,
  jsonPost,
  useAction,
  type Api,
} from "./ui";
import { resizePhoto } from "./resize-photo";

function FitPhoto({ file }: { file: File }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return src ? (
    <OutfitPreviewImage src={src} photoLabel="Fit check photo" />
  ) : null;
}

function FitAdjustment({
  advice,
  garments,
}: {
  advice: FitAdvice;
  garments: Garment[];
}) {
  const swap = fitSwapLink(advice, garments);
  const link = swap && <Link href={swap.href}>{swap.label}</Link>;
  if (swap?.index === undefined)
    return (
      <>
        <Paragraph>{advice.adjustment}</Paragraph>
        {link}
      </>
    );
  return (
    <Paragraph>
      {advice.adjustment.slice(0, swap.index)}
      {link}
      {advice.adjustment.slice(swap.index + swap.label.length)}
    </Paragraph>
  );
}

export function FitCheck({
  api,
  data,
  garment,
}: {
  api: Api;
  data: Workspace;
  garment?: Garment;
}) {
  const [advice, setAdvice] = useState<FitAdvice | null>(null),
    [photo, setPhoto] = useState<File | null>(null),
    [context, setContext] = useState(""),
    [original, setOriginal] = useState(""),
    [feedback, setFeedback] = useState(""),
    [approved, setApproved] = useState(false),
    [saved, setSaved] = useState(false),
    [id, setId] = useState("");
  const assessment = useAction(),
    correction = useAction();
  const photoInput = useRef<HTMLInputElement>(null);
  const resultRegion = useRef<HTMLElement>(null);
  const returning = useRef(false);
  useEffect(() => {
    if (garment || assessment.pending) return;
    if (advice) resultRegion.current?.focus();
    else if (returning.current) {
      returning.current = false;
      photoInput.current?.focus();
    }
  }, [advice, garment, assessment.pending]);

  function evaluate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    void assessment.run(async () => {
      form.set("mode", "fit");
      if (garment) form.set("garment", garment.id);
      const f = form.get("photo");
      const submitted =
        f instanceof File && f.size ? await resizePhoto(f) : null;
      if (submitted) form.set("photo", submitted);
      const response = await api<FitAdvice>("style-studio", {
        method: "POST",
        body: form,
      });
      setPhoto(submitted);
      setAdvice(response);
      setOriginal(
        context || "Fit check" + (garment ? " for " + garment.name : ""),
      );
      setId(crypto.randomUUID());
      setSaved(false);
      setFeedback("");
      setApproved(false);
    });
  }
  const form = (
    <form onSubmit={evaluate}>
      <Stack gap={12}>
        <TextField
          ref={photoInput}
          name="photo"
          label={
            garment?.photo_path
              ? "Use a different photo (optional)"
              : "Garment or outfit photo"
          }
          type="file"
          accept="image/*"
          capture="environment"
          required={!garment?.photo_path}
        />
        <TextareaField
          name="prompt"
          label="What would you like feedback on?"
          value={context}
          onChange={(e) => setContext(e.target.value)}
          rows={2}
          maxLength={1200}
        />
        <Button
          type="submit"
          disabled={!data.aiEnabled || correction.pending}
          loading={assessment.pending}
        >
          Evaluate fit and style
        </Button>
      </Stack>
    </form>
  );
  const result = assessment.pending ? (
    <LoadingState
      title="Evaluating your photo"
      description="Your fit and style feedback will appear here."
    />
  ) : advice ? (
    <Stack gap={12}>
      <Heading as={garment ? "h3" : "h2"} size="lg">
        {advice.rating === null
          ? "Fit rating unavailable"
          : "Fit rating · " + advice.rating + " out of 10"}
      </Heading>
      <Heading as="h3" size="sm">
        What works
      </Heading>
      <Paragraph>{advice.works}</Paragraph>
      <Heading as="h3" size="sm">
        One adjustment
      </Heading>
      <FitAdjustment advice={advice} garments={data.garments} />
      {advice.uncertainty && (
        <Paragraph size="sm" color="muted">
          {advice.uncertainty}
        </Paragraph>
      )}
      {garment ? (
        <>
          <TextareaField
            label="Correct this advice"
            value={feedback}
            onChange={(e) => {
              setFeedback(e.target.value);
              if (saved) {
                setId(crypto.randomUUID());
                setSaved(false);
              }
            }}
            rows={2}
            maxLength={1200}
          />
          <CheckboxGroup
            label="Learning preferences"
            options={[
              {
                value: "training",
                label: "Approve this example for future model training",
              },
            ]}
            value={approved ? ["training"] : []}
            onChange={(v) => setApproved(v.includes("training"))}
          />
          <Button
            variant="secondary"
            disabled={correction.pending || saved || !feedback.trim()}
            onClick={() =>
              void correction.run(async () => {
                await api(
                  "style-studio",
                  jsonPost({
                    action: "correct",
                    id,
                    prompt: original,
                    answer: [
                      advice.rating !== null &&
                        "Fit rating: " + advice.rating + " out of 10",
                      advice.works,
                      advice.adjustment,
                      advice.uncertainty,
                    ]
                      .filter(Boolean)
                      .join("\n"),
                    preferred: feedback,
                    approvedForTraining: approved,
                  }),
                );
                setSaved(true);
              })
            }
          >
            Save correction
          </Button>
          {saved && (
            <Paragraph role="status">
              Correction saved for future fit checks.
            </Paragraph>
          )}
        </>
      ) : (
        <Button
          variant="secondary"
          onClick={() => {
            returning.current = true;
            setPhoto(null);
            setAdvice(null);
          }}
        >
          Redo fit check
        </Button>
      )}
    </Stack>
  ) : null;
  const assessmentView =
    advice && photo && !assessment.pending ? (
      <StylistSplit>
        <FitPhoto file={photo} />
        {result}
      </StylistSplit>
    ) : (
      result
    );
  return (
    <Stack gap={16}>
      <Heading as={garment ? "h2" : "h1"}>
        {garment ? "Evaluate this garment" : "Fit check"}
      </Heading>
      {garment ? (
        <>
          {form}
          {assessmentView}
        </>
      ) : (
        <>
          <div hidden={!!advice || assessment.pending}>
            <StylistSplit>
              <Card>{form}</Card>
              <section aria-label="Fit assessment">
                <MessageEmptyState
                  scale="section"
                  icon="checkroom"
                  title="No fit assessment yet"
                  description="Add a photo to see what works and one adjustment to try."
                />
              </section>
            </StylistSplit>
          </div>
          {(advice || assessment.pending) && (
            <section
              ref={resultRegion}
              tabIndex={-1}
              aria-label="Fit assessment"
            >
              {assessmentView}
            </section>
          )}
        </>
      )}
      <ErrorNote message={assessment.error || correction.error} />
    </Stack>
  );
}
