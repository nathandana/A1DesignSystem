"use client";
import { LoadingState } from "./LoadingState";
import { catalogCategory } from "../lib/categories";
import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  reviewLabels,
  slotLabels,
  slots,
  type ChatHistoryLook,
  type Wear,
  type WearPage,
  type Workspace,
} from "../lib/wardrobe";
import { OutfitVerification, reviewDate } from "./OutfitVerification";
import { OutfitPreview } from "./OutfitPreview";
import { OutfitPreviewImage } from "./OutfitPreviewImage";
import {
  Button,
  Card,
  ErrorNote,
  Grid,
  garmentGridColumns,
  GridItem,
  Heading,
  Link,
  Paragraph,
  Stack,
  useAction,
  type Api,
} from "./ui";

type Props = { data: Workspace; api: Api };
const dateFormat = new Intl.DateTimeFormat(undefined, {
  month: "long",
  day: "numeric",
  year: "numeric",
});

type DaySummary = {
  day: string;
  title: string;
  photo?: string;
  detail: string;
};

function DayCards({ entries }: { entries: DaySummary[] }) {
  const days = new Map<string, DaySummary[]>();
  for (const entry of entries) {
    const group = days.get(entry.day) ?? [];
    group.push(entry);
    days.set(entry.day, group);
  }
  return (
    <Grid
      role="list"
      aria-label="Outfit days"
      className="wear-list history-grid"
      columns={{ ...garmentGridColumns, xs: 1, sm: 2 }}
      gap={16}
    >
      {[...days].map(([day, rows]) => {
        const photo = rows.find((row) => row.photo)?.photo;
        const date = dateFormat.format(new Date(day + "T12:00:00"));
        return (
          <div role="listitem" key={day} className="wardrobe-card-slot">
            <Card
              variant="navigation"
              className="history-tile"
              href={"/history/" + day}
            >
              <div className="history-summary">
                <div className="history-thumbnail">
                  {photo ? (
                    <img src={photo} alt="" loading="lazy" />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="a1-icon material-symbols-outlined"
                    >
                      checkroom
                    </span>
                  )}
                </div>
                <Stack gap={4} className="history-copy">
                  <Paragraph as="span" size="sm" color="muted">
                    <time dateTime={day}>{date}</time>
                  </Paragraph>
                  <Paragraph
                    as="strong"
                    weight="semibold"
                    className="history-summary-title"
                  >
                    {rows[0].title}
                  </Paragraph>
                  <Paragraph as="span" size="sm" color="muted">
                    {rows.length > 1
                      ? rows.length + " outfits"
                      : rows[0].detail}
                  </Paragraph>
                </Stack>
              </div>
            </Card>
          </div>
        );
      })}
    </Grid>
  );
}
function pieceCount(count: number) {
  return count === 1 ? "1 piece" : count + " pieces";
}

function ChatHistory({ looks }: { looks: ChatHistoryLook[] }) {
  if (!looks.length) return null;
  const labels = {
    plan: "Outfit plan",
    idea: "Outfit idea",
    fit_check: "Photo fit check",
  };
  return (
    <Stack as="section" aria-labelledby="chat-history-heading" gap={16}>
      <Heading as="h2" id="chat-history-heading">
        From ChatGPT
      </Heading>
      <Stack as="ol" className="wear-list" gap={16}>
        {looks.map((look, index) => (
          <Card as="li" key={look.day + look.title + index}>
            <Grid
              columns={{ xs: 1, md: look.imageUrl ? 3 : 1 }}
              gap={20}
              alignItems="start"
            >
              {look.imageUrl && (
                <img
                  className="history-source-image"
                  src={look.imageUrl}
                  loading="lazy"
                  alt={
                    (look.kind === "fit_check"
                      ? "Fit-check photo for "
                      : "Outfit illustration for ") + look.title
                  }
                />
              )}
              <GridItem span={{ xs: 1, md: look.imageUrl ? 2 : 1 }}>
                <Stack gap={12} align="start">
                  <Stack gap={4}>
                    <Paragraph size="sm" color="muted">
                      <time dateTime={look.day}>
                        {dateFormat.format(new Date(look.day + "T12:00:00"))}
                      </time>{" "}
                      · {labels[look.kind]}
                    </Paragraph>
                    <Heading as="h3" size="md">
                      {look.title}
                    </Heading>
                  </Stack>
                  <Grid
                    role="list"
                    aria-label={"Items in " + look.title}
                    columns={{ xs: 1, sm: 2 }}
                    className="history-source-pieces"
                    gap={8}
                  >
                    {look.pieces.map((piece) => (
                      <Paragraph
                        as="span"
                        role="listitem"
                        size="sm"
                        key={piece}
                      >
                        {piece}
                      </Paragraph>
                    ))}
                  </Grid>
                  {look.note && (
                    <Paragraph size="sm" color="muted">
                      {look.note}
                    </Paragraph>
                  )}
                </Stack>
              </GridItem>
            </Grid>
          </Card>
        ))}
      </Stack>
    </Stack>
  );
}

function WornOutfit({
  wear,
  data,
  api,
  verify,
}: Props & { wear: Wear; verify: (id: string) => void }) {
  const [replacement, setReplacement] = useState<Wear | null>(null);
  const refresh = useCallback(async () => {
    const result = await api<WearPage>("wear-history?wear=" + wear.id);
    if (result.wears[0]) setReplacement(result.wears[0]);
  }, [api, wear.id]);
  const image = replacement?.preview_url || wear.preview_url;
  const date = dateFormat.format(new Date(wear.day + "T12:00:00"));
  return (
    <Card as="li" className="history-entry">
      <Stack gap={16}>
        <Grid columns={{ xs: 1, md: 3 }} gap={20} alignItems="start">
          {image ? (
            <OutfitPreviewImage
              src={image}
              wornOn={date}
              onUnavailable={refresh}
            />
          ) : (
            <OutfitPreview
              wornOn={date}
              previewPending={Boolean(
                replacement?.preview_pending || wear.preview_pending,
              )}
              outfit={{ id: wear.outfit_id }}
              references={data.references}
              instructions={data.previewInstructions}
              aiEnabled={data.aiEnabled}
              api={api}
              refresh={refresh}
            />
          )}
          <GridItem span={{ xs: 1, md: 2 }}>
            <Stack gap={16}>
              <Grid
                role="list"
                aria-label={"Items worn on " + date}
                columns={{ xs: 1, sm: 2 }}
                gap={12}
              >
                {slots.flatMap((slot) =>
                  wear.pieces
                    .filter((p) => catalogCategory(p) === slot)
                    .map((piece) => {
                      const garment = data.garments.find(
                        (item) => item.id === piece.id,
                      );
                      const photo =
                        garment?.generated_url || garment?.photo_url;
                      return (
                        <Stack
                          key={piece.id}
                          role="listitem"
                          direction="row"
                          align="center"
                          gap={12}
                          className="outfit-piece"
                        >
                          {photo && (
                            <img
                              className="piece-photo"
                              src={photo}
                              alt=""
                              loading="lazy"
                            />
                          )}
                          <Stack gap={4}>
                            <Paragraph as="span" size="sm" color="muted">
                              {slotLabels[slot]}
                            </Paragraph>
                            <Paragraph as="strong" weight="semibold">
                              {piece.name}
                            </Paragraph>
                          </Stack>
                        </Stack>
                      );
                    }),
                )}
              </Grid>
              {wear.review && (
                <Stack gap={4}>
                  <Paragraph weight="semibold">
                    {reviewLabels[wear.review.outcome]}
                  </Paragraph>
                  {wear.review.outcome === "changed" && (
                    <Paragraph size="sm">
                      Suggested ·{" "}
                      {wear.review.suggested.map((p) => p.name).join(", ")}
                    </Paragraph>
                  )}
                  {wear.review.changes && (
                    <Paragraph>{wear.review.changes}</Paragraph>
                  )}
                </Stack>
              )}
              {wear.feedback && (
                <Paragraph color="muted">{wear.feedback}</Paragraph>
              )}
              <Stack align="start">
                <Button
                  variant="secondary"
                  onClick={() => verify(wear.outfit_id)}
                >
                  {wear.review ? "Edit verification" : "Verify outfit"}
                </Button>
              </Stack>
            </Stack>
          </GridItem>
        </Grid>
      </Stack>
    </Card>
  );
}

export function History({
  data,
  api,
  refresh,
  day,
}: Props & { refresh: () => Promise<void>; day?: string }) {
  const [looks, setLooks] = useState<ChatHistoryLook[]>([]);
  const [importing, setImporting] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let current = true;
    api<ChatHistoryLook[]>("wear-history?source=chatgpt")
      .then((rows) => {
        if (current) {
          setLooks(rows);
          setError("");
        }
      })
      .catch((e) => {
        if (current) setError(e.message);
      })
      .finally(() => {
        if (current) setImporting(false);
      });
    return () => {
      current = false;
    };
  }, [api]);

  const [older, setOlder] = useState<Wear[]>([]);
  const [next, setNext] = useState(data.nextWear);
  const task = useAction();
  const router = useRouter();
  const reviewId = useSearchParams().get("review");
  const [edit, setEdit] = useState<string | null | undefined>(
    reviewId && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(reviewId)
      ? reviewId
      : undefined,
  );
  function closeReview() {
    setEdit(undefined);
    if (reviewId) router.replace("/?tab=history", { scroll: false });
  }
  const [saved, setSaved] = useState(0);
  const [skipped, setSkipped] = useState<
    { id: string; day: string; occasion: string }[]
  >([]);
  const [skipError, setSkipError] = useState("");
  const [checkingSkips, setCheckingSkips] = useState(true);
  useEffect(() => {
    let current = true;
    void api<typeof skipped>("outfit-reviews?skipped=1")
      .then((rows) => {
        if (current) {
          setSkipped(rows);
          setSkipError("");
        }
      })
      .catch((e) => {
        if (current) setSkipError(e.message);
      })
      .finally(() => {
        if (current) setCheckingSkips(false);
      });
    return () => {
      current = false;
    };
  }, [api, saved]);
  useEffect(() => {
    setNext(data.nextWear);
    setOlder([]);
  }, [data.nextWear, saved]);
  async function finishReview() {
    await refresh();
    setSaved((n) => n + 1);
    closeReview();
  }
  const [daily, setDaily] = useState<Wear[] | null>(null);
  const [detailError, setDetailError] = useState("");
  useEffect(() => {
    if (!day) return;
    let current = true;
    async function loadDay() {
      const items: Wear[] = [];
      let cursor: string | null = null;
      do {
        const page: WearPage = await api<WearPage>(
          "wear-history?day=" + day + (cursor ? "&before=" + cursor : ""),
        );
        items.push(...page.wears);
        cursor = page.nextWear;
      } while (current && cursor);
      if (current) setDaily(items);
    }
    void loadDay().catch((e) => {
      if (current) setDetailError(e.message);
    });
    return () => {
      current = false;
    };
  }, [api, day, saved]);
  const wears = day ? (daily ?? []) : [...data.wears, ...older];
  const imports = looks.filter((look) => !day || look.day === day);
  const skips = skipped.filter((o) => !day || o.day === day);
  const entries: DaySummary[] = [
    ...wears.map((w) => {
      const photo = w.pieces
        .map((piece) => data.garments.find((g) => g.id === piece.id))
        .find((g) => g?.photo_url || g?.generated_url);
      return {
        day: w.day,
        title:
          w.feedback ||
          w.pieces
            .slice(0, 3)
            .map((p) => p.name)
            .join(", ") ||
          "Recorded outfit",
        photo: w.preview_url || photo?.photo_url || photo?.generated_url,
        detail: [
          pieceCount(w.pieces.length),
          w.review ? reviewLabels[w.review.outcome] : "Worn",
        ].join(" · "),
      };
    }),
    ...imports.map((look) => ({
      day: look.day,
      title: look.title,
      photo: look.imageUrl,
      detail:
        pieceCount(look.pieces.length) +
        " · " +
        (look.kind === "fit_check"
          ? "Fit check"
          : look.kind === "plan"
            ? "Outfit plan"
            : "Outfit idea"),
    })),
    ...skips.map((o) => ({
      day: o.day,
      title: o.occasion || "Skipped outfit",
      detail: "Skipped",
    })),
  ].sort((a, b) => b.day.localeCompare(a.day));
  function loadMore() {
    if (!next) return;
    void task.run(async () => {
      const page = await api<WearPage>("wear-history?before=" + next);
      setOlder((items) => [...items, ...page.wears]);
      setNext(page.nextWear);
    });
  }
  return (
    <Stack gap={24}>
      {day && <Link href="/?tab=history">Back to History</Link>}
      <Stack direction="row" justify="between" align="center" wrap gap={12}>
        <Heading as="h1" size={{ xs: "xl", lg: "xxl" }}>
          {day ? reviewDate(day) : "History"}
        </Heading>
        {!day && (
          <Button onClick={() => setEdit(null)}>Verify an outfit</Button>
        )}
      </Stack>
      {saved > 0 && (
        <Paragraph role="status">Outfit verification saved.</Paragraph>
      )}
      {edit !== undefined && (
        <OutfitVerification
          outfit={edit}
          garments={data.garments}
          api={api}
          close={closeReview}
          saved={finishReview}
        />
      )}
      {!day ? (
        <Stack as="section" gap={16} aria-labelledby="worn-heading">
          <Heading as="h2" id="worn-heading">
            Outfits by date
          </Heading>
          {entries.length ? (
            <DayCards entries={entries} />
          ) : importing || checkingSkips ? (
            <LoadingState title="Loading outfit history" />
          ) : (
            <Paragraph color="muted">
              Verify an outfit to record what you wore.
            </Paragraph>
          )}
          <ErrorNote message={task.error} />
          {next && (
            <Stack align="start">
              <Button
                variant="secondary"
                onClick={loadMore}
                loading={task.pending}
              >
                Show older outfits
              </Button>
            </Stack>
          )}
        </Stack>
      ) : (
        <>
          {detailError ? (
            <ErrorNote message={detailError} />
          ) : !daily ? (
            <LoadingState title="Loading outfit details" />
          ) : (
            !!wears.length && (
              <Stack as="section" gap={16} aria-label="Outfits worn">
                <Heading as="h2">What you wore</Heading>
                <Stack as="ol" className="wear-list" gap={24}>
                  {wears.map((wear) => (
                    <WornOutfit
                      key={wear.id + wear.outfit_id}
                      wear={wear}
                      data={data}
                      api={api}
                      verify={setEdit}
                    />
                  ))}
                </Stack>
              </Stack>
            )
          )}
          <ChatHistory looks={imports} />

          {!!skips.length && (
            <Stack as="section" gap={12} aria-label="Skipped outfits">
              <Heading as="h2">Skipped outfits</Heading>
              <Stack as="ul" className="wear-list" gap={16}>
                {skips.map((o) => (
                  <Card as="li" key={o.id}>
                    <Stack
                      direction="row"
                      justify="between"
                      align="center"
                      gap={12}
                      wrap
                    >
                      <Stack gap={4}>
                        <Heading as="h3" size="md">
                          <time dateTime={o.day}>{reviewDate(o.day)}</time>
                        </Heading>
                        {o.occasion && <Paragraph>{o.occasion}</Paragraph>}
                      </Stack>
                      <Button variant="secondary" onClick={() => setEdit(o.id)}>
                        Edit verification
                      </Button>
                    </Stack>
                  </Card>
                ))}
              </Stack>
            </Stack>
          )}
          {daily &&
            !entries.length &&
            !importing &&
            !checkingSkips &&
            !error &&
            !skipError && (
              <Paragraph color="muted">
                No outfits recorded for this date.
              </Paragraph>
            )}
        </>
      )}
      <ErrorNote message={error || skipError} />
    </Stack>
  );
}
