"use client";
import NextLink from "next/link";
import { useId, useRef, useState } from "react";
import { changeOutfitPiece, OutfitPiece } from "./OutfitPiece";
import { WardrobeGaps } from "./Planner";
import { resolveOutfitOverlaps, wornCategory } from "../lib/outfit-overlaps";
import { OutfitPicker } from "./OutfitPicker";
import { OutfitPreview } from "./OutfitPreview";
import { OutfitVersions } from "./OutfitVersions";
import { OutfitAlternates } from "./OutfitAlternates";
import { AdjustOutfit, DailySuggestion, ForecastSummary } from "./DailyStylist";
import {
  missingSlots,
  slotLabels,
  type Outfit,
  type Workspace,
} from "../lib/wardrobe";
import {
  Blockquote,
  Button,
  ButtonContainer,
  Card,
  OverflowMenu,
  Dialog,
  ErrorNote,
  Grid,
  Heading,
  Link,
  MessageBadge,
  Paragraph,
  Stack,
  Swatch,
  TextareaField,
  jsonPost,
  useAction,
  type Actions,
} from "./ui";

type Props = Actions & { data: Workspace };
function dayName(day: string, long = false) {
  return new Intl.DateTimeFormat(
    undefined,
    long
      ? { weekday: "long", month: "long", day: "numeric" }
      : { month: "short", day: "numeric" },
  ).format(new Date(day + "T12:00:00"));
}
function ConfirmWear({
  outfit,
  api,
  refresh,
  close,
}: Actions & { outfit: Outfit; close: () => void }) {
  const formId = useId();
  const task = useAction();
  const [feedback, setFeedback] = useState("");
  function submit(e: React.FormEvent) {
    e.preventDefault();
    void task.run(async () => {
      await api(
        "outfits",
        jsonPost({
          action: "wear",
          outfit: outfit.id,
          day: outfit.day,
          feedback,
        }),
      );
      await refresh();
      close();
    });
  }
  return (
    <Dialog
      open
      title="Log what you wore"
      onClose={task.pending ? undefined : close}
      footer={
        <ButtonContainer align="end">
          <Button type="submit" form={formId} loading={task.pending}>
            Confirm wear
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
      }
    >
      <form id={formId} onSubmit={submit}>
        <Stack gap={16}>
          <Paragraph>
            Save these pieces to your wear history for {dayName(outfit.day)}.
          </Paragraph>
          <TextareaField
            label="How did it feel? (optional)"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            maxLength={800}
            showCount={false}
            rows={3}
          />
          <ErrorNote message={task.error} />
        </Stack>
      </form>
    </Dialog>
  );
}
export function Today(props: Props) {
  const { data, api, refresh } = props;
  const [dialog, setDialog] = useState<
    "picker" | "swap" | "adjust" | "wear" | "versions" | "alternates" | null
  >(null);
  const [pieceId, setPieceId] = useState<string | null>(null);
  const [replaceOnly, setReplaceOnly] = useState(false);
  const [pieceNotice, setPieceNotice] = useState<{
    id: string;
    text: string;
  } | null>(null);
  const removing = useAction();
  const removeRequest = useRef<{ key: string; id: string } | null>(null);
  const [restored, setRestored] = useState<{
    id: string;
    number: number;
  } | null>(null);
  const outfit = data.outfit;
  const fresh = useAction();
  const newRequest = useRef<{ base: string; id: string } | null>(null);
  function newOutfit() {
    if (!outfit) return;
    void fresh.run(async () => {
      const base = outfit.id + (outfit.adjustment_version ?? "");
      if (newRequest.current?.base !== base)
        newRequest.current = { base, id: crypto.randomUUID() };
      await api(
        "outfits",
        jsonPost({
          action: "new",
          day: outfit.day,
          outfit: outfit.id,
          version: outfit.adjustment_version ?? null,
          request_id: newRequest.current.id,
        }),
      );
      await refresh();
      newRequest.current = null;
      document.getElementById("outfit-heading")?.focus();
    });
  }
  const wear = data.wears.find((w) => w.outfit_id === outfit?.id);
  const logged = Boolean(outfit?.review_outcome || wear);
  const catalog = new Map(
    [...data.garments, ...(data.proposedItems ?? [])].map((g) => [g.id, g]),
  );
  const selected =
    wear?.pieces ??
    outfit?.saved_pieces ??
    outfit?.vp_outfit_pieces.map((p) => ({
      id: p.garment_id,
      category: p.category,
      name: catalog.get(p.garment_id)?.name,
    })) ??
    [];
  const missing = missingSlots(data.garments);
  const openedPiece = selected.find((p) => p.id === pieceId);
  function removePiece(id: string, name: string) {
    if (!outfit) return;
    void removing.run(async () => {
      const key = [outfit.id, outfit.adjustment_version, id].join("/");
      if (removeRequest.current?.key !== key)
        removeRequest.current = { key, id: crypto.randomUUID() };
      const saved = await changeOutfitPiece(
        api,
        outfit,
        id,
        removeRequest.current.id,
      );
      await refresh();
      setPieceNotice({
        id: saved.id,
        text: "Removed " + name + " from this outfit.",
      });
      removeRequest.current = null;
      document.getElementById("outfit-heading")?.focus();
    });
  }
  const { overlaps } = resolveOutfitOverlaps(selected);
  const invalid = selected.some(({ id, category }) => {
    const garment = catalog.get(id);
    return (
      !garment?.available ||
      (garment.category !== category &&
        !(category === "layer" && garment.category === "outerwear"))
    );
  });
  const { day, today } = data;
  const isToday = day === today;
  const headline = (
    <Stack as="hgroup" gap={4}>
      <Heading
        as="h1"
        size={{ xs: "lg", lg: "xl" }}
        id="outfit-heading"
        tabIndex={-1}
      >
        {isToday ? "Today’s outfit for " : "Tomorrow’s outfit for "}
        <time dateTime={day}>{dayName(day, true)}</time>
      </Heading>
      <ForecastSummary data={data} />
    </Stack>
  );
  return (
    <Stack gap={24}>
      {outfit ? (
        <Grid
          className="today-outfit-layout"
          columns={{ xs: 1, md: 2 }}
          alignItems="start"
          gap={24}
        >
          <OutfitPreview
            key={outfit.id + (outfit.adjustment_version ?? "")}
            outfit={outfit}
            references={data.references}
            instructions={data.previewInstructions}
            aiEnabled={data.aiEnabled}
            api={api}
            refresh={refresh}
          />
          <Stack
            as="section"
            className="outfit-details"
            aria-labelledby="outfit-heading"
            gap={16}
          >
            <Stack
              direction="row"
              align="center"
              justify="between"
              gap={12}
              wrap
            >
              {headline}
              {logged && (
                <MessageBadge status="success" subtle size="sm" icon={null}>
                  {outfit.review_outcome === "skipped"
                    ? "Skipped"
                    : "Logged as worn"}
                </MessageBadge>
              )}
            </Stack>
            <Grid
              role="list"
              aria-label="Outfit pieces"
              columns={{ xs: 1, sm: 2 }}
              gap={8}
            >
              {selected.map((piece) => {
                const g = catalog.get(piece.id);
                const name =
                  piece.name ?? g?.name ?? slotLabels[piece.category];
                const photo = g?.photo_url || g?.generated_url;
                const categoryId = "outfit-category-" + piece.id;
                const status =
                  !logged && !g?.available
                    ? g?.catalog_state === "wishlist"
                      ? "Proposed · On your wishlist"
                      : "Unavailable"
                    : "";
                return (
                  <Card
                    key={piece.id}
                    role="listitem"
                    className="outfit-piece-card"
                    actionsLabel={"Actions for " + name}
                    actions={
                      !logged && (
                        <OverflowMenu
                          label={"More actions for " + name}
                          size="sm"
                          disabled={removing.pending || fresh.pending}
                          actions={[
                            {
                              id: "replace",
                              label: "Replace",
                              icon: "swap_horiz",
                            },
                            {
                              id: "remove",
                              label: "Remove",
                              icon: "remove_circle_outline",
                            },
                          ]}
                          onAction={({ id }) => {
                            if (id === "remove") removePiece(piece.id, name);
                            else {
                              setReplaceOnly(true);
                              setPieceId(piece.id);
                            }
                          }}
                        />
                      )
                    }
                  >
                    <Stack
                      className="outfit-piece-summary"
                      direction="row"
                      align="center"
                      gap={8}
                    >
                      {photo ? (
                        <img className="piece-photo" src={photo} alt="" />
                      ) : (
                        <Swatch color={g?.color ?? ""} />
                      )}
                      <Stack gap={0} className="outfit-piece-label">
                        <Paragraph
                          as="span"
                          id={categoryId}
                          size="sm"
                          color="muted"
                        >
                          {slotLabels[wornCategory(g ?? piece)]}
                        </Paragraph>
                        <button
                          type="button"
                          className="piece-hit"
                          aria-label={"View " + name}
                          aria-describedby={
                            status
                              ? categoryId + " outfit-status-" + piece.id
                              : categoryId
                          }
                          aria-haspopup="dialog"
                          onClick={() => {
                            setReplaceOnly(false);
                            setPieceId(piece.id);
                          }}
                        >
                          <Paragraph as="strong" weight="semibold">
                            {name}
                          </Paragraph>
                        </button>
                        {status && (
                          <Paragraph
                            as="span"
                            id={"outfit-status-" + piece.id}
                            size="sm"
                          >
                            {status}
                          </Paragraph>
                        )}
                      </Stack>
                    </Stack>
                  </Card>
                );
              })}
            </Grid>
            {pieceNotice?.id === outfit.id && (
              <Paragraph size="sm" role="status">
                {pieceNotice.text}
              </Paragraph>
            )}
            <ErrorNote message={removing.error} />
            {overlaps.length > 0 && (
              <Paragraph size="sm">
                This outfit lists multiple options for{" "}
                {new Intl.ListFormat("en").format(overlaps)}.{" "}
                {logged ? (
                  <Link href={"/history?review=" + outfit.id}>
                    Review what you wore in History
                  </Link>
                ) : (
                  <Button
                    size="sm"
                    variant="tertiary"
                    onClick={() => setDialog("swap")}
                  >
                    Choose which pieces to keep
                  </Button>
                )}
              </Paragraph>
            )}
            {outfit.explanation && (
              <Blockquote className="outfit-reason">
                <Paragraph size="sm" color="muted">
                  {outfit.explanation}
                </Paragraph>
              </Blockquote>
            )}
            {invalid && !logged && (
              <Paragraph>
                {selected.some(
                  (p) => catalog.get(p.id)?.catalog_state === "wishlist",
                )
                  ? "This look includes a proposed piece. Add it to Wardrobe if you own it, or replace it before logging the wear."
                  : "A piece has changed. Swap it before logging this outfit."}
              </Paragraph>
            )}
            <ButtonContainer role="group" aria-label="Outfit actions">
              {isToday && !logged && (
                <Button
                  disabled={invalid || fresh.pending}
                  onClick={() => setDialog("wear")}
                >
                  Wore this
                </Button>
              )}
              <Button
                variant="secondary"
                disabled={fresh.pending}
                onClick={() => setDialog(data.aiEnabled ? "adjust" : "swap")}
              >
                {data.aiEnabled ? "Adjust outfit" : "Swap pieces"}
              </Button>
              <Button
                variant="secondary"
                aria-haspopup="dialog"
                disabled={fresh.pending}
                onClick={() => setDialog("alternates")}
              >
                Alternates
              </Button>
              {data.aiEnabled && (
                <Button
                  variant="secondary"
                  loading={fresh.pending}
                  onClick={newOutfit}
                >
                  New outfit
                </Button>
              )}
              <Button
                variant="secondary"
                aria-haspopup="dialog"
                disabled={fresh.pending}
                onClick={() => setDialog("versions")}
              >
                Version history
              </Button>
            </ButtonContainer>
            {restored &&
              restored.id === (outfit.adjustment_version ?? outfit.id) && (
                <Paragraph role="status">
                  Restored version {restored.number}.
                </Paragraph>
              )}
            <ErrorNote message={fresh.error} />
          </Stack>
        </Grid>
      ) : (
        <Stack gap={20} align="start">
          {headline}
          {missing.length &&
          (!data.aiEnabled || !data.garments.some((g) => g.available)) ? (
            <Paragraph>
              Add an available{" "}
              {missing.map((s) => slotLabels[s].toLowerCase()).join(", ")} to{" "}
              <Link as={NextLink} href="/wardrobe">
                your wardrobe
              </Link>{" "}
              to make an outfit.
            </Paragraph>
          ) : data.aiEnabled ? (
            <DailySuggestion
              day={day}
              api={api}
              refresh={refresh}
              choose={() => setDialog("picker")}
            />
          ) : (
            <>
              <Paragraph>
                The stylist is unavailable. Choose pieces from your wardrobe.
              </Paragraph>
              <Button onClick={() => setDialog("picker")}>Choose pieces</Button>
            </>
          )}
        </Stack>
      )}
      {(dialog === "picker" || dialog === "swap") && (
        <OutfitPicker
          {...props}
          initial={dialog === "swap" ? outfit : null}
          occasion={outfit?.occasion ?? ""}
          close={() => setDialog(null)}
        />
      )}
      {(!outfit || data.forecast) && (
        <WardrobeGaps {...props} missing={missing} />
      )}
      {outfit && openedPiece && (
        <OutfitPiece
          {...props}
          outfit={outfit}
          piece={{
            ...openedPiece,
            name: openedPiece.name ?? slotLabels[openedPiece.category],
          }}
          garment={catalog.get(openedPiece.id)}
          replaceOnly={replaceOnly}
          close={() => setPieceId(null)}
        />
      )}
      {dialog === "wear" && isToday && outfit && (
        <ConfirmWear {...props} outfit={outfit} close={() => setDialog(null)} />
      )}
      {dialog === "versions" && outfit && (
        <OutfitVersions
          {...props}
          outfit={outfit}
          close={() => setDialog(null)}
          restored={(number, id) => {
            setDialog(null);
            setRestored({ id, number });
            document.getElementById("outfit-heading")?.focus();
          }}
        />
      )}
      {dialog === "adjust" && outfit && (
        <AdjustOutfit
          {...props}
          outfit={outfit}
          close={() => setDialog(null)}
          data={data}
        />
      )}
      {outfit && (
        <OutfitAlternates
          key={outfit.id + (outfit.adjustment_version ?? "")}
          {...props}
          outfit={outfit}
          open={dialog === "alternates"}
          close={() => setDialog(null)}
        />
      )}
    </Stack>
  );
}
