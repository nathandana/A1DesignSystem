import React, { useEffect, useRef, useState } from "react";
import { Accordion, Button, Heading, Icon, Inverse, Paragraph, SelectField, Stack } from "@gtivr4/a1-design-system-react";
import { SlideDeck } from "../../a1-labs/src/slides/SlideDeck.jsx";
import { ganttWeeks, ganttRange } from "./presentation-gantt.mjs";
import { Page, PageTitle, api, useWorkspace } from "./ui.jsx";
import "./presentation.css";

const Stripe = () => <div className="a1-slides__stripe" data-morph="stripe" aria-hidden="true"><span /><span /><span /><span /><span /><span /></div>;

function SlideContent({ slide }) {
  if (slide.type === "ramp") return <div className="a1-slides__layout a1-slides__layout--ramp a1-sce-slide">
    <div className="a1-slides__ramp" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <span key={i} data-morph={`ramp-${i}`} style={{ background: `var(--component-slides-ramp-${slide.tone}-${i})` }} />)}</div>
    <div className={`a1-slides__card a1-slides__card--${slide.tone === "warm" ? "bottom" : "top"}`} data-morph="title-card"><Paragraph size="sm" color="muted">{slide.subtitle}</Paragraph><Heading as="h2" type="display" size="lg">{slide.title}</Heading></div>
  </div>;
  if (slide.type === "statement") return <div className="a1-slides__layout a1-slides__layout--statement a1-sce-slide" data-tone="info">
    <div className="a1-slides__big-icon" aria-hidden="true"><Icon name="fact_check" /></div>
    <div className="a1-slides__card a1-slides__card--side" data-morph="title-card"><Paragraph size="sm" color="muted">{slide.subtitle}</Paragraph><Heading as="h2" type="display" size="lg">{slide.title}</Heading><Paragraph size="sm">{slide.footer}</Paragraph></div>
  </div>;
  if (slide.type === "collection") return <Inverse className="a1-slides__layout a1-slides__layout--collection a1-sce-slide a1-sce-slide--collection">
    <div data-part><Heading as="h2" size="md">{slide.title}</Heading><Paragraph size="sm" color="muted">{slide.subtitle}</Paragraph></div>
    <ul className="a1-slides__pills">{slide.sections.map((section, i) => <li key={section.label} data-build>
      <span className="a1-slides__pill-icon" aria-hidden="true"><Icon name={['input', 'rule', 'dashboard'][i]} /></span>
      <span><Heading as="h3" size="sm">{section.label}</Heading><Paragraph as="span" size="sm">{section.items.join(" · ")}</Paragraph></span>
    </li>)}</ul>
    <Paragraph size="sm" color="muted">{slide.footer}</Paragraph>
  </Inverse>;
  if (slide.type === "gantt") {
    const weeks = ganttWeeks(slide.chartStart, slide.chartEnd);
    const colors = ["accent", "info", "success", "warn", "error"];
    return <div className="a1-slides__layout a1-slides__layout--banded a1-sce-slide a1-sce-slide--gantt">
      <div className="a1-slides__header" data-morph="header"><Heading as="h2" size="lg">{slide.title}</Heading></div>
      <div className="a1-sce-slide__body" data-part>
        <Paragraph size="md">{slide.subtitle}</Paragraph>
        <table className="a1-sce-gantt" aria-label="Proposed phase schedule and lead effort">
          <thead><tr><th scope="col">Phase</th><th scope="col">Window · lead effort</th><th scope="col"><span className="a1-sr-only">Timeline by week, beginning November 2, 2026</span><div className="a1-sce-gantt__weeks" aria-hidden="true">{weeks.map(week => <span key={week.date}>{week.label}</span>)}</div></th></tr></thead>
          <tbody>{slide.tasks.map((task, i) => {
            const range = ganttRange(slide.chartStart, slide.chartEnd, task.start, task.end);
            return <tr key={task.label}><th scope="row">{task.label}</th><td>{task.range}</td><td><div className="a1-sce-gantt__track" aria-hidden="true"><span className="a1-sce-gantt__bar" style={{ insetInlineStart: `${range.start}%`, inlineSize: `${range.width}%`, background: `var(--component-chart-series-${colors[i]})` }} /></div></td></tr>;
          })}</tbody>
        </table>
        <Paragraph size="sm" color="muted">{slide.footer}</Paragraph>
      </div><Stripe />
    </div>;
  }
  if (slide.type === "opening") return <div className="a1-slides__layout a1-slides__layout--title a1-sce-slide a1-sce-slide--cover">
    <div className="a1-slides__logo" aria-hidden="true"><Icon name="hub" /></div>
    <div className="a1-slides__lockup" data-part><Heading as="h2" size="xl">{slide.title}</Heading><Paragraph size="md">{slide.subtitle}</Paragraph></div>
    <div className="a1-sce-slide__groups" style={{ "--a1-sce-slide-columns": slide.sections.length }}>{slide.sections.map(section => <section className="a1-sce-slide__card" key={section.label}><Heading as="h3" size="sm">{section.label}</Heading><ul>{section.items.map(item => <li key={item}>{item}</li>)}</ul></section>)}</div>
    <ol className="a1-sce-slide__flow" aria-label="Sequence">{slide.flow.map(item => <li key={item}>{item}</li>)}</ol>
    <Paragraph size="sm" color="muted">{slide.footer}</Paragraph><Stripe />
  </div>;
  return <div className={`a1-slides__layout a1-slides__layout--banded a1-sce-slide a1-sce-slide--${slide.type}`}>
    <div className="a1-slides__header" data-morph="header"><Heading as="h2" size={slide.type === "opening" ? "xl" : "lg"}>{slide.title}</Heading></div>
    <div className="a1-sce-slide__body" data-part>
      <Paragraph size="md">{slide.subtitle}</Paragraph>
      {slide.flow && <ol className="a1-sce-slide__flow" aria-label="Sequence">{slide.flow.map(item => <li key={item}>{item}</li>)}</ol>}
      {slide.type === "timeline" ? <div className="a1-sce-slide__timeline">
        <dl>{slide.sections.map(section => <div key={section.label}><dt>{section.label}</dt><dd>{section.items[0]}</dd></div>)}</dl>
        <div className="a1-sce-slide__card"><Heading as="h3" size="sm">Decisions</Heading><ul>{slide.decisions.map(item => <li key={item}>{item}</li>)}</ul></div>
      </div> : <div className="a1-sce-slide__groups" style={{ "--a1-sce-slide-columns": slide.sections.length }}>
        {slide.sections.map(section => <section className="a1-sce-slide__card" key={section.label} data-build>
          <Heading as="h3" size="sm">{section.label}</Heading>
          <ul>{section.items.map(item => <li key={item}>{item}</li>)}</ul>
        </section>)}
      </div>}
      <Paragraph size="sm" color="muted">{slide.footer}</Paragraph>
    </div>
    <Stripe />
  </div>;
}

function slideDefinition(slide) {
  return { id: slide.id, title: slide.title, accent: "var(--semantic-color-action-background)", render: () => <SlideContent slide={slide} /> };
}

export function Presentation() {
  const { dataset } = useWorkspace();
  const [state, setState] = useState({ slides: null, error: "" });
  const [index, setIndex] = useState(0);
  const [fullScreen, setFullScreen] = useState(false);
  const [fullScreenError, setFullScreenError] = useState("");
  const presentationRef = useRef(null);
  const touchStart = useRef(null);
  const wasFullScreen = useRef(false);
  useEffect(() => {
    const onChange = () => {
      const element = presentationRef.current;
      const active = !!element && document.fullscreenElement === element;
      setFullScreen(active);
      if (active) element.querySelector(".a1-slides__stage")?.focus();
      else if (wasFullScreen.current) element?.querySelector("[data-fullscreen-toggle]")?.focus();
      wasFullScreen.current = active;
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  async function toggleFullScreen() {
    setFullScreenError("");
    try {
      if (document.fullscreenElement === presentationRef.current) await document.exitFullscreen();
      else if (presentationRef.current?.requestFullscreen) await presentationRef.current.requestFullscreen();
      else throw new Error("Fullscreen is unavailable");
    } catch {
      setFullScreenError("Full screen could not be opened or closed. Please check your browser settings and try again.");
    }
  }
  function onFullScreenKeyDown(event) {
    if (fullScreen && event.key === "Escape") {
      event.preventDefault();
      toggleFullScreen();
    }
  }
  function onTouchStart(event) {
    if (!fullScreen || event.touches.length !== 1 || !event.target.closest(".a1-slides__stage")) return;
    touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }
  function onTouchEnd(event) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!fullScreen || !start || event.changedTouches.length !== 1) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) <= Math.abs(dy)) return;
    setIndex(current => Math.max(0, Math.min(state.slides.length - 1, current + (dx < 0 ? 1 : -1))));
  }
  useEffect(() => {
    if (dataset !== "sce") return undefined;
    let active = true;
    api("/presentation").then(result => {
      if (active) setState({ slides: result.slides, error: "" });
    }).catch(error => {
      if (active) setState({ slides: null, error: error.message });
    });
    return () => { active = false; };
  }, [dataset]);
  const slide = state.slides?.[index];
  return <Page contentWidth="xl" title={<PageTitle title="Planning presentation" description="A proposed plan for consistent AI-assisted design and development." />}>
    {dataset !== "sce" ? <Paragraph>The planning presentation is available in the SCE source material collection.</Paragraph>
      : state.error ? <Paragraph role="alert">{state.error}</Paragraph>
        : !state.slides ? <Paragraph role="status">Loading presentation…</Paragraph>
          : <Stack gap="md">
            <SelectField label="Go to slide" value={String(index)} onChange={event => setIndex(Number(event.target.value))}>
              {state.slides.map((item, i) => <option key={item.id} value={i}>{`${i + 1}. ${item.title}`}</option>)}
            </SelectField>
            <Paragraph size="sm" color="muted">In full screen, use the arrow keys or swipe to change slides. Press Escape to exit.</Paragraph>
            <div ref={presentationRef} className="a1-sce-presentation" onKeyDown={onFullScreenKeyDown} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
              <div className="a1-sce-presentation__controls">
                <Button data-fullscreen-toggle variant="secondary" icon={fullScreen ? "fullscreen_exit" : "fullscreen"} onClick={toggleFullScreen}>{fullScreen ? "Exit full screen" : "Present full screen"}</Button>
              </div>
              {fullScreenError && <Paragraph role="alert">{fullScreenError}</Paragraph>}
              {fullScreen && <span className="a1-sr-only" role="status" aria-live="polite">{`Slide ${index + 1} of ${state.slides.length}: ${slide.title}`}</span>}
              <SlideDeck slides={state.slides.map(slideDefinition)} index={index} onIndexChange={setIndex} transition="fade" build="all" label="Proposed SCE planning presentation" />
            </div>
            <div className="a1-sce-slide-text" aria-hidden="true"><Heading as="h2" size="sm">{slide.title}</Heading><Paragraph>{slide.subtitle}</Paragraph>{slide.flow && <Paragraph>{slide.flow.join(" → ")}</Paragraph>}{slide.sections.map(section => <section key={section.label}><Heading as="h3" size="xs">{section.label}</Heading><ul>{section.items.map(item => <li key={item}>{item}</li>)}</ul></section>)}{slide.decisions && <section><Heading as="h3" size="xs">Decisions</Heading><ul>{slide.decisions.map(item => <li key={item}>{item}</li>)}</ul></section>}<Paragraph size="sm">{slide.footer}</Paragraph></div>
            <Accordion label="Speaker notes"><Paragraph>{slide.notes}</Paragraph></Accordion>
            <Accordion label="Source brief"><Paragraph className="a1-sce-presentation__source">{slide.source}</Paragraph></Accordion>
          </Stack>}
  </Page>;
}
