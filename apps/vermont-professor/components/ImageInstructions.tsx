"use client";
import { useId, useState, type ReactNode } from "react";
import { maxStyleNotes } from "../lib/wardrobe";
import {
  Button,
  ButtonContainer,
  Dialog,
  ErrorNote,
  IconButton,
  Paragraph,
  Stack,
  TextareaField,
  jsonPost,
  useAction,
  type Actions,
} from "./ui";

type Props = Actions & {
  instructions: string;
  regenerate?: { photo: string; run: () => Promise<void> };
};
function Editor({
  instructions,
  regenerate,
  api,
  refresh,
  close,
}: Props & { close: (message?: string) => void }) {
  const formId = useId();
  const task = useAction();
  const [value, setValue] = useState(instructions);
  const [previous, setPrevious] = useState(instructions);
  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const again =
      ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)
        ?.value === "regenerate";
    void task.run(async () => {
      const next = value.trim();
      try {
        await api("preview-instructions", {
          ...jsonPost({ previous, instructions: next }),
          method: "PUT",
        });
      } finally {
        await refresh();
      }
      setPrevious(next);
      if (again && regenerate) {
        try {
          await regenerate.run();
        } catch (e) {
          throw new Error(
            "Instructions saved. " +
              (e instanceof Error
                ? e.message
                : "Try refreshing the preview again."),
          );
        }
      }
      close(
        again
          ? "Instructions saved. Refreshing your preview."
          : "Image instructions saved.",
      );
    });
  }
  return (
    <Dialog
      open
      title="Image instructions"
      aria-label="Image instructions"
      onClose={task.pending ? undefined : () => close()}
      footer={
        <ButtonContainer align="end">
          <Button type="submit" form={formId} loading={task.pending}>
            Save instructions
          </Button>
          {regenerate && (
            <Button
              type="submit"
              form={formId}
              value="regenerate"
              variant="secondary"
              disabled={task.pending}
            >
              Save and refresh preview
            </Button>
          )}
          <Button
            variant="secondary"
            disabled={task.pending}
            onClick={() => close()}
          >
            Cancel
          </Button>
        </ButtonContainer>
      }
    >
      <form id={formId} onSubmit={save}>
        <Stack gap={16}>
          <TextareaField
            label="What should future outfit previews show?"
            hint="Keep one preference per line. For example, “Always show me smiling,” “Use a plain white background” or “Choose a setting that fits the activity.”"
            rows={6}
            maxLength={maxStyleNotes}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <Paragraph size="sm" color="muted">
            OpenAI receives these instructions with each new outfit preview. You
            can edit or clear them anytime.
          </Paragraph>
          {regenerate && (
            <Paragraph size="sm">
              Refreshing this outfit uses your “{regenerate.photo}” reference
              photo and your monthly AI budget.
            </Paragraph>
          )}
          <ErrorNote message={task.error} />
        </Stack>
      </form>
    </Dialog>
  );
}
export function ImageInstructions({
  trigger,
  iconOnly = false,
  onNotice,
  ...props
}: Props & {
  trigger?: (edit: () => void, id: string) => ReactNode;
  iconOnly?: boolean;
  onNotice?: (message: string) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState("");
  function edit() {
    setNotice("");
    onNotice?.("");
    setOpen(true);
  }
  return (
    <>
      {trigger ? (
        trigger(edit, id)
      ) : iconOnly ? (
        <IconButton
          id={id}
          variant="secondary"
          size="sm"
          icon="edit"
          label="Image instructions"
          title="Edit image instructions"
          aria-haspopup="dialog"
          onClick={edit}
        />
      ) : (
        <Button
          id={id}
          variant="secondary"
          aria-haspopup="dialog"
          onClick={edit}
        >
          Image instructions
        </Button>
      )}
      {open && (
        <Editor
          {...props}
          close={(message) => {
            setOpen(false);
            if (onNotice) onNotice(message ?? "");
            else setNotice(message ?? "");
            requestAnimationFrame(() => document.getElementById(id)?.focus());
          }}
        />
      )}
      {notice && (
        <Paragraph size="sm" role="status">
          {notice}
        </Paragraph>
      )}
    </>
  );
}
