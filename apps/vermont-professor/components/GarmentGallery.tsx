"use client";
import { useState } from "react";
import { garmentDetailImage } from "../lib/garment-photos";
import type { Garment } from "../lib/wardrobe";
import {
  Button,
  ButtonContainer,
  ErrorNote,
  Heading,
  Paragraph,
  Stack,
  Swatch,
  TextField,
  useAction,
  type Actions,
} from "./ui";
import { resizePhoto } from "./resize-photo";
import { IllustrationEdits } from "./WardrobeImages";
export function GarmentGallery({
  garment: g,
  aiEnabled,
  api,
  refresh,
}: Actions & { garment: Garment; aiEnabled: boolean }) {
  const photos = g.photos ?? [],
    [selected, setSelected] = useState(""),
    [pendingFiles, setPendingFiles] = useState<{ file: File; id: string }[]>(
      [],
    ),
    [notice, setNotice] = useState("");
  const current =
      selected === "illustration" && g.generated_url
        ? undefined
        : (photos.find((p) => p.id === selected) ??
          photos.find((p) => p.path === g.photo_path) ??
          photos[0]),
    task = useAction();
  const imageUrl =
    selected === "illustration" && g.generated_url
      ? g.generated_url
      : current?.url || garmentDetailImage(g);
  const label = current?.url
    ? current.label
    : imageUrl && imageUrl === g.generated_url
      ? "Saved illustration"
      : g.photo_url
        ? "Cover photo"
        : "Saved garment image";
  async function change(action: string, photoId: string, file?: File) {
    const form = new FormData();
    form.set("garment", g.id);
    form.set("action", action);
    form.set("photo_id", photoId);
    if (file) {
      form.set("photo", await resizePhoto(file));
      form.set(
        "label",
        file.name.replace(/\.[^.]+$/, "").slice(0, 120) || "Garment photo",
      );
    }
    await api("garment-photos", { method: "POST", body: form });
  }
  return (
    <Stack gap={12} align="start">
      <Heading as="h2" size="md">
        Garment photos
      </Heading>
      {imageUrl ? (
        <figure className="garment-gallery-lead">
          <img
            className="gallery-current"
            src={imageUrl}
            alt={label + " of " + g.name}
          />
          <figcaption>
            {label}
            {current?.url && current.path === g.photo_path
              ? " · Cover photo"
              : ""}
          </figcaption>
        </figure>
      ) : (
        <div className="garment-detail-image" aria-label="No garment photo yet">
          <Swatch color={g.color} />
        </div>
      )}
      {(photos.length > 1 || (photos.length > 0 && g.generated_url)) && (
        <div className="photo-strip" aria-label="Garment photo choices">
          {photos.map((p, i) => (
            <button
              key={p.id}
              type="button"
              aria-label={"View photo " + (i + 1) + " of " + g.name}
              aria-pressed={p.id === current?.id}
              onClick={() => setSelected(p.id)}
            >
              <img src={p.url} alt="" />
            </button>
          ))}
          {g.generated_url && (
            <button
              type="button"
              aria-label={"View illustration of " + g.name}
              aria-pressed={imageUrl === g.generated_url}
              onClick={() => setSelected("illustration")}
            >
              <img src={g.generated_url} alt="" />
            </button>
          )}
        </div>
      )}
      {aiEnabled && (
        <IllustrationEdits
          garment={g}
          api={api}
          refresh={refresh}
          onOpen={() => setSelected("illustration")}
          showSource={Boolean(g.generated_url && imageUrl !== g.generated_url)}
        />
      )}
      {current && (
        <ButtonContainer>
          {current.path !== g.photo_path && (
            <Button
              size="sm"
              variant="secondary"
              disabled={task.pending}
              onClick={() =>
                void task.run(async () => {
                  await change("primary", current.id);
                  await refresh();
                  setNotice("Cover photo updated.");
                })
              }
            >
              Use as cover
            </Button>
          )}
          <Button
            size="sm"
            variant="tertiary"
            disabled={task.pending}
            onClick={() =>
              void task.run(async () => {
                await change("remove", current.id);
                await refresh();
                setNotice("Photo removed.");
              })
            }
          >
            Remove selected photo
          </Button>
        </ButtonContainer>
      )}
      <TextField
        type="file"
        multiple
        accept="image/*"
        label="Choose garment photos"
        disabled={task.pending}
        onChange={(e) => {
          setPendingFiles(
            Array.from(e.target.files ?? []).map((file) => ({
              file,
              id: crypto.randomUUID(),
            })),
          );
          setNotice("");
        }}
      />
      <Button
        size="sm"
        variant="secondary"
        loading={task.pending}
        disabled={!pendingFiles.length}
        onClick={() =>
          void task.run(async () => {
            let count = 0;
            try {
              for (const p of pendingFiles) {
                await change("add", p.id, p.file);
                count++;
                setPendingFiles((list) => list.filter((x) => x.id !== p.id));
              }
            } finally {
              await refresh();
              setNotice(count + " photos added.");
            }
          })
        }
      >
        Add photos
      </Button>
      {notice && (
        <Paragraph role="status" size="sm">
          {notice}
        </Paragraph>
      )}
      <ErrorNote message={task.error} />
    </Stack>
  );
}
