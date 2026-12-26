"use client";
import { useEffect, useRef, useState } from "react";
import type { Outfit, Workspace } from "../lib/wardrobe";
import type { OutfitAlternate } from "../lib/outfit-alternates";
import { AlternateChoices } from "./AlternateChoices";
import {
  Button,
  ButtonContainer,
  Dialog,
  ErrorNote,
  Paragraph,
  Stack,
  jsonPost,
  useAction,
  type Actions,
} from "./ui";

type Batch = { alternatives: OutfitAlternate[]; notice?: string };

export function OutfitAlternates({
  open,
  close,
  outfit,
  data,
  api,
  refresh,
}: Actions & {
  open: boolean;
  close: () => void;
  outfit: Outfit;
  data: Workspace;
}) {
  const [batch, setBatch] = useState<Batch | null>(null);
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [selection, setSelection] = useState("");
  const request = useRef<Promise<Batch> | null>(null);
  const saveId = useRef("");
  const save = useAction();
  const { id, day, adjustment_version: version } = outfit;
  useEffect(() => {
    if (!open || batch) return;
    let active = true;
    setLoadError("");
    request.current ??= api<Batch>(
      "outfits",
      jsonPost({
        action: "alternates",
        outfit: id,
        day,
        version: version ?? null,
        request_id: crypto.randomUUID(),
      }),
    ).catch((error) => {
      request.current = null;
      throw error;
    });
    request.current.then(
      (result) => {
        if (active) setBatch(result);
      },
      (error) => {
        if (active) setLoadError(error.message);
      },
    );
    return () => {
      active = false;
    };
  }, [open, batch, api, day, id, version, retry]);
  if (!open) return null;
  const catalog = new Map(
    [...data.garments, ...(data.proposedItems ?? [])].map((g) => [g.id, g]),
  );
  const current = new Set(outfit.vp_outfit_pieces.map((p) => p.garment_id));
  const choices = (batch?.alternatives ?? []).map((option, i) => {
    const names = option.ids.map((id) => {
      const proposal = option.proposals.find((p) => p.id === id);
      const garment = catalog.get(id);
      return (
        (garment?.name ?? proposal?.name ?? "Garment") +
        (proposal || garment?.catalog_state === "wishlist" ? " (proposed)" : "")
      );
    });
    const change = names.find((_, index) => !current.has(option.ids[index]));
    const photos = option.ids.flatMap((id) => {
      const g = catalog.get(id),
        url = g?.photo_url || g?.generated_url;
      return g && url ? [{ id, name: g.name, url }] : [];
    });
    return {
      value: String(i),
      label: "Outfit " + (i + 1) + (change ? " · " + change : ""),
      subtext: names.join(" · "),
      photos,
      explanation: option.explanation,
    };
  });
  function apply() {
    const choice = selection && batch?.alternatives[Number(selection)];
    if (!choice) return;
    void save.run(async () => {
      saveId.current ||= crypto.randomUUID();
      await api(
        "outfits",
        jsonPost({
          action: "select_alternate",
          outfit: id,
          version: version ?? null,
          day,
          request_id: saveId.current,
          choice,
        }),
      );
      close();
      await refresh();
      requestAnimationFrame(() =>
        document.getElementById("outfit-heading")?.focus(),
      );
    });
  }
  return (
    <Dialog
      open
      title="Alternate outfits"
      aria-label="Alternate outfits"
      onClose={save.pending ? undefined : close}
      footer={
        <ButtonContainer align="end">
          <Button onClick={apply} disabled={!selection} loading={save.pending}>
            Use this outfit
          </Button>
          <Button variant="secondary" onClick={close} disabled={save.pending}>
            Cancel
          </Button>
        </ButtonContainer>
      }
    >
      <Stack gap={12}>
        {!batch && !loadError && (
          <Paragraph role="status">Finding alternate outfits…</Paragraph>
        )}
        {loadError && (
          <>
            <ErrorNote message={loadError} />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setRetry((n) => n + 1)}
            >
              Try again
            </Button>
          </>
        )}
        {batch?.notice && (
          <Paragraph size="sm" role="status">
            {batch.notice}
          </Paragraph>
        )}
        {batch && !choices.length && (
          <Paragraph>
            Your available pieces make one complete outfit. Add a piece to
            Wardrobe to see more combinations.
          </Paragraph>
        )}
        <AlternateChoices
          label="Choose an outfit"
          choices={choices}
          value={selection}
          disabled={save.pending}
          choose={(value) => {
            setSelection(value);
            saveId.current = "";
          }}
        />
        <ErrorNote message={save.error} />
      </Stack>
    </Dialog>
  );
}
