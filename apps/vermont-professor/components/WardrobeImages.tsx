"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { Garment } from "../lib/wardrobe";
import { resizePhoto } from "./resize-photo";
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

type ImageJob = { id: string; status: string; message: string | null };
export function IllustrationEdits({
  garment,
  showSource = false,
  onOpen,
  api,
  refresh,
}: Actions & { garment: Garment; showSource?: boolean; onOpen?: () => void }) {
  const panel = useId();
  const first = !garment.generated_url;
  const [open, setOpen] = useState(false);
  return (
    <Stack gap={8} align="start">
      {first && garment.previewPending && !open ? (
        <Paragraph role="status" size="sm">
          Creating your preview. You can leave and come back.
        </Paragraph>
      ) : (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          aria-expanded={open}
          aria-controls={panel}
          onClick={() => {
            if (!open) onOpen?.();
            setOpen(!open);
          }}
        >
          {first ? "Create preview" : "Suggest illustration edits"}
        </Button>
      )}
      <div id={panel} hidden={!open}>
        {open && (
          <CorrectionForm
            garment={garment}
            showSource={showSource}
            api={api}
            refresh={refresh}
          />
        )}
      </div>
    </Stack>
  );
}
function CorrectionForm({
  garment,
  showSource,
  api,
  refresh,
}: Actions & { garment: Garment; showSource: boolean }) {
  const first = !garment.generated_url;
  const [instruction, setInstruction] = useState("");
  const [reference, setReference] = useState<File>();
  const file = useRef<HTMLInputElement>(null);
  const [job, setJob] = useState<ImageJob | null>(null);
  const [checking, setChecking] = useState(true);
  const [statusError, setStatusError] = useState("");
  const [reload, setReload] = useState(0);
  const [notice, setNotice] = useState("");
  const requestId = useRef<string | null>(null);
  const task = useAction();
  const working = job?.status === "queued" || job?.status === "running";
  useEffect(() => {
    let live = true,
      timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const { job: latest } = await api<{ job: ImageJob | null }>(
          "garment-images?garment=" + garment.id,
        );
        if (!live) return;
        setStatusError("");
        setChecking(false);
        setJob(latest);
        if (latest?.status === "queued" || latest?.status === "running") {
          timer = setTimeout(poll, 2500);
        } else if (latest) {
          if (
            latest.status === "completed" &&
            !garment.generated_path?.endsWith("/" + latest.id + ".jpg")
          )
            await refresh();
          if (live && latest.id === requestId.current) {
            requestId.current = null;
            if (latest.status === "completed") {
              setInstruction("");
              setReference(undefined);
              if (file.current) file.current.value = "";
              setNotice("Illustration updated.");
            }
          }
        }
      } catch (error) {
        if (live) {
          setChecking(false);
          setStatusError(
            error instanceof Error
              ? error.message
              : "Couldn’t check the illustration status.",
          );
        }
      }
    }
    void poll();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [api, refresh, garment.id, garment.generated_path, reload]);
  function submit(event: React.FormEvent) {
    event.preventDefault();
    void task.run(async () => {
      const form = new FormData();
      requestId.current ??= crypto.randomUUID();
      form.set("garment_id", garment.id);
      form.set("request_id", requestId.current);
      form.set("instruction", instruction.trim());
      if (reference) form.set("reference", await resizePhoto(reference));
      setNotice("");
      try {
        const response = await api<{ job: ImageJob }>("garment-images", {
          method: "POST",
          body: form,
        });
        setJob(response.job);
      } finally {
        setReload((n) => n + 1);
      }
    });
  }
  return (
    <form onSubmit={submit}>
      <Stack gap={12}>
        {showSource && (
          <img
            className="gallery-current"
            src={garment.generated_url}
            alt={"Illustration of " + garment.name}
          />
        )}
        <TextareaField
          label={
            first
              ? "Preview instructions (optional)"
              : "What should change in this illustration?"
          }
          hint="For example, make the weave finer and the buttons dark brown."
          value={instruction}
          maxLength={1000}
          rows={3}
          disabled={working || task.pending}
          onChange={(e) => {
            setInstruction(e.target.value);
            requestId.current = null;
          }}
        />
        <TextField
          ref={file}
          type="file"
          accept="image/*"
          label="Reference photo (optional)"
          disabled={working || task.pending}
          onChange={(e) => {
            setReference(e.target.files?.[0]);
            requestId.current = null;
          }}
        />
        <Paragraph size="sm" color="muted">
          {first
            ? "The preview uses your garment details and any saved photo. It counts toward your monthly AI budget."
            : "OpenAI uses the current illustration, garment details and your correction. Updating it uses your monthly AI budget."}
        </Paragraph>
        <ButtonContainer>
          <Button
            type="submit"
            size="sm"
            loading={working || task.pending}
            disabled={
              checking ||
              !!statusError ||
              (!first && !instruction.trim() && !reference)
            }
          >
            {first ? "Generate preview" : "Update illustration"}
          </Button>
          {statusError && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setReload((n) => n + 1)}
            >
              Check status
            </Button>
          )}
        </ButtonContainer>
        {(working || notice) && (
          <Paragraph size="sm" role="status">
            {working
              ? "Updating your illustration. You can leave and come back."
              : notice}
          </Paragraph>
        )}
        <ErrorNote
          message={
            task.error ||
            statusError ||
            (job?.status === "failed"
              ? (job.message || "Couldn’t update the illustration.") +
                " (Image job " +
                job.id +
                ")"
              : "")
          }
        />
      </Stack>
    </form>
  );
}
export function InventoryImport({
  api,
  refresh,
  close,
  imported,
}: Actions & { close: () => void; imported: (note: string) => void }) {
  const formId = useId();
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
      aria-label="Import wardrobe"
      onClose={task.pending ? undefined : close}
      footer={
        <ButtonContainer align="end">
          <Button type="submit" form={formId} loading={task.pending}>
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
      }
    >
      <form id={formId} onSubmit={submit}>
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
        </Stack>
      </form>
    </Dialog>
  );
}
