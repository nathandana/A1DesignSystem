"use client";
import { useEffect, useRef, useState } from "react";
import { relevantSizing, type Sizing } from "../lib/sizing";
import type { ItemEvaluation } from "../lib/studio";
import type { Workspace } from "../lib/wardrobe";
import { GarmentForm } from "./Wardrobe";
import { resizePhoto } from "./resize-photo";
import {
  Button,
  ButtonContainer,
  DefinitionList,
  ErrorNote,
  Grid,
  Heading,
  Link,
  Paragraph,
  Stack,
  TextareaField,
  TextField,
  useAction,
  type Actions,
} from "./ui";

export function ShoppingEvaluator({
  api,
  refresh,
  data,
}: Actions & { data: Workspace }) {
  const [file, setFile] = useState<File>();
  const [photoUrl, setPhotoUrl] = useState("");
  const [profile, setProfile] = useState<Sizing>();
  useEffect(() => {
    let active = true;
    api<Sizing>("sizing")
      .then((p) => {
        if (active) setProfile(p);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [api]);
  const [note, setNote] = useState("");
  const [evaluation, setEvaluation] = useState<ItemEvaluation>();
  const [reviewing, setReviewing] = useState(false);
  const [saved, setSaved] = useState(false);
  const result = useRef<HTMLElement>(null);
  const task = useAction();

  useEffect(() => {
    if (!file) {
      setPhotoUrl("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPhotoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => {
    if (evaluation) result.current?.focus();
  }, [evaluation]);

  function evaluate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    void task.run(async () => {
      setEvaluation(undefined);
      const form = new FormData();
      form.set("mode", "evaluate");
      form.set("prompt", note);
      form.set("photo", await resizePhoto(file));
      setEvaluation(
        await api<ItemEvaluation>("style-studio", {
          method: "POST",
          body: form,
        }),
      );
    });
  }
  function clearResult() {
    setEvaluation(undefined);
    setSaved(false);
  }
  const recommendation =
    evaluation && (evaluation.shouldBuy ? "Buy this item." : "Skip this item.");
  const wardrobeAction = saved ? (
    <Paragraph role="status">Added to Wardrobe.</Paragraph>
  ) : (
    <Button
      variant="secondary"
      aria-haspopup="dialog"
      disabled={task.pending || (!file && !note.trim())}
      onClick={() => setReviewing(true)}
    >
      Add to wardrobe
    </Button>
  );

  return (
    <Stack gap={24}>
      <Stack gap={8} align="start">
        <Link href="/wishlist?tab=shopping">Back to shopping</Link>
        <Heading as="h1">Evaluate an item</Heading>
        <Link href="/settings/sizing">Your measurements and sizes</Link>
      </Stack>
      <Grid columns={{ xs: 1, md: 2 }} gap={24} alignItems="start">
        <form onSubmit={evaluate}>
          <Stack gap={16}>
            <TextField
              type="file"
              accept="image/*"
              label="Item photo"
              hint="Choose or take a photo of the garment or its label."
              required
              disabled={task.pending}
              onChange={(event) => {
                setFile(event.target.files?.[0]);
                clearResult();
              }}
            />
            {photoUrl && (
              <img
                className="shopping-evaluator-photo"
                src={photoUrl}
                alt="Item selected for evaluation"
              />
            )}
            <TextareaField
              label="Price, label or fit questions"
              value={note}
              rows={2}
              maxLength={1200}
              disabled={task.pending}
              onChange={(event) => {
                setNote(event.target.value);
                clearResult();
              }}
            />
            <ErrorNote message={task.error} />
            <ButtonContainer>
              <Button type="submit" disabled={!file} loading={task.pending}>
                Evaluate photo
              </Button>
              {!evaluation && wardrobeAction}
            </ButtonContainer>
          </Stack>
        </form>
        {evaluation && (
          <section ref={result} tabIndex={-1} aria-labelledby="evaluated-item">
            <Stack gap={16}>
              <Heading as="h2" id="evaluated-item">
                {evaluation.name}
              </Heading>
              <DefinitionList
                direction="column"
                items={[
                  {
                    label: "Purchase recommendation",
                    value: (
                      <>
                        <strong>{recommendation}</strong> {evaluation.advice}
                      </>
                    ),
                  },
                  {
                    label: "Purchase score",
                    value: (
                      <strong>{evaluation.purchaseScore} out of 10</strong>
                    ),
                  },
                  {
                    label: "Identification confidence",
                    value: (
                      <>
                        <strong>{evaluation.identificationConfidence}%</strong>
                        {" · "}
                        {evaluation.identificationEvidence}
                      </>
                    ),
                  },
                ]}
              />
              <DefinitionList
                items={[
                  ["Brand", evaluation.brand],
                  ["Size", evaluation.size],
                  ...(profile &&
                  relevantSizing(profile, evaluation.category, evaluation.name)
                    .length
                    ? [
                        [
                          "Your saved size",
                          relevantSizing(
                            profile,
                            evaluation.category,
                            evaluation.name,
                          ).join(" · "),
                        ],
                      ]
                    : []),
                  ["Fit", evaluation.fit],
                  ["Condition", evaluation.condition],
                ].map(([label, value]) => ({
                  label,
                  value: value || "Unconfirmed",
                }))}
              />
              <ButtonContainer>{wardrobeAction}</ButtonContainer>
            </Stack>
          </section>
        )}
      </Grid>
      {reviewing && (
        <GarmentForm
          api={api}
          refresh={async () => {
            await refresh();
            setSaved(true);
          }}
          garment={null}
          garments={data.garments}
          customCategories={data.customCategories}
          draftPhoto={file}
          draft={{
            ...evaluation,
            note: [
              note.trim(),
              evaluation &&
                `${recommendation} Purchase score ${evaluation.purchaseScore} out of 10. Identification confidence ${evaluation.identificationConfidence}%.`,
              evaluation?.advice,
              evaluation?.identificationEvidence,
              evaluation?.fit,
              evaluation?.note,
            ]
              .filter(Boolean)
              .join("\n")
              .slice(0, 1200),
            tags: [
              ...new Set([...(evaluation?.tags ?? []), "Under evaluation"]),
            ],
          }}
          close={() => setReviewing(false)}
        />
      )}
    </Stack>
  );
}
