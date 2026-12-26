"use client";
import { useEffect, useId, useRef, useState } from "react";
import {
  slots,
  slotLabels,
  maxOutfitBrief,
  type Outfit,
  type Workspace,
} from "../lib/wardrobe";
import {
  Autocomplete,
  Button,
  ButtonContainer,
  Dialog,
  ErrorNote,
  Paragraph,
  Stack,
  TextareaField,
  jsonPost,
  useAction,
  type Actions,
} from "./ui";
type Props = Actions & {
  data: Workspace;
  initial: Outfit | null;
  saveSelection?: (ids: string[], instructions: string) => Promise<void>;
  occasion: string;
  close: () => void;
};
export function OutfitPiecesForm({
  data,
  api,
  refresh,
  initial,
  occasion,
  close,
  task,
  formId,
  onCanSave,
  saveSelection,
}: Props & {
  task: ReturnType<typeof useAction>;
  formId: string;
  onCanSave: (ready: boolean) => void;
}) {
  const [base] = useState(initial);
  const choices = [
    ...data.garments,
    ...(data.proposedItems ?? []).map((g) => ({
      ...g,
      available: true,
      name: g.name + " (proposed)",
    })),
  ];
  const requestId = useRef<string | null>(null);
  const [instructions, setInstructions] = useState("");
  const [selected, setSelected] = useState<string[]>(() =>
    (base?.vp_outfit_pieces ?? []).flatMap((p) =>
      choices.some((g) => g.id === p.garment_id && g.available)
        ? [p.garment_id]
        : [],
    ),
  );

  const canSave = !!selected.length || !!instructions.trim();
  useEffect(() => onCanSave(canSave), [canSave, onCanSave]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSave) return;
    void task.run(async () => {
      if (
        base &&
        !instructions.trim() &&
        selected.length === base.vp_outfit_pieces.length &&
        selected.every(
          (id, i) =>
            id === base.vp_outfit_pieces[i].garment_id &&
            choices.find((g) => g.id === id)?.category ===
              base.vp_outfit_pieces[i].category,
        )
      ) {
        close();
        return;
      }
      if (saveSelection) {
        await saveSelection(selected, instructions.trim());
        close();
        return;
      }
      requestId.current ??= crypto.randomUUID();
      await api(
        "outfits",
        jsonPost({
          action: "manual",
          day: base?.day ?? data.day,
          request_id: requestId.current,
          instructions: instructions.trim(),
          ...(base && {
            outfit: base.id,
            version: base.adjustment_version ?? null,
          }),
          occasion,
          ids: selected,
        }),
      );
      await refresh();
      close();
    });
  }
  return (
    <form id={formId} onSubmit={submit}>
      <Stack gap={16}>
        <Paragraph size="sm">
          Choose the pieces you want to wear. The stylist keeps your selections
          and fills in missing essentials.
        </Paragraph>
        {selected.length > 0 && (
          <Button
            type="button"
            size="sm"
            variant="tertiary"
            disabled={task.pending}
            onClick={() => {
              setSelected([]);
              requestId.current = null;
            }}
          >
            Clear selections
          </Button>
        )}
        {slots.map((slot) => {
          const options = choices.filter(
            (g) =>
              g.category === slot && (g.available || selected.includes(g.id)),
          );
          if (!options.length) return null;
          const group = new Set(options.map((g) => g.id));
          return (
            <Autocomplete
              key={slot}
              multiple
              label={slotLabels[slot]}
              options={options.map((g) => ({ value: g.id, label: g.name }))}
              value={selected.filter((id) => group.has(id))}
              onChange={(value) => {
                requestId.current = null;
                if (Array.isArray(value))
                  setSelected((ids) => [
                    ...ids.filter((id) => !group.has(id) || value.includes(id)),
                    ...value.filter((id) => !ids.includes(id)),
                  ]);
              }}
            />
          );
        })}
        <TextareaField
          label="Instructions for the stylist (optional)"
          rows={2}
          maxLength={maxOutfitBrief}
          hint="For example, keep it casual for an outdoor lunch."
          value={instructions}
          onChange={(e) => {
            setInstructions(e.target.value);
            requestId.current = null;
          }}
        />
        {selected.length > 1 && (
          <details>
            <summary>Layer order</summary>
            <Stack as="ol" className="wear-list" gap={8}>
              {selected.map((id, index) => {
                const name = choices.find((g) => g.id === id)?.name;
                const move = (step: number) => {
                  requestId.current = null;
                  setSelected((previous) => {
                    const next = [...previous],
                      from = next.indexOf(id),
                      to = from + step;
                    if (from < 0 || to < 0 || to >= next.length)
                      return previous;
                    [next[from], next[to]] = [next[to], next[from]];
                    return next;
                  });
                };
                return (
                  <Stack
                    as="li"
                    key={id}
                    direction="row"
                    align="center"
                    justify="between"
                    wrap
                    gap={8}
                  >
                    <Paragraph>{name}</Paragraph>
                    <ButtonContainer>
                      <Button
                        type="button"
                        variant="tertiary"
                        size="sm"
                        disabled={index === 0}
                        aria-label={"Move " + name + " earlier"}
                        onClick={() => move(-1)}
                      >
                        Earlier
                      </Button>
                      <Button
                        type="button"
                        variant="tertiary"
                        size="sm"
                        disabled={index === selected.length - 1}
                        aria-label={"Move " + name + " later"}
                        onClick={() => move(1)}
                      >
                        Later
                      </Button>
                    </ButtonContainer>
                  </Stack>
                );
              })}
            </Stack>
          </details>
        )}
        <ErrorNote message={task.error} />
      </Stack>
    </form>
  );
}

export function OutfitPicker(props: Props) {
  const task = useAction();
  const formId = useId();
  const [canSave, setCanSave] = useState(false);
  return (
    <Dialog
      open
      title={props.initial ? "Swap pieces" : "Choose an outfit"}
      onClose={task.pending ? undefined : props.close}
      footer={
        <ButtonContainer align="end">
          <Button
            type="submit"
            form={formId}
            loading={task.pending}
            disabled={!canSave}
          >
            {props.saveSelection ? "Update plan" : "Save outfit"}
          </Button>
          <Button
            variant="secondary"
            disabled={task.pending}
            onClick={props.close}
          >
            Cancel
          </Button>
        </ButtonContainer>
      }
    >
      <OutfitPiecesForm
        {...props}
        task={task}
        formId={formId}
        onCanSave={setCanSave}
      />
    </Dialog>
  );
}
