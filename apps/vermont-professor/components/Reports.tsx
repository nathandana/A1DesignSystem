"use client";
import { useEffect, useRef, useState } from "react";
import {
  Button,
  ButtonContainer,
  Card,
  ChoiceGroup,
  Dialog,
  ErrorNote,
  Heading,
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
type Report = {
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
    >
      {saved ? (
        <Stack gap={16} align="start">
          <Paragraph>
            Your report is saved. You can follow its progress in Reports.
          </Paragraph>
          <Link href="/reports">View my reports</Link>
          <Button onClick={close}>Done</Button>
        </Stack>
      ) : (
        <form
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
            <ButtonContainer>
              <Button type="submit" loading={task.pending}>
                Submit report
              </Button>
              <Link href="/reports">View my reports</Link>
            </ButtonContainer>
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
  const [items, setItems] = useState<Report[] | null>(null),
    [more, setMore] = useState(false),
    [error, setError] = useState(""),
    task = useAction();
  useEffect(() => {
    let active = true;
    api<Page>("reports")
      .then((r) => {
        if (active) {
          setItems(r.reports);
          setMore(r.more);
          setError("");
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [api, revision]);
  return (
    <Stack gap={20}>
      <Stack direction="row" justify="between" align="center" wrap gap={12}>
        <Heading as="h1">My reports</Heading>
        <Button onClick={open}>New report</Button>
      </Stack>
      <ErrorNote message={error || task.error} />
      {items === null && !error && (
        <Paragraph role="status">Loading reports…</Paragraph>
      )}
      {items?.length === 0 && (
        <MessageEmptyState
          icon="flag"
          title="No reports yet"
          description="Report a bug or request a feature to track it here."
        />
      )}
      {items?.map((r) => (
        <Card key={r.id} as="article">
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
          loading={task.pending}
          onClick={() =>
            void task.run(async () => {
              const next = await api<Page>(
                "reports?offset=" + (items?.length ?? 0),
              );
              setItems((list) => [
                ...(list ?? []),
                ...next.reports.filter(
                  (r) => !list?.some((p) => p.id === r.id),
                ),
              ]);
              setMore(next.more);
            })
          }
        >
          Show older reports
        </Button>
      )}
    </Stack>
  );
}
