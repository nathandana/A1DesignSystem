"use client";
import { useId, useState } from "react";
import type { GarmentDraft } from "../lib/studio";
import {
  Button,
  ButtonContainer,
  Dialog,
  ErrorNote,
  Stack,
  TextareaField,
  TextField,
  useAction,
  type Api,
} from "./ui";
import { resizePhoto } from "./resize-photo";
export function PromptGarment({
  api,
  manual,
  review,
  close,
}: {
  api: Api;
  manual: () => void;
  review: (d: GarmentDraft, photo?: File) => void;
  close: () => void;
}) {
  const formId = useId();
  const task = useAction(),
    [prompt, setPrompt] = useState("");
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void task.run(async () => {
      form.set("mode", "garment");
      const f = form.get("photo");
      const photo =
        f instanceof File && f.size ? await resizePhoto(f) : undefined;
      if (photo) form.set("photo", photo);
      const draft = await api<GarmentDraft>("style-studio", {
        method: "POST",
        body: form,
      });
      review(draft, photo);
    });
  }
  return (
    <Dialog
      open
      title="Add garment"
      aria-label="Add garment"
      onClose={task.pending ? undefined : close}
      footer={
        <ButtonContainer align="end">
          <Button type="submit" form={formId} loading={task.pending}>
            Draft garment details
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={task.pending}
            onClick={close}
          >
            Cancel
          </Button>
        </ButtonContainer>
      }
    >
      <form id={formId} onSubmit={submit}>
        <Stack gap={16}>
          <TextareaField
            name="prompt"
            label="Describe the garment"
            hint="Include the color, material, cut or any details from the label."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            maxLength={1200}
            required
            rows={3}
          />
          <TextField
            name="photo"
            label="Garment photo (optional)"
            type="file"
            accept="image/*"
          />
          <ErrorNote message={task.error} />
          <Button
            type="button"
            variant="secondary"
            disabled={task.pending}
            onClick={manual}
          >
            Enter manually
          </Button>
        </Stack>
      </form>
    </Dialog>
  );
}
