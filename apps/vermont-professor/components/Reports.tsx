"use client";
import { LoadingState } from "./LoadingState";
import { useSearchParams } from "next/navigation";
import { useId, useEffect, useRef, useState } from "react";
import {
  Button,
  ButtonContainer,
  Card,
  ChoiceGroup,
  Dialog,
  ErrorNote,
  Heading,
  IconButton,
  Link,
  MessageEmptyState,
  Paragraph,
  Stack,
  TextField,
  TextareaField,
  jsonPost,
  useAction,
  type Api,
} from "./ui";
const kinds = { bug: "Bug", feature: "Feature request" };
const states = {
  new: "New",
  reviewing: "Under review",
  needs_input: "Needs details",
  released: "Released",
};
export type Report = {
  id: string;
  kind: keyof typeof kinds;
  status: keyof typeof states;
  title: string;
  details: string;
  page: string;
  created_at: string;
  resolution: string;
};
type Page = { reports: Report[]; more: boolean };
export function ReportForm({
  api,
  close,
  onSaved,
}: {
  api: Api;
  close: () => void;
  onSaved: () => void;
}) {
  const formId = useId();
  const [kind, setKind] = useState<"bug" | "feature">("bug"),
    [saved, setSaved] = useState(false);
  const id = useRef(crypto.randomUUID()),
    task = useAction();
  return (
    <Dialog
      open
      title={saved ? "Report submitted" : "Report a bug or request a feature"}
      aria-label={
        saved ? "Report submitted" : "Report a bug or request a feature"
      }
      onClose={task.pending ? undefined : close}
      footer={
        <ButtonContainer align="end">
          {saved ? (
            <Button onClick={close}>Done</Button>
          ) : (
            <>
              <Button type="submit" form={formId} loading={task.pending}>
                Submit report
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={task.pending}
                onClick={close}
              >
                Cancel
              </Button>
            </>
          )}
        </ButtonContainer>
      }
    >
      {saved ? (
        <Stack gap={16} align="start">
          <Paragraph>
            Your report is saved. You can follow its progress in Reports.
          </Paragraph>
          <Link href="/reports">View my reports</Link>
        </Stack>
      ) : (
        <form
          id={formId}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void task.run(async () => {
              await api(
                "reports",
                jsonPost({
                  id: id.current,
                  kind,
                  title: f.get("title"),
                  details: f.get("details"),
                  page: window.location.pathname,
                }),
              );
              onSaved();
              setSaved(true);
            });
          }}
        >
          <Stack gap={16}>
            <ChoiceGroup
              label="Report type"
              value={kind}
              onChange={(v) => setKind(v as "bug" | "feature")}
              options={[
                { value: "bug", label: "Bug" },
                { value: "feature", label: "Feature request" },
              ]}
            />
            <TextField name="title" label="Title" required maxLength={140} />
            <TextareaField
              name="details"
              label="Details"
              hint={
                kind === "bug"
                  ? "What did you do, what happened, and what did you expect? Include any error reference."
                  : "Describe what you would like to do and how it would help."
              }
              rows={4}
              maxLength={4000}
              required
            />
            <ErrorNote message={task.error} />
            <Link href="/reports">View my reports</Link>
          </Stack>
        </form>
      )}
    </Dialog>
  );
}
export function Reports({
  api,
  revision,
  open,
}: {
  api: Api;
  revision: number;
  open: () => void;
}) {
  const reportId = useSearchParams().get("report");
  const [items, setItems] = useState<Report[] | null>(null),
    [more, setMore] = useState(false),
    [error, setError] = useState(""),
    [pages, setPages] = useState(1),
    [loading, setLoading] = useState(false);
  useEffect(() => {
    let active = true,
      busy = false;
    async function load() {
      if (busy || document.visibilityState !== "visible") return;
      busy = true;
      setLoading(true);
      try {
        const result = await Promise.all(
          Array.from({ length: pages }, (_, i) =>
            api<Page>(
              reportId
                ? "reports?id=" + encodeURIComponent(reportId)
                : "reports?offset=" + i * 25,
            ),
          ),
        );
        if (active) {
          setItems([
            ...new Map(
              result.flatMap((p) => p.reports).map((r) => [r.id, r]),
            ).values(),
          ]);
          setMore(result[result.length - 1].more);
          setError("");
        }
      } catch (e) {
        if (active)
          setError(e instanceof Error ? e.message : "Could not load reports.");
      } finally {
        busy = false;
        if (active) setLoading(false);
      }
    }
    void load();
    const timer = window.setInterval(load, 30000);
    document.addEventListener("visibilitychange", load);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, [api, revision, pages, reportId]);
  return (
    <Stack gap={20}>
      <Stack direction="row" justify="between" align="center" wrap gap={12}>
        <Heading as="h1">My reports</Heading>
        <IconButton
          icon="add"
          label="New report"
          title="New report"
          variant="secondary"
          aria-haspopup="dialog"
          onClick={open}
        />
      </Stack>
      <ErrorNote message={error} />
      {reportId && <Link href="/reports">All reports</Link>}
      {items === null && !error && (
        <LoadingState title="Loading your reports" />
      )}
      {items?.length === 0 && (
        <MessageEmptyState
          icon="flag"
          title="No reports yet"
          description="Report a bug or request a feature to track it here."
        />
      )}
      {items?.map((r) => (
        <Card key={r.id} as="article" id={"report-" + r.id}>
          <Stack gap={8}>
            <Paragraph size="sm" color="muted">
              {kinds[r.kind]} · {states[r.status]} ·{" "}
              <time dateTime={r.created_at}>
                {new Date(r.created_at).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </time>
            </Paragraph>
            <Heading as="h2" size="md">
              {r.title}
            </Heading>
            <Paragraph className="report-description">{r.details}</Paragraph>
            {r.resolution && <Paragraph>{r.resolution}</Paragraph>}
            <Paragraph size="sm" color="muted">
              Reported from {r.page}
            </Paragraph>
          </Stack>
        </Card>
      ))}
      {more && (
        <Button
          variant="secondary"
          loading={loading}
          onClick={() => setPages((n) => n + 1)}
        >
          Show older reports
        </Button>
      )}
    </Stack>
  );
}
