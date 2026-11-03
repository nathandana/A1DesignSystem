import React, { useState } from "react";
import {
  Button,
  Card,
  Grid,
  Heading,
  Paragraph,
  Section,
  Stack,
  Stat,
  Tab,
  TabList,
  TabPanel,
  Tabs,
} from "@gtivr4/a1-design-system-react";
import { Page, PageTitle } from "./ui.jsx";
import {
  milestones,
  phases,
  project,
  risks,
  tasks,
  weekDate,
} from "./roadmap-model.mjs";

const views = ["Overview", "Timeline", "Phases"];
const phaseColors = {
  discovery: "var(--component-chart-series-accent)",
  foundations: "var(--component-chart-series-info)",
  components: "var(--component-chart-series-success)",
  integration: "var(--component-chart-series-warn)",
  platforms: "var(--component-chart-series-error)",
  validation: "var(--component-chart-series-neutral)",
};

function List({ items }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function Overview() {
  const min = phases.reduce((total, phase) => total + phase.min, 0);
  const max = phases.reduce((total, phase) => total + phase.max, 0);
  const lastWeek = Math.max(...phases.map((phase) => phase.end));
  return (
    <Stack gap="lg">
      <Section padding="md" surface="accent" radius="lg">
        <Stack gap="sm">
          <Heading as="h2" type="display" size="sm">
            A design system ready for people and AI.
          </Heading>
          <Paragraph>
            Modernize the design system for designers, developers and AI agents,
            with research and validation guiding the work across web and other
            platforms.
          </Paragraph>
        </Stack>
      </Section>
      <Grid columns={{ xs: 1, sm: 2, lg: 3 }} gap="md">
        <Card>
          <Stat
            title="Planned timeline"
            value={`Week ${lastWeek}`}
            format="none"
            size="sm"
            description="Overlapping phases"
          />
        </Card>
        <Card>
          <Stat
            title="Estimated effort"
            value={`${min}–${max}`}
            format="none"
            size="sm"
            description="Person-days"
          />
        </Card>
        <Card>
          <Stat
            title="Project phases"
            value={String(phases.length)}
            format="none"
            size="sm"
            description="Proposed workstreams"
          />
        </Card>
      </Grid>
      <section>
        <Heading as="h2" size="md">
          Milestone targets
        </Heading>
        <List
          items={milestones.map(
            (milestone) => `Week ${milestone.week} — ${milestone.title}`,
          )}
        />
      </section>
      <section>
        <Heading as="h2" size="md">
          Questions and risks
        </Heading>
        <List items={risks.map((risk) => `${risk.title}: ${risk.detail}`)} />
      </section>
    </Stack>
  );
}

function Timeline() {
  const [zoomedIn, setZoomedIn] = useState(false);
  const lastWeek = Math.max(...phases.map((phase) => phase.end));
  const dateFormat = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const dateForWeek = (week) =>
    new Date(`${weekDate(project.startDate, week)}T12:00:00Z`);
  const startLabel = new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(dateForWeek(1));
  return (
    <Stack gap="md">
      <Paragraph>
        Phases overlap. Timing is provisional and will be refined as scope and
        capacity are confirmed.
      </Paragraph>
      <Stack direction="row" gap="sm" wrap align="center">
        <Button
          variant="secondary"
          icon="zoom_out"
          disabled={!zoomedIn}
          onClick={() => setZoomedIn(false)}
        >
          Zoom out
        </Button>
        <Button
          variant="secondary"
          icon="zoom_in"
          disabled={zoomedIn}
          onClick={() => setZoomedIn(true)}
        >
          Zoom in
        </Button>
        <Paragraph size="sm">Assumed start: {startLabel}</Paragraph>
      </Stack>
      <div
        className="a1-sce-roadmap-scroll"
        role="region"
        aria-label="Project timeline, scroll horizontally to see all weeks"
        tabIndex={0}
      >
        <div
          className={`a1-sce-roadmap-timeline${zoomedIn ? " a1-sce-roadmap-timeline--zoomed" : ""}`}
        >
          <div className="a1-sce-roadmap-header">
            <div className="a1-sce-roadmap-name">Phase</div>
            <div
              className="a1-sce-roadmap-grid"
              style={{ "--roadmap-columns": lastWeek }}
            >
              {Array.from({ length: lastWeek }, (_, index) => (
                <span className="a1-sce-roadmap-tick" key={index}>
                  W{index + 1}
                  {zoomedIn && (
                    <span className="a1-sce-roadmap-dates">
                      {dateFormat.formatRange(
                        dateForWeek(index + 1),
                        dateForWeek(index + 2),
                      )}
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>
          {phases.map((phase, index) => (
            <div
              className="a1-sce-roadmap-row a1-sce-roadmap-phase"
              key={phase.id}
              data-phase={phase.id}
              style={{
                "--phase-color":
                  phaseColors[phase.id] ||
                  "var(--component-chart-series-neutral)",
              }}
            >
              <div className="a1-sce-roadmap-name">
                {index + 1}. {phase.name}{" "}
                <span>
                  · Weeks {phase.start}–{phase.end}
                </span>
              </div>
              <div
                className="a1-sce-roadmap-grid"
                style={{ "--roadmap-columns": lastWeek }}
                aria-hidden="true"
              >
                <div
                  className="a1-sce-roadmap-phase-bar"
                  style={{ gridColumn: `${phase.start} / ${phase.end + 1}` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
      <section>
        <Heading as="h2" size="md">
          Milestone targets
        </Heading>
        <List
          items={milestones.map(
            (milestone) => `Week ${milestone.week} — ${milestone.title}`,
          )}
        />
      </section>
    </Stack>
  );
}

function Phases() {
  return (
    <Stack gap="lg">
      {phases.map((phase, index) => (
        <Section
          key={phase.id}
          padding="md"
          surface="panel"
          radius="md"
          className="a1-sce-roadmap-phase-card"
          data-phase={phase.id}
          style={{
            "--phase-color":
              phaseColors[phase.id] || "var(--component-chart-series-neutral)",
          }}
        >
          <Stack gap="sm">
            <Heading as="h2" size="md">
              {index + 1}. {phase.name}
            </Heading>
            <Paragraph>{phase.objective}</Paragraph>
            <Paragraph>
              <strong>
                Weeks {phase.start}–{phase.end}
              </strong>{" "}
              · {phase.min}–{phase.max} person-days
            </Paragraph>
            <Heading as="h3" size="sm">
              Deliverables
            </Heading>
            <List
              items={tasks
                .filter((task) => task.phaseId === phase.id)
                .map((task) => task.title)}
            />
            <Heading as="h3" size="sm">
              Planned outputs
            </Heading>
            <List items={phase.outputs} />
          </Stack>
        </Section>
      ))}
    </Stack>
  );
}

export function Roadmap() {
  const [view, setView] = useState("Overview");
  return (
    <Page
      title={
        <PageTitle
          title="Project roadmap"
          description="An independent working plan for SCE design-system modernization and AI readiness."
        />
      }
    >
      <Stack gap="lg">
        <Tabs value={view} onChange={setView}>
          <TabList>
            {views.map((name) => (
              <Tab key={name} value={name}>
                {name}
              </Tab>
            ))}
          </TabList>
          <TabPanel value="Overview">
            <Overview />
          </TabPanel>
          <TabPanel value="Timeline">
            <Timeline />
          </TabPanel>
          <TabPanel value="Phases">
            <Phases />
          </TabPanel>
        </Tabs>
      </Stack>
    </Page>
  );
}
