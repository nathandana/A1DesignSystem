"use client";
import { useRef, useState } from "react";
import {
  garmentAlternates,
  replacementChoices,
  type ItemAlternate,
} from "../lib/outfit-alternates";
import { wornCategory } from "../lib/outfit-overlaps";
import {
  slotLabels,
  type Outfit,
  type Slot,
  type Workspace,
} from "../lib/wardrobe";
import { AlternateChoices } from "./AlternateChoices";
import {
  Button,
  ButtonContainer,
  Dialog,
  ErrorNote,
  Heading,
  Stack,
  jsonPost,
  useAction,
  type Actions,
} from "./ui";

type Position = { id: string; name: string; choices: ItemAlternate[] };
export function OutfitAlternates({
  close,
  outfit,
  data,
  api,
  refresh,
  only,
  onApply,
}: Actions & {
  only?: string;
  onApply?: (swaps: Record<string, string>) => Promise<void>;
  close: () => void;
  outfit: Outfit;
  data: Workspace;
}) {
  const [base] = useState(outfit);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const saveId = useRef("");
  const task = useAction();
  const catalog = new Map(
    [...data.garments, ...(data.proposedItems ?? [])].map((g) => [g.id, g]),
  );
  const current = base.vp_outfit_pieces.map((p) => p.garment_id);
  const groups = new Map<Slot, Position[]>();
  for (const p of base.vp_outfit_pieces) {
    if (only && only !== p.garment_id) continue;
    const garment = catalog.get(p.garment_id) ?? {
      name: slotLabels[p.category],
      category: p.category,
    };
    const category = wornCategory(garment);
    const choices = garmentAlternates(
      garment,
      replacementChoices(garment, data.garments, current),
    );
    const group = groups.get(category) ?? [];
    group.push({ id: p.garment_id, name: garment.name, choices });
    groups.set(category, group);
  }
  function choose(id: string, value: string) {
    saveId.current = "";
    setSelected((previous) => {
      const next = { ...previous };
      if (value) next[id] = value;
      else delete next[id];
      return next;
    });
  }
  function apply() {
    void task.run(async () => {
      if (onApply) {
        await onApply(selected);
        close();
        return;
      }
      saveId.current ||= crypto.randomUUID();
      await api(
        "outfits",
        jsonPost({
          action: "swap_alternates",
          outfit: base.id,
          version: base.adjustment_version ?? null,
          day: base.day,
          request_id: saveId.current,
          swaps: Object.entries(selected).map(([from, to]) => ({ from, to })),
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
      title="Alternate items"
      aria-label="Alternate items"
      onClose={task.pending ? undefined : close}
      footer={
        <ButtonContainer align="end">
          <Button
            onClick={apply}
            disabled={!Object.keys(selected).length}
            loading={task.pending}
          >
            Apply changes
          </Button>
          <Button variant="secondary" disabled={task.pending} onClick={close}>
            Cancel
          </Button>
        </ButtonContainer>
      }
    >
      <Stack gap={24}>
        {[...groups].map(([category, positions]) => (
          <Stack
            as="section"
            key={category}
            aria-label={slotLabels[category]}
            gap={12}
          >
            <Heading as="h3" size="md">
              {slotLabels[category]}
            </Heading>
            {positions.map((p) => (
              <Stack key={p.id} gap={4} align="stretch">
                <AlternateChoices
                  label={"Replace " + p.name}
                  choices={p.choices}
                  proposalHint={
                    onApply
                      ? "Suggested addition · optional for Wishlist"
                      : undefined
                  }
                  value={selected[p.id] ?? ""}
                  taken={Object.entries(selected)
                    .filter(([id]) => id !== p.id)
                    .map(([, value]) => value)}
                  disabled={task.pending}
                  choose={(v) => choose(p.id, v)}
                />
                {selected[p.id] && (
                  <Button
                    size="sm"
                    variant="tertiary"
                    disabled={task.pending}
                    onClick={() => choose(p.id, "")}
                  >
                    Keep {p.name}
                  </Button>
                )}
              </Stack>
            ))}
          </Stack>
        ))}
        <ErrorNote message={task.error} />
      </Stack>
    </Dialog>
  );
}
