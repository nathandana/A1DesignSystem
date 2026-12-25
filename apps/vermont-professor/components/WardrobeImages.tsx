"use client";
import {
  Button,
  ButtonContainer,
  Dialog,
  ErrorNote,
  Paragraph,
  Stack,
  TextField,
  useAction,
  type Actions,
} from "./ui";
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
