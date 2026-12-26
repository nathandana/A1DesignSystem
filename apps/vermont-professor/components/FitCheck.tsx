"use client";
import { useState } from "react";
import { fitSwapLink, type FitAdvice } from "../lib/fit-advice";
import type { Garment, Workspace } from "../lib/wardrobe";
import {
  Button,
  CheckboxGroup,
  ErrorNote,
  Heading,
  Link,
  Paragraph,
  Stack,
  TextareaField,
  TextField,
  jsonPost,
  useAction,
  type Api,
} from "./ui";
import { resizePhoto } from "./resize-photo";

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
    [context, setContext] = useState(""),
    [original, setOriginal] = useState(""),
    [feedback, setFeedback] = useState(""),
    [approved, setApproved] = useState(false),
    [saved, setSaved] = useState(false),
    [id, setId] = useState("");
  const task = useAction();
  function evaluate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    void task.run(async () => {
      form.set("mode", "fit");
      if (garment) form.set("garment", garment.id);
      const f = form.get("photo");
      if (f instanceof File && f.size) form.set("photo", await resizePhoto(f));
      const response = await api<FitAdvice>("style-studio", {
        method: "POST",
        body: form,
      });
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
  return (
    <Stack gap={16} align="start">
      <Heading as={garment ? "h2" : "h1"}>
        {garment ? "Evaluate this garment" : "Fit check"}
      </Heading>
      <form onSubmit={evaluate}>
        <Stack gap={12}>
          <TextField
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
            disabled={!data.aiEnabled}
            loading={task.pending}
          >
            Evaluate fit and style
          </Button>
        </Stack>
      </form>
      {advice && (
        <Stack gap={12}>
          <Heading as="h2" size="md">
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
            disabled={task.pending || saved || !feedback.trim()}
            onClick={() =>
              void task.run(async () => {
                await api(
                  "style-studio",
                  jsonPost({
                    action: "correct",
                    id,
                    prompt: original,
                    answer: [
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
        </Stack>
      )}
      <ErrorNote message={task.error} />
    </Stack>
  );
}
