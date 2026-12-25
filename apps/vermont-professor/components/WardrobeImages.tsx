"use client";
import { useEffect, useRef, useState } from "react";
import type { Garment } from "../lib/wardrobe";
import {
  Button,
  ButtonContainer,
  Dialog,
  ErrorNote,
  Paragraph,
  Stack,
  TextareaField,
  TextField,
  useAction,
  type Actions,
} from "./ui";
import { resizePhoto } from "./resize-photo";

type Job = { id: string; status: string; message: string | null };
export function GarmentImageEditor({
  garment,
  api,
  refresh,
  back,
}: Actions & { garment: Garment; back: () => void }) {
  const [job, setJob] = useState<Job | null>(null);
  const [checking, setChecking] = useState(true);
  const [statusError, setStatusError] = useState("");
  const [reload, readAgain] = useState(0);
  const lastComplete = useRef<string | null>(null);
  const requestId = useRef<string | null>(null);
  const task = useAction();
  const [instruction, setInstruction] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const working = job?.status === "queued" || job?.status === "running";
  useEffect(() => {
    let current = true;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const { job: latest } = await api<{ job: Job | null }>(
          "garment-images?garment=" + garment.id,
        );
        if (!current) return;
        setJob(latest);
        setChecking(false);
        setStatusError("");
        if (latest?.status === "queued" || latest?.status === "running") {
          timer = setTimeout(poll, 3500);
          return;
        }
        if (
          latest?.status === "completed" &&
          latest.id !== lastComplete.current
        ) {
          lastComplete.current = latest.id;
          await refresh();
        }
        if (latest && latest.id === requestId.current) {
          requestId.current = null;
          if (latest.status === "completed") {
            setInstruction("");
            if (file.current) file.current.value = "";
          }
        }
      } catch {
        if (current) {
          setChecking(false);
          setStatusError(
            "Couldn’t check the image status. Reopen the editor or try again.",
          );
        }
      }
    }
    void poll();
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [garment.id, api, refresh, reload]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await task.run(async () => {
      const form = new FormData();
      requestId.current ??= crypto.randomUUID();
      form.set("garment_id", garment.id);
      form.set("request_id", requestId.current);
      form.set("instruction", instruction);
      const photo = file.current?.files?.[0];
      if (photo) form.set("reference", await resizePhoto(photo));
      const response = await api<{ job: Job }>("garment-images", {
        method: "POST",
        body: form,
      });
      setJob(response.job);
      readAgain((n) => n + 1);
    });
  }
  return (
    <Stack gap={16}>
      <Paragraph weight="semibold">{garment.name}</Paragraph>
      {(garment.generated_url || garment.photo_url) && (
        <figure className="catalog-figure">
          <img
            src={garment.generated_url || garment.photo_url}
            alt={garment.name}
          />
          <Paragraph as="figcaption" size="sm" color="muted">
            {garment.generated_url
              ? "AI illustration"
              : "Original garment photo"}
          </Paragraph>
        </figure>
      )}
      {(!garment.generated_url || garment.source_details?.description) && (
        <Paragraph color="muted" size="sm">
          {garment.source_details?.description || garment.note || garment.name}
        </Paragraph>
      )}
      <form onSubmit={submit}>
        <Stack gap={16}>
          <TextareaField
            label="Describe a change (optional)"
            hint="For example, make the weave finer and the buttons dark brown."
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            maxLength={1000}
            rows={2}
            disabled={working || task.pending}
          />
          <TextField
            ref={file}
            type="file"
            accept="image/*"
            label="Reference photo (optional)"
            hint="Use a photo, a description or both. OpenAI uses the saved garment details as well."
            disabled={working || task.pending}
          />
          <Paragraph role="status" size="sm">
            {working
              ? "Creating your image. You can close this editor and come back."
              : job?.status === "completed"
                ? "The current illustration is saved in your wardrobe."
                : ""}
          </Paragraph>
          <ErrorNote
            message={
              task.error ||
              statusError ||
              (job?.status === "failed"
                ? job.message || "Image generation failed."
                : "")
            }
          />
          <ButtonContainer align="end">
            <Button
              type="submit"
              loading={task.pending || working}
              disabled={checking || Boolean(statusError)}
            >
              {garment.generated_url ? "Regenerate image" : "Generate image"}
            </Button>
            {statusError && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => readAgain((n) => n + 1)}
              >
                Check status
              </Button>
            )}
            <Button type="button" variant="secondary" onClick={back}>
              Back to garment
            </Button>
          </ButtonContainer>
        </Stack>
      </form>
    </Stack>
  );
}
export function InventoryImport({
  api,
  refresh,
  close,
  imported,
}: Actions & { close: () => void; imported: (note: string) => void }) {
  const task = useAction();
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void task.run(async () => {
      const r = await api<{ added: number; matched: number; skipped: number }>(
        "catalog-import",
        { method: "POST", body: form },
      );
      await refresh();
      imported(
        r.added +
          " added · " +
          r.matched +
          " existing · " +
          r.skipped +
          " rows outside the owned wardrobe",
      );
      close();
    });
  }
  return (
    <Dialog
      open
      title="Import wardrobe"
      onClose={task.pending ? undefined : close}
    >
      <form onSubmit={submit}>
        <Stack gap={16}>
          <Paragraph>
            Choose a CSV export of your Inventory tab. Rows marked Owned are
            matched by item ID so your edits and images are preserved.
          </Paragraph>
          <TextField
            type="file"
            name="inventory"
            accept=".csv,text/csv"
            label="Inventory CSV"
            required
          />
          <ErrorNote message={task.error} />
          <ButtonContainer align="end">
            <Button type="submit" loading={task.pending}>
              Import items
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={close}
              disabled={task.pending}
            >
              Cancel
            </Button>
          </ButtonContainer>
        </Stack>
      </form>
    </Dialog>
  );
}
