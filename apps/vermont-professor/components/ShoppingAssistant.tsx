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
  Heading,
  Link,
  Card,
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
  wishlist = false,
}: {
  wishlist?: boolean;
  api: Api;
  mode: ShoppingMode;
  close: () => void;
  saved: (count: number, selected: number) => Promise<void>;
}) {
  const formId = useId();
  const chat = mode === "shopping_chat";
  const title = chat ? "Shopping chat" : "Analyze wardrobe";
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
        jsonPost({
          action: wishlist ? "add-wishlist-items" : "add-shopping-items",
          mode,
          items,
        }),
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
              {chat ? "Send" : "Analyze wardrobe"}
            </Button>
          )}
          {!!latest?.items.length && (
            <Button
              onClick={addSelected}
              disabled={busy || !selected.length}
              loading={busy && saving}
            >
              {wishlist ? "Add to wishlist" : "Add to shopping list"}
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
        {!chat && !latest && (
          <Paragraph>
            The stylist reviews your full wardrobe and style preferences, then
            suggests ways to wear your clothes and pieces worth adding.
          </Paragraph>
        )}
        {!chat && !!latest?.wardrobeCount && (
          <Paragraph size="sm" color="muted" role="status">
            {latest.wardrobeCount === 1
              ? "1 garment reviewed"
              : latest.wardrobeCount + " garments reviewed"}
          </Paragraph>
        )}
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
        {latest?.changes?.length ? (
          <Stack gap={12}>
            <Heading as="h2" size="md">
              Style changes to try
            </Heading>
            {latest.changes.map((change, i) => (
              <Card key={i}>
                <Stack gap={8}>
                  <Paragraph>{change.suggestion}</Paragraph>
                  <Stack direction="row" wrap gap={12}>
                    {change.pieces.map((piece) => (
                      <Link
                        size="sm"
                        href={"/wardrobe/" + piece.id}
                        key={piece.id}
                      >
                        {piece.name}
                      </Link>
                    ))}
                  </Stack>
                </Stack>
              </Card>
            ))}
          </Stack>
        ) : null}
        {!!latest?.items.length && (
          <CheckboxGroup
            label={
              wishlist
                ? "Suggested additions for Wishlist"
                : "Items to add to Shopping"
            }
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
                    : "What would you like to update? (optional)"
                }
                hint={
                  chat
                    ? latest
                      ? undefined
                      : "Describe the piece and any preferences for size, color or price."
                    : "For example, make my work outfits more relaxed while keeping my favorite jackets."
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
