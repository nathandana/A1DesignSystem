"use client";
import { useId, useState } from "react";
import type { ShoppingAdvice, ShoppingMode } from "../lib/shopping";
import {
  Button,
  ButtonContainer,
  CheckboxGroup,
  Dialog,
  ErrorNote,
  Paragraph,
  Stack,
  TextareaField,
  jsonPost,
  useAction,
  type Api,
} from "./ui";

export function ShoppingAssistant({
  api,
  mode,
  close,
  saved,
}: {
  api: Api;
  mode: ShoppingMode;
  close: () => void;
  saved: (count: number, selected: number) => Promise<void>;
}) {
  const formId = useId();
  const chat = mode === "shopping_chat";
  const title = chat ? "Shopping chat" : "Evaluate wardrobe";
  const [prompt, setPrompt] = useState("");
  const [turns, setTurns] = useState<(ShoppingAdvice & { prompt: string })[]>(
    [],
  );
  const [selected, setSelected] = useState<string[]>([]);
  const latest = turns.at(-1);
  const task = useAction();
  const [saving, setSaving] = useState(false);
  const busy = task.pending;

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void task.run(async () => {
      setSaving(false);
      const advice = await api<ShoppingAdvice>(
        "style-studio",
        jsonPost({
          action: mode,
          prompt: prompt.trim(),
          previous:
            chat && latest
              ? {
                  messages: turns
                    .slice(-6)
                    .map(({ prompt, message }) => ({ prompt, message })),
                  items: latest.items,
                }
              : undefined,
        }),
      );
      setTurns([...turns, { ...advice, prompt: prompt.trim() }]);
      setSelected(chat ? advice.items.map((item) => item.id) : []);
      setPrompt("");
    });
  }
  function addSelected() {
    if (!latest) return;
    const items = latest.items.filter((item) => selected.includes(item.id));
    void task.run(async () => {
      setSaving(true);
      const { count } = await api<{ count: number }>(
        "catalog-items",
        jsonPost({ action: "add-shopping-items", mode, items }),
      );
      await saved(count, items.length);
    });
  }
  return (
    <Dialog
      open
      title={title}
      aria-label={title}
      onClose={busy ? undefined : close}
      footer={
        <ButtonContainer align="end">
          {(!latest || chat) && (
            <Button
              type="submit"
              form={formId}
              loading={busy && !saving}
              disabled={busy || (chat && !prompt.trim())}
            >
              {chat ? "Send" : "Suggest additions"}
            </Button>
          )}
          {!!latest?.items.length && (
            <Button
              onClick={addSelected}
              disabled={busy || !selected.length}
              loading={busy && saving}
            >
              Add to shopping list
            </Button>
          )}
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={close}
          >
            Close
          </Button>
        </ButtonContainer>
      }
    >
      <Stack gap={16}>
        {turns.length > 0 && (
          <Stack
            role="log"
            aria-label={chat ? "Shopping conversation" : "Wardrobe review"}
            gap={12}
          >
            {turns.map((turn, index) => (
              <Stack key={index} gap={4}>
                {turn.prompt && (
                  <Paragraph>
                    <strong>You</strong> · {turn.prompt}
                  </Paragraph>
                )}
                <Paragraph>
                  <strong>Stylist</strong> · {turn.message}
                </Paragraph>
              </Stack>
            ))}
          </Stack>
        )}
        {!!latest?.items.length && (
          <CheckboxGroup
            label="Items to add to Shopping"
            options={latest.items.map((item) => ({
              value: item.id,
              label: item.name,
              hint: [
                item.brand,
                item.color,
                item.size && "Size " + item.size,
                item.targetPrice,
                item.note,
              ]
                .filter(Boolean)
                .join(" · "),
            }))}
            value={selected}
            disabled={busy}
            onChange={setSelected}
          />
        )}
        {(!latest || chat) && (
          <form id={formId} onSubmit={submit}>
            <Stack gap={12}>
              <TextareaField
                label={
                  chat
                    ? latest
                      ? "Reply to the stylist"
                      : "What would you like to add?"
                    : "Shopping priorities (optional)"
                }
                hint={
                  chat
                    ? latest
                      ? undefined
                      : "Describe the piece and any preferences for size, color or price."
                    : "The stylist will look for gaps and pieces that work with clothes you own."
                }
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                rows={2}
                maxLength={1200}
                required={chat}
                disabled={busy}
              />
            </Stack>
          </form>
        )}
        <ErrorNote message={task.error} />
      </Stack>
    </Dialog>
  );
}
