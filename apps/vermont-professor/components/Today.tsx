"use client";
import NextLink from "next/link";
import { useRef, useState } from "react";
import { OutfitPiece } from "./OutfitPiece";
import { WardrobeGaps } from "./Planner";
import { OutfitPicker } from "./OutfitPicker";
import { OutfitPreview } from "./OutfitPreview";
import { OutfitVersions } from "./OutfitVersions";
import { AdjustOutfit, DailySuggestion, ForecastSummary } from "./DailyStylist";
import {
  localDay,
  missingSlots,
  slotLabels,
  type Outfit,
  type Workspace,
} from "../lib/wardrobe";
import {
  Blockquote,
  Button,
  ButtonContainer,
  Dialog,
  ErrorNote,
  Grid,
  Heading,
  IconButton,
  Link,
  MessageBadge,
  Paragraph,
  Stack,
  StickyActions,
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
          day: localDay(),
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
    >
      <form onSubmit={submit}>
        <Stack gap={16}>
          <Paragraph>
            Save these pieces to your wear history for {dayName(localDay())}.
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
          <ButtonContainer align="end">
            <Button type="submit" loading={task.pending}>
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
        </Stack>
      </form>
    </Dialog>
  );
}
export function Today(props: Props) {
  const { data, api, refresh } = props;
  const [dialog, setDialog] = useState<
    "picker" | "swap" | "adjust" | "wear" | "versions" | null
  >(null);
  const [pieceId, setPieceId] = useState<string | null>(null);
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
  const invalid = selected.some(({ id, category }) => {
    const garment = catalog.get(id);
    return (
      !garment?.available ||
      (garment.category !== category &&
        !(category === "layer" && garment.category === "outerwear"))
    );
  });
  function outfitActions(compact = false) {
    const size = compact ? "sm" : undefined;
    const openVersions = () => setDialog("versions");
    return (
      <>
        {!logged && (
          <Button
            size={size}
            disabled={invalid || fresh.pending}
            onClick={() => setDialog("wear")}
          >
            Wore this
          </Button>
        )}
        <Button
          size={size}
          variant="secondary"
          disabled={fresh.pending}
          onClick={() => setDialog(data.aiEnabled ? "adjust" : "swap")}
        >
          {data.aiEnabled ? "Adjust outfit" : "Swap pieces"}
        </Button>
        {data.aiEnabled && (
          <>
            <Button
              size={size}
              className="new-outfit-text"
              variant="secondary"
              loading={fresh.pending}
              onClick={newOutfit}
            >
              New outfit
            </Button>
            {compact && (
              <IconButton
                className="new-outfit-icon"
                size="sm"
                variant="secondary"
                icon={fresh.pending ? "hourglass_empty" : "add"}
                label="New outfit"
                title="New outfit"
                disabled={fresh.pending}
                aria-busy={fresh.pending || undefined}
                onClick={newOutfit}
              />
            )}
          </>
        )}
        <Button
          size={size}
          className="version-history-text"
          variant="secondary"
          disabled={fresh.pending}
          onClick={openVersions}
        >
          Version history
        </Button>
        {compact && (
          <IconButton
            className="version-history-icon"
            size="sm"
            variant="secondary"
            icon="history"
            label="Version history"
            title="Version history"
            aria-haspopup="dialog"
            disabled={fresh.pending}
            onClick={openVersions}
          />
        )}
      </>
    );
  }
  const day = localDay();
  const headline = (
    <Stack as="hgroup" gap={4}>
      <Heading
        as="h1"
        size={{ xs: "lg", lg: "xl" }}
        id="outfit-heading"
        tabIndex={-1}
      >
        Today’s outfit for <time dateTime={day}>{dayName(day, true)}</time>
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
              gap={16}
            >
              {selected.map((piece) => {
                const g = catalog.get(piece.id);
                const photo = g?.photo_url || g?.generated_url;
                return (
                  <Stack
                    key={piece.id}
                    role="listitem"
                    direction="row"
                    align="center"
                    gap={12}
                    className="outfit-piece"
                  >
                    {g && (
                      <button
                        className="piece-hit"
                        aria-label={"View " + g.name}
                        aria-haspopup="dialog"
                        onClick={() => setPieceId(g.id)}
                      />
                    )}
                    {photo ? (
                      <img className="piece-photo" src={photo} alt="" />
                    ) : (
                      <Swatch color={g?.color ?? ""} />
                    )}
                    <Stack gap={0} className="outfit-piece-label">
                      <Paragraph as="span" size="sm" color="muted">
                        {slotLabels[g?.category ?? piece.category]}
                      </Paragraph>
                      <Paragraph as="strong" weight="semibold">
                        {piece.name ?? "Garment details unavailable"}
                      </Paragraph>
                      {!logged && !g?.available && (
                        <Paragraph size="sm">
                          {g?.catalog_state === "wishlist"
                            ? "Proposed · On your wishlist"
                            : "Unavailable"}
                        </Paragraph>
                      )}
                    </Stack>
                  </Stack>
                );
              })}
            </Grid>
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
            <ButtonContainer className="outfit-inline-actions">
              {outfitActions()}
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
              key={day}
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
      {outfit && (
        <div className="outfit-mobile-actions">
          <StickyActions
            contentWidth="2xl"
            role="group"
            aria-label="Outfit actions"
          >
            <ButtonContainer
              align="center"
              data-action-count={2 + Number(!logged) + Number(data.aiEnabled)}
            >
              {outfitActions(true)}
            </ButtonContainer>
          </StickyActions>
        </div>
      )}
      {(!outfit || data.forecast) && (
        <WardrobeGaps {...props} missing={missing} />
      )}
      {outfit && pieceId && catalog.get(pieceId) && (
        <OutfitPiece
          {...props}
          outfit={outfit}
          garment={catalog.get(pieceId)!}
          close={() => setPieceId(null)}
        />
      )}
      {dialog === "wear" && outfit && (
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
    </Stack>
  );
}
