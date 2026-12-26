"use client";
import { useMobile } from "./useMobile";
import { LoadingState } from "./LoadingState";
import type { Workspace } from "../lib/wardrobe";
import { Button, ErrorNote, SegmentedControl, Stack, type Actions } from "./ui";
import { History } from "./History";
import { FitCheck } from "./FitCheck";
import { Planner } from "./Planner";
import { Today } from "./Today";

const tabs = [
  { value: "history", label: "History", icon: "history" },
  { value: "today", label: "Today", icon: "today" },
  { value: "tomorrow", label: "Tomorrow", icon: "event" },
  { value: "future", label: "Future", icon: "date_range" },
  { value: "fit-check", label: "Fit check", icon: "checkroom" },
] as const;

export function stylistTab(value: string | null) {
  return tabs.find((tab) => tab.value === value)?.value ?? null;
}

export function Stylist({
  tab,
  data,
  current,
  error,
  api,
  refresh,
}: Actions & {
  tab: ReturnType<typeof stylistTab>;
  data: Workspace;
  current: boolean;
  error: string;
}) {
  const mobile = useMobile();
  const active =
    tab ??
    (current
      ? data.day === data.today
        ? "today"
        : "tomorrow"
      : new Date().getHours() < 12
        ? "today"
        : "tomorrow");
  return (
    <Stack as="section" aria-label="Stylist" gap={0}>
      <SegmentedControl
        aria-label="Stylist view"
        options={
          mobile
            ? [...tabs]
            : tabs.map(({ value, label }) => ({ value, label }))
        }
        labelMode={mobile ? "none" : "all"}
        value={active}
        size={mobile ? "sm" : "lg"}
        fullWidth
        onChange={(next) => {
          if (next !== tab) window.history.pushState(null, "", "/?tab=" + next);
        }}
      />
      {error && (
        <>
          <ErrorNote message={error} />
          <Button variant="secondary" size="sm" onClick={refresh}>
            Try again
          </Button>
        </>
      )}
      <div className="stylist-panel" key={active}>
        {active === "history" ? (
          <History data={data} refresh={refresh} api={api} />
        ) : active === "future" ? (
          <Planner data={data} api={api} refresh={refresh} />
        ) : active === "fit-check" ? (
          <FitCheck data={data} api={api} />
        ) : current ? (
          <Today key={data.day} data={data} api={api} refresh={refresh} />
        ) : (
          !error && <LoadingState title="Loading your outfit" />
        )}
      </div>
    </Stack>
  );
}
