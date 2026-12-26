"use client";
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

function ChatHistory({ api }: { api: Api }) {
  const [looks, setLooks] = useState<ChatHistoryLook[]>([]);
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
      });
    return () => {
      current = false;
    };
  }, [api]);
  if (error) return <ErrorNote message={error} />;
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
        {looks.map((look) => (
          <Card as="li" key={look.day + look.conversation + look.title}>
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
                  <Link
                    href={"https://chatgpt.com/c/" + look.conversation}
                    size="sm"
                  >
                    View conversation
                  </Link>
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
        <Heading as="h3" size="md">
          <time dateTime={wear.day}>{date}</time>
        </Heading>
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
}: Props & { refresh: () => Promise<void> }) {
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
    if (reviewId) router.replace("/history", { scroll: false });
  }
  const [saved, setSaved] = useState(0);
  const [skipped, setSkipped] = useState<
    { id: string; day: string; occasion: string }[]
  >([]);
  const [skipError, setSkipError] = useState("");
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
  const wears = [...data.wears, ...older];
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
      <Stack direction="row" justify="between" align="center" wrap gap={12}>
        <Heading as="h1" size={{ xs: "xl", lg: "xxl" }}>
          History
        </Heading>
        <Button onClick={() => setEdit(null)}>Verify an outfit</Button>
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
      <Stack as="section" gap={16} aria-labelledby="worn-heading">
        <Heading as="h2" id="worn-heading">
          Recently worn
        </Heading>
        {wears.length ? (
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
      <ChatHistory api={api} />
      {!!skipped.length && (
        <Stack as="section" gap={12} aria-label="Skipped outfits">
          <Heading as="h2">Skipped outfits</Heading>
          <Stack as="ul" className="wear-list" gap={16}>
            {skipped.map((o) => (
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
      <ErrorNote message={skipError} />
    </Stack>
  );
}
