"use client";
import { useEffect, useState } from "react";
import type {
  ChatHistoryLook,
  Garment,
  WearPage,
  Workspace,
} from "../lib/wardrobe";
import type { Plan } from "../lib/studio";
import type { Report } from "./Reports";
import {
  findResults,
  itemResult,
  wearResult,
  importedResult,
  planResult,
  pageResults,
  type Result,
} from "../lib/site-search";
import {
  Button,
  ButtonContainer,
  Card,
  Dialog,
  IconButton,
  Paragraph,
  SearchField,
  Stack,
  type Api,
} from "./ui";

export function SiteSearch({ api, data }: { api: Api; data: Workspace }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        event.key.toLowerCase() !== "k" ||
        !(event.metaKey || event.ctrlKey) ||
        event.altKey ||
        event.defaultPrevented ||
        document.querySelector('[aria-modal="true"]')
      )
        return;
      event.preventDefault();
      setOpen(true);
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  return (
    <>
      <IconButton
        label="Search Professor"
        icon="search"
        size="sm"
        variant="secondary"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      />
      {open && (
        <SearchDialog api={api} data={data} close={() => setOpen(false)} />
      )}
    </>
  );
}

function SearchDialog({
  api,
  data,
  close,
}: {
  api: Api;
  data: Workspace;
  close: () => void;
}) {
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState(() => pageResults(data));
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState<string[]>([]);
  const [limit, setLimit] = useState(12);
  const started = !!query.trim();
  useEffect(() => {
    if (!started) return;
    let active = true;
    const controller = new AbortController();
    const get = <T,>(path: string) =>
      api<T>(path, { signal: controller.signal });
    const add = (next: Result[]) => {
      if (active) setRows((prev) => [...prev, ...next]);
    };
    async function moreHistory() {
      let cursor = data.nextWear;
      while (active && cursor) {
        const page: WearPage = await get<WearPage>(
          "wear-history?before=" + cursor,
        );
        add(page.wears.map(wearResult));
        cursor = page.nextWear;
      }
    }
    async function reports() {
      for (let offset = 0; active; offset += 25) {
        const page = await get<{ reports: Report[]; more: boolean }>(
          "reports?offset=" + offset,
        );
        add(
          page.reports.map((r) => ({
            area: "My reports",
            title: r.title,
            href: "/reports?report=" + r.id,
            terms: [r.details, r.kind, r.status, r.resolution].join(" "),
          })),
        );
        if (!page.more) break;
      }
    }
    const sources: Record<string, () => Promise<void>> = {
      "Wishlist and Shopping": async () => {
        const rows = await get<Garment[]>("catalog-items?list=search");
        add(
          rows.flatMap((g) => [
            ...(g.catalog_state === "wishlist"
              ? [itemResult(g, "Wishlist")]
              : []),
            ...(g.shopping_at ? [itemResult(g, "Shopping")] : []),
          ]),
        );
      },
      Future: async () => {
        const names = new Map(data.garments.map((g) => [g.id, g.name]));
        add(
          (
            await get<(Plan & { id: string })[]>(
              "style-studio?collection=plans",
            )
          ).map((plan) => planResult(plan, names)),
        );
      },
      "Older outfits": moreHistory,
      "Imported outfits": async () =>
        add(
          (await get<ChatHistoryLook[]>("wear-history?source=chatgpt")).map(
            importedResult,
          ),
        ),
      "Skipped outfits": async () =>
        add(
          (
            await get<{ occasion: string; day: string }[]>(
              "outfit-reviews?skipped=1",
            )
          ).map((o) => ({
            title: o.day + " · " + o.occasion,
            href: "/history/" + o.day,
            area: "History",
            terms: "skipped",
          })),
        ),
      Reports: reports,
    };
    setLoading(true);
    setRows(pageResults(data));
    setUnavailable([]);
    void Promise.all(
      Object.entries(sources).map(async ([label, fetchRows]) => {
        try {
          await fetchRows();
        } catch {
          if (active) setUnavailable((prev) => [...prev, label]);
        }
      }),
    ).then(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [api, data, started]);
  const matches = findResults(rows, query);
  return (
    <Dialog
      open
      initialFocusId="site-search-input"
      title="Search Professor"
      aria-label="Search Professor"
      onClose={close}
      footer={
        <ButtonContainer align="end">
          <Button variant="secondary" onClick={close}>
            Close
          </Button>
        </ButtonContainer>
      }
    >
      <Stack gap={16}>
        <SearchField
          id="site-search-input"
          label="Search the app"
          hint="Try a brand, occasion or date."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(12);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing && matches[0]) {
              e.preventDefault();
              window.location.assign(matches[0].href);
            }
          }}
        />
        {started && (
          <>
            <Paragraph role="status" size="sm" color="muted">
              {loading
                ? "Searching…"
                : matches.length === 0
                  ? "No results. Try another name, item or date."
                  : matches.length === 1
                    ? "1 result"
                    : matches.length + " results"}
            </Paragraph>
            {unavailable.length > 0 && (
              <Paragraph role="alert" size="sm">
                Couldn’t search {unavailable.join(", ")}. Reopen search to try
                again.
              </Paragraph>
            )}
            <Stack gap={8}>
              {matches.slice(0, limit).map((result) => (
                <Card variant="navigation" href={result.href} key={result.href}>
                  <Stack gap={4}>
                    <Paragraph as="span" size="sm" color="muted">
                      {result.area}
                    </Paragraph>
                    <Paragraph as="strong" weight="semibold">
                      {result.title}
                    </Paragraph>
                  </Stack>
                </Card>
              ))}
            </Stack>
            {matches.length > limit && (
              <Button variant="secondary" onClick={() => setLimit(limit + 12)}>
                Show more results
              </Button>
            )}
          </>
        )}
      </Stack>
    </Dialog>
  );
}
