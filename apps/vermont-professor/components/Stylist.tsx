"use client";
import { LoadingState } from "./LoadingState";
import type { Workspace } from "../lib/wardrobe";
import {
  Button,
  ErrorNote,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  type Actions,
} from "./ui";
import { FitCheck } from "./FitCheck";
import { Planner } from "./Planner";
import { Today } from "./Today";

const tabs = [
  { value: "today", label: "Today" },
  { value: "tomorrow", label: "Tomorrow" },
  { value: "future", label: "Future" },
  { value: "fit-check", label: "Fit check" },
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
    <section aria-label="Stylist">
      <Tabs
        className="stylist-tabs"
        value={active}
        variant="segment"
        onChange={(next) => {
          if (next !== tab) window.history.pushState(null, "", "/?tab=" + next);
        }}
      >
        <TabList>
          {tabs.map(({ value, label }) => (
            <Tab key={value} value={value}>
              {label}
            </Tab>
          ))}
        </TabList>
        {error && (
          <>
            <ErrorNote message={error} />
            <Button variant="secondary" size="sm" onClick={refresh}>
              Try again
            </Button>
          </>
        )}
        <TabPanel value={active} key={active}>
          {active === "future" ? (
            <Planner data={data} api={api} />
          ) : active === "fit-check" ? (
            <FitCheck data={data} api={api} />
          ) : current ? (
            <Today key={data.day} data={data} api={api} refresh={refresh} />
          ) : (
            !error && <LoadingState title="Loading your outfit" />
          )}
        </TabPanel>
      </Tabs>
    </section>
  );
}
