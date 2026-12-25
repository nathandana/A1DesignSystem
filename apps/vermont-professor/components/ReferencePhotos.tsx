"use client";
import { useState } from "react";
import {
  referenceViews,
  type ReferencePhoto,
  type Workspace,
} from "../lib/wardrobe";
import {
  Button,
  ButtonContainer,
  Card,
  Dialog,
  ErrorNote,
  Grid,
  Heading,
  MessageBadge,
  MessageEmptyState,
  Paragraph,
  SelectField,
  Stack,
  TextField,
  useAction,
  type Actions,
} from "./ui";
import { resizePhoto } from "./resize-photo";
import { ImageInstructions } from "./ImageInstructions";

function PhotoEditor({
  photo,
  close,
  api,
  refresh,
}: Actions & { photo: ReferencePhoto | null; close: () => void }) {
  const task = useAction();
  const [removing, setRemoving] = useState(false);
  const [files, setFiles] = useState<{ id: string; file: File }[]>([]);
  const [status, setStatus] = useState("");
  async function change(action: string, form = new FormData()) {
    form.set("action", action);
    if (photo) {
      form.set("id", photo.id);
      form.set("updated_at", photo.updated_at);
    }
    await api("reference-photos", { method: "POST", body: form });
  }
  function finish(action: "remove" | "default") {
    void task.run(async () => {
      await change(action);
      await refresh();
      close();
    });
  }
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);
    await task.run(async () => {
      if (photo) {
        const upload = files[0];
        if (upload) values.set("photo", await resizePhoto(upload.file));
        await change("edit", values);
      } else {
        if (!files.length) throw new Error("Choose at least one photo.");
        let saved = 0;
        try {
          for (const { id, file } of files) {
            setStatus(
              "Saving photo " + (saved + 1) + " of " + files.length + "…",
            );
            const body = new FormData();
            body.set("id", id);
            const label =
              (files.length === 1 &&
                String(values.get("label") || "").trim()) ||
              file.name.replace(/\.[^.]+$/, "") ||
              "Reference photo";
            body.set("label", label.slice(0, 100));
            body.set("view_kind", String(values.get("view_kind")));
            body.set("photo", await resizePhoto(file));
            await change("add", body);
            saved++;
            setFiles((items) => items.filter((item) => item.id !== id));
          }
        } catch (error) {
          setStatus(
            saved
              ? saved + (saved === 1 ? " photo saved." : " photos saved.")
              : "",
          );
          if (saved) await refresh();
          throw error;
        }
      }
      await refresh();
      close();
    });
  }
  return (
    <Dialog
      open
      title={
        removing
          ? "Remove reference photo?"
          : photo
            ? "Edit reference photo"
            : "Add reference photos"
      }
      onClose={task.pending ? undefined : close}
    >
      {removing && photo ? (
        <Stack gap={16}>
          <Paragraph>
            Remove “{photo.label}” from your private library?
          </Paragraph>
          <ErrorNote message={task.error} />
          <ButtonContainer>
            <Button loading={task.pending} onClick={() => finish("remove")}>
              Remove photo
            </Button>
            <Button
              variant="secondary"
              disabled={task.pending}
              onClick={() => setRemoving(false)}
            >
              Keep photo
            </Button>
          </ButtonContainer>
        </Stack>
      ) : (
        <form onSubmit={save}>
          <Stack gap={16}>
            {photo?.photo_url && (
              <figure className="catalog-figure">
                <img src={photo.photo_url} alt={photo.label} />
              </figure>
            )}
            <TextField
              type="file"
              label={photo ? "Replace photo" : "Photos"}
              accept="image/*"
              multiple={!photo}
              hint={
                photo
                  ? undefined
                  : "Start with a clear, full-length photo. Today uses your default photo automatically."
              }
              onChange={(e) =>
                setFiles(
                  Array.from(e.target.files || [], (file) => ({
                    id: crypto.randomUUID(),
                    file,
                  })),
                )
              }
            />
            {(photo || files.length <= 1) && (
              <TextField
                name="label"
                label="Photo name"
                required={Boolean(photo)}
                defaultValue={photo?.label}
                maxLength={100}
                hint={photo ? undefined : "Leave blank to use the filename."}
              />
            )}
            <SelectField
              name="view_kind"
              label="Photo view"
              defaultValue={photo?.view_kind ?? "full_length"}
            >
              {Object.entries(referenceViews).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </SelectField>
            {photo && (
              <Stack direction="row" wrap gap={8}>
                {photo.is_default ? (
                  <Paragraph size="sm">Default reference photo</Paragraph>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={task.pending}
                    onClick={() => finish("default")}
                  >
                    Make default
                  </Button>
                )}
                <Button
                  type="button"
                  variant="tertiary"
                  size="sm"
                  disabled={task.pending}
                  onClick={() => setRemoving(true)}
                >
                  Remove from library
                </Button>
              </Stack>
            )}
            {status && <Paragraph role="status">{status}</Paragraph>}
            <ErrorNote message={task.error} />
            <ButtonContainer align="end">
              <Button type="submit" loading={task.pending}>
                {photo ? "Save photo" : "Save photos"}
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
          </Stack>
        </form>
      )}
    </Dialog>
  );
}

export function ReferencePhotos({
  data,
  ...actions
}: Actions & { data: Workspace }) {
  const [editing, setEditing] = useState<ReferencePhoto | null | undefined>();
  return (
    <Stack
      as="section"
      id="reference-photos"
      aria-labelledby="photo-heading"
      className="details-section"
      gap={24}
    >
      <Stack direction="row" align="center" justify="between" wrap gap={16}>
        <Stack gap={8}>
          <Heading as="h2" id="photo-heading">
            Reference photos
          </Heading>
          <Paragraph color="muted">
            Today sends your default photo to OpenAI to show each outfit on you.
            You can choose additional views when refreshing a preview.
          </Paragraph>
        </Stack>
        <Stack direction="row" align="center" gap={8} wrap>
          <ImageInstructions
            {...actions}
            instructions={data.previewInstructions}
          />
          <Button icon="add" onClick={() => setEditing(null)}>
            Add photos
          </Button>
        </Stack>
      </Stack>
      {data.references.length ? (
        <Grid
          role="list"
          aria-label="Reference photos"
          columns={{ xs: 2, md: 3, lg: 4, xl: 6 }}
          gap={16}
        >
          {data.references.map((p) => (
            <div key={p.id} role="listitem">
              <Card variant="navigation" onClick={() => setEditing(p)}>
                <Stack gap={12}>
                  <span className="garment-visual">
                    {p.photo_url && (
                      <img src={p.photo_url} alt="" loading="lazy" />
                    )}
                  </span>
                  <Stack
                    as="span"
                    align="start"
                    gap={4}
                    className="tile-content"
                  >
                    <Paragraph as="strong" weight="semibold">
                      {p.label}
                    </Paragraph>
                    <Paragraph as="span" size="sm" color="muted">
                      {referenceViews[p.view_kind]}
                    </Paragraph>
                    {p.is_default && (
                      <MessageBadge status="info" subtle size="sm" icon={null}>
                        Default
                      </MessageBadge>
                    )}
                  </Stack>
                </Stack>
              </Card>
            </div>
          ))}
        </Grid>
      ) : (
        <MessageEmptyState
          icon="photo_camera"
          title="Add your first reference photo"
          description="A full-length photo gives the stylist a guide to your proportions. Your first photo becomes the default."
        />
      )}
      {editing !== undefined && (
        <PhotoEditor
          {...actions}
          photo={editing}
          close={() => setEditing(undefined)}
        />
      )}
    </Stack>
  );
}
