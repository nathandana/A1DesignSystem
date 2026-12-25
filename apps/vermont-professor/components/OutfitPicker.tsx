"use client";
import { useRef, useState } from "react";
import {
  localDay,
  slots,
  slotLabels,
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
  jsonPost,
  useAction,
  type Actions,
} from "./ui";
type Props = Actions & {
  data: Workspace;
  initial: Outfit | null;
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
}: Props & { task: ReturnType<typeof useAction> }) {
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
  const [selected, setSelected] = useState<string[]>(() =>
    (base?.vp_outfit_pieces ?? []).flatMap((p) =>
      choices.some(
        (g) =>
          g.id === p.garment_id && g.available && g.category === p.category,
      )
        ? [p.garment_id]
        : [],
    ),
  );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    void task.run(async () => {
      if (
        base &&
        selected.length === base.vp_outfit_pieces.length &&
        selected.every((id, i) => id === base.vp_outfit_pieces[i].garment_id)
      ) {
        close();
        return;
      }
      requestId.current ??= crypto.randomUUID();
      await api(
        "outfits",
        jsonPost({
          action: "manual",
          day: base?.day ?? localDay(),
          ...(base && {
            outfit: base.id,
            version: base.adjustment_version ?? null,
            request_id: requestId.current,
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
    <form onSubmit={submit}>
      <Stack gap={16}>
        <Paragraph size="sm">
          Choose every piece you plan to wear. Add layers from innermost to
          outermost.
        </Paragraph>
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
        <ButtonContainer align="end">
          <Button type="submit" loading={task.pending}>
            Save outfit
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
  );
}

export function OutfitPicker(props: Props) {
  const task = useAction();
  return (
    <Dialog
      open
      title={props.initial ? "Swap pieces" : "Choose an outfit"}
      onClose={task.pending ? undefined : props.close}
    >
      <OutfitPiecesForm {...props} task={task} />
    </Dialog>
  );
}
