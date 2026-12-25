"use client";
import { useRef, useState } from "react";
import type { Garment, Outfit, Workspace } from "../lib/wardrobe";
import { ItemActions } from "./ItemActions";
import { GarmentForm, GarmentRecord } from "./Wardrobe";
import {
  Button,
  Dialog,
  ErrorNote,
  Link,
  SelectField,
  Stack,
  jsonPost,
  useAction,
  type Actions,
} from "./ui";
export function OutfitPiece({
  outfit,
  garment,
  data,
  api,
  refresh,
  close,
}: {
  outfit: Outfit;
  garment: Garment;
  data: Workspace;
  close: () => void;
} & Actions) {
  const [editing, setEditing] = useState(false),
    [replacement, setReplacement] = useState("");
  const [base] = useState(outfit),
    requestId = useRef(crypto.randomUUID()),
    task = useAction();
  const selected = base.vp_outfit_pieces.map((p) => p.garment_id);
  const options = data.garments
    .filter((g) => g.available && !selected.includes(g.id))
    .sort(
      (a, b) =>
        Number(b.category === garment.category) -
          Number(a.category === garment.category) ||
        a.name.localeCompare(b.name),
    );
  function replace() {
    void task.run(async () => {
      await api(
        "outfits",
        jsonPost({
          action: "manual",
          outfit: base.id,
          version: base.adjustment_version ?? null,
          request_id: requestId.current,
          day: base.day,
          ids: selected.map((id) => (id === garment.id ? replacement : id)),
        }),
      );
      await refresh();
      close();
    });
  }
  if (editing)
    return (
      <GarmentForm
        api={api}
        refresh={refresh}
        garment={garment}
        customCategories={data.customCategories}
        destination={
          garment.catalog_state === "wishlist" ? "wishlist" : "wardrobe"
        }
        live={data.garments.find((g) => g.id === garment.id)}
        garments={data.garments}
        close={close}
      />
    );
  return (
    <Dialog
      open
      title={garment.name}
      aria-label={garment.name}
      onClose={task.pending ? undefined : close}
    >
      <Stack gap={16} align="start">
        <GarmentRecord garment={garment} />
        {garment.catalog_state === "wishlist" ? (
          <>
            <Link href="/wishlist">View wishlist</Link>
            <ItemActions
              item={garment}
              api={api}
              refresh={refresh}
              done={close}
            />
          </>
        ) : (
          <Link href={"/wardrobe/" + garment.id}>Open full details</Link>
        )}
        <Button variant="secondary" onClick={() => setEditing(true)}>
          {garment.catalog_state === "wishlist"
            ? "Edit proposed item"
            : "Edit wardrobe record"}
        </Button>
        {garment.catalog_state === "wishlist" && (
          <Button
            size="sm"
            variant="secondary"
            disabled={task.pending}
            onClick={() =>
              void task.run(async () => {
                await api(
                  "outfits",
                  jsonPost({
                    action: "manual",
                    outfit: base.id,
                    version: base.adjustment_version ?? null,
                    request_id: crypto.randomUUID(),
                    day: base.day,
                    ids: selected.filter((id) => id !== garment.id),
                  }),
                );
                await refresh();
                close();
              })
            }
          >
            Remove from this outfit
          </Button>
        )}
        <SelectField
          label="Replace this piece"
          value={replacement}
          onChange={(e) => {
            setReplacement(e.target.value);
            requestId.current = crypto.randomUUID();
          }}
        >
          <option value="">Choose a replacement</option>
          {options.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </SelectField>
        <Button
          disabled={!replacement}
          loading={task.pending}
          onClick={replace}
        >
          Replace this piece
        </Button>
        <ErrorNote message={task.error} />
      </Stack>
    </Dialog>
  );
}
