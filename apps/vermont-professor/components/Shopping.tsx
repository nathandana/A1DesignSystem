"use client";
import { useCallback, useEffect, useState } from "react";
import { garmentDetails } from "../lib/garment-details";
import { slotLabels, type Garment, type Workspace } from "../lib/wardrobe";
import type { GarmentDraft } from "../lib/studio";
import type { ShoppingMode } from "../lib/shopping";
import {
  Button,
  ButtonContainer,
  Card,
  CheckboxGroup,
  DefinitionList,
  Dialog,
  ErrorNote,
  Grid,
  Heading,
  Link,
  MessageEmptyState,
  Paragraph,
  Stack,
  Swatch,
  TextareaField,
  TextField,
  jsonPost,
  useAction,
  type Actions,
} from "./ui";
import { GarmentForm } from "./Wardrobe";
import { ItemActions } from "./ItemActions";
import { resizePhoto } from "./resize-photo";
import { ShoppingAssistant } from "./ShoppingAssistant";
type Props = Actions & { data: Workspace };
type ListPage = { items: Garment[]; plate?: string };
type Evaluation = GarmentDraft & {
  size: string;
  condition: string;
  fit: string;
  advice: string;
};
function ShoppingEvaluator({
  api,
  close,
  review,
}: {
  api: Actions["api"];
  close: () => void;
  review: (d: Partial<GarmentDraft>, f?: File) => void;
}) {
  const [file, setFile] = useState<File>(),
    [url, setUrl] = useState(""),
    [note, setNote] = useState(""),
    [advice, setAdvice] = useState<Evaluation>(),
    task = useAction();
  useEffect(() => {
    if (!file) {
      setUrl("");
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return (
    <Dialog
      open
      title="Evaluate an item"
      aria-label="Evaluate an item"
      onClose={task.pending ? undefined : close}
    >
      <Stack gap={16}>
        <TextField
          type="file"
          accept="image/*"
          label="Item photo"
          hint="Choose or take a photo of the garment or its label."
          onChange={(e) => {
            setFile(e.target.files?.[0]);
            setAdvice(undefined);
          }}
        />
        {url && (
          <img
            className="shopping-evaluator-photo"
            src={url}
            alt="Item selected for evaluation"
          />
        )}
        <TextareaField
          label="Price, label or fit questions"
          value={note}
          rows={2}
          maxLength={1200}
          onChange={(e) => {
            setNote(e.target.value);
            setAdvice(undefined);
          }}
        />
        <Button
          disabled={!file}
          loading={task.pending}
          onClick={() =>
            void task.run(async () => {
              const form = new FormData();
              form.set("mode", "evaluate");
              form.set("prompt", note);
              form.set("photo", await resizePhoto(file!));
              setAdvice(
                await api<Evaluation>("style-studio", {
                  method: "POST",
                  body: form,
                }),
              );
            })
          }
        >
          Evaluate photo
        </Button>
        {advice && (
          <>
            <Heading as="h3" size="md">
              {advice.name}
            </Heading>
            <DefinitionList
              items={[
                ["Brand", advice.brand],
                ["Size", advice.size],
                ["Fit", advice.fit],
                ["Condition", advice.condition],
              ].map(([label, value]) => ({
                label,
                value: value || "Unconfirmed",
              }))}
            />
            <Paragraph>{advice.advice}</Paragraph>
          </>
        )}
        <ErrorNote message={task.error} />
        <ButtonContainer>
          <Button
            variant="secondary"
            disabled={task.pending || (!file && !note.trim())}
            onClick={() =>
              review(
                {
                  ...advice,
                  note: [advice?.note, advice?.fit, advice?.advice, note]
                    .filter(Boolean)
                    .join("\n")
                    .slice(0, 1200),
                  tags: [
                    ...new Set([...(advice?.tags ?? []), "Under evaluation"]),
                  ],
                },
                file,
              )
            }
          >
            Add to wardrobe
          </Button>
          <Button variant="tertiary" onClick={close}>
            Done
          </Button>
        </ButtonContainer>
      </Stack>
    </Dialog>
  );
}
function Lists({
  list,
  api,
  refresh,
  data,
}: Props & { list: "wishlist" | "shopping" }) {
  const wish = list === "wishlist",
    [page, setPage] = useState<ListPage | null>(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [editing, setEditing] = useState<Garment | null | undefined>(),
    [assistant, setAssistant] = useState<ShoppingMode | null>(null),
    [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<{
      draft: Partial<GarmentDraft>;
      file?: File;
    }>(),
    task = useAction();
  const reload = useCallback(async () => {
    setPage(await api<ListPage>("catalog-items?list=" + list));
    setError("");
  }, [api, list]);
  useEffect(() => {
    let active = true;
    api<ListPage>("catalog-items?list=" + list)
      .then((p) => {
        if (active) {
          setPage(p);
          setError("");
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [api, list]);
  const refreshAll = async () => {
    await Promise.all([refresh(), reload()]);
  };
  const rows = page?.items ?? [];
  return (
    <Stack gap={24}>
      <Stack direction="row" justify="between" align="center" wrap gap={12}>
        <Heading as="h1">{wish ? "Wishlist" : "Shopping"}</Heading>
        <ButtonContainer>
          {!wish && data.aiEnabled && (
            <Button
              aria-haspopup="dialog"
              onClick={() => setAssistant("shopping_chat")}
            >
              Add with chat
            </Button>
          )}
          <Button
            aria-haspopup="dialog"
            onClick={() => setEditing(null)}
            variant={wish || !data.aiEnabled ? "primary" : "secondary"}
          >
            Add item
          </Button>
          {!wish && (
            <>
              <Button
                variant="secondary"
                aria-haspopup="dialog"
                disabled={!data.aiEnabled}
                onClick={() => setAssistant("wardrobe_review")}
              >
                Evaluate wardrobe
              </Button>
              <Button
                variant="secondary"
                aria-haspopup="dialog"
                onClick={() => setEvaluating(true)}
              >
                Evaluate an item
              </Button>
            </>
          )}
        </ButtonContainer>
      </Stack>
      <ErrorNote message={error || task.error} />
      {notice && <Paragraph role="status">{notice}</Paragraph>}
      {!page && !error && <Paragraph role="status">Loading items…</Paragraph>}
      {!!page && !rows.length && (
        <MessageEmptyState
          icon={wish ? "favorite" : "shopping_bag"}
          title={
            wish ? "Your wishlist is empty" : "Your shopping list is empty"
          }
          description={
            wish
              ? "Save a piece you are considering or add one from an outfit."
              : "Add a piece you want to buy or choose one from Wishlist."
          }
        />
      )}
      {!wish && <Link href="/wishlist">Open wishlist</Link>}
      {rows.length > 0 && (
        <Heading as="h2" size="md">
          {wish ? "Wishlist items" : "Shopping list"}
        </Heading>
      )}
      <Grid
        role="list"
        aria-label={wish ? "Your wishlist items" : "Shopping items"}
        columns={{ xs: 1, md: 2 }}
        gap={16}
      >
        {rows.map((g) => {
          const idx = g.source_details?.sheet_index,
            tags = garmentDetails(g).tags;
          return (
            <Card key={g.id} role="listitem">
              <Stack gap={12} className="tile-content">
                <Stack
                  direction="row"
                  align="center"
                  gap={12}
                  className="outfit-piece"
                >
                  {g.photo_url ? (
                    <img className="piece-photo" src={g.photo_url} alt="" />
                  ) : typeof idx === "number" &&
                    idx >= 0 &&
                    idx < 16 &&
                    page?.plate ? (
                    <span
                      role="img"
                      aria-label={"Wishlist illustration of " + g.name}
                      className="wishlist-plate"
                      style={{
                        backgroundImage:
                          "url(" + JSON.stringify(page.plate) + ")",
                        backgroundPosition:
                          ((idx % 4) * 100) / 3 +
                          "% " +
                          (Math.floor(idx / 4) * 100) / 3 +
                          "%",
                      }}
                    />
                  ) : (
                    <Swatch color={g.color} />
                  )}
                  <Stack gap={0}>
                    <Paragraph size="sm" color="muted">
                      {g.source_details?.collection?.name ||
                        slotLabels[g.category]}
                      {g.source_details?.origin === "stylist"
                        ? " · Proposed by stylist"
                        : g.source_details?.origin === "spreadsheet"
                          ? " · From your spreadsheet"
                          : ""}
                    </Paragraph>
                    <Heading as="h3" size="md">
                      {g.name}
                    </Heading>
                  </Stack>
                </Stack>
                <DefinitionList
                  size="sm"
                  items={[
                    ["Date added", g.date_added],
                    ["Target price", g.source_details?.target_price],
                    [
                      "Size",
                      g.source_details?.size_override ?? g.source_details?.size,
                    ],
                    ["Color", g.color],
                    ["Tags", tags.join(", ")],
                  ]
                    .filter(([, v]) => v)
                    .map(([label, value]) => ({
                      label: label!,
                      value: value!,
                    }))}
                />
                {!wish && (
                  <CheckboxGroup
                    label="Purchase status"
                    options={[{ value: "bought", label: "Bought" }]}
                    value={g.bought ? ["bought"] : []}
                    onChange={(v) =>
                      void task.run(async () => {
                        await api(
                          "catalog-items",
                          jsonPost({
                            action: "bought",
                            id: g.id,
                            value: v.includes("bought"),
                            updated_at: g.updated_at,
                          }),
                        );
                        await reload();
                      })
                    }
                  />
                )}
                <Button
                  size="sm"
                  variant="tertiary"
                  onClick={() => setEditing(g)}
                >
                  Edit item
                </Button>
                <ItemActions
                  item={g}
                  api={api}
                  refresh={refreshAll}
                  done={(a) =>
                    setNotice(
                      a === "wardrobe"
                        ? "Added to Wardrobe."
                        : a === "shop"
                          ? "Added to Shopping."
                          : "Item removed.",
                    )
                  }
                />
                {!wish && (
                  <Button
                    size="sm"
                    variant="tertiary"
                    onClick={() =>
                      void task.run(async () => {
                        await api(
                          "catalog-items",
                          jsonPost({
                            action: "unshop",
                            id: g.id,
                            updated_at: g.updated_at,
                          }),
                        );
                        await reload();
                        setNotice("Removed from Shopping.");
                      })
                    }
                  >
                    Remove from shopping list
                  </Button>
                )}
              </Stack>
            </Card>
          );
        })}
      </Grid>
      {assistant && (
        <ShoppingAssistant
          api={api}
          mode={assistant}
          close={() => setAssistant(null)}
          saved={async (count, selected) => {
            await refreshAll();
            setAssistant(null);
            setNotice(
              count < selected
                ? `${count} of ${selected} selected items are on your shopping list. The other items changed since your review.`
                : count === 1
                  ? "1 item is on your shopping list."
                  : `${count} items are on your shopping list.`,
            );
          }}
        />
      )}
      {editing !== undefined && (
        <GarmentForm
          api={api}
          refresh={refreshAll}
          garment={editing}
          live={editing ?? undefined}
          destination={list}
          garments={[...data.garments, ...rows]}
          customCategories={data.customCategories}
          close={() => setEditing(undefined)}
        />
      )}
      {evaluating && (
        <ShoppingEvaluator
          api={api}
          close={() => setEvaluating(false)}
          review={(draft, file) => {
            setEvaluating(false);
            setEvaluation({ draft, file });
          }}
        />
      )}
      {evaluation && (
        <GarmentForm
          api={api}
          refresh={async () => {
            await refreshAll();
            setNotice("Added to Wardrobe.");
          }}
          garment={null}
          draft={evaluation.draft}
          draftPhoto={evaluation.file}
          garments={data.garments}
          customCategories={data.customCategories}
          close={() => setEvaluation(undefined)}
        />
      )}
    </Stack>
  );
}
export function Wishlist(props: Props) {
  return <Lists {...props} list="wishlist" />;
}
export function Shopping(props: Props) {
  return <Lists {...props} list="shopping" />;
}
