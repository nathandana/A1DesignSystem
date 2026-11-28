"use client";

import { useEffect, useRef, useState } from "react";
import { Card } from "../card/Card.jsx";
import "./page-nav.css";

// Find the nearest scrollable ancestor of a node, or null when the page scrolls
// on the document/window itself. Needed because the host may scroll a nested
// container (e.g. a viewport-height PageLayout) rather than the window — in which
// case window scroll never fires and the progress/active state would freeze.
function getScrollParent(node) {
  const doc = node?.ownerDocument;
  const view = doc?.defaultView;
  let el = node?.parentElement;
  while (el && el !== doc.body && el !== doc.documentElement) {
    const overflowY = view.getComputedStyle(el).overflowY;
    if ((overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight) {
      return el;
    }
    el = el.parentElement;
  }
  return null;
}

function fixedNavOffset(nav, viewportTop) {
  const card = nav.closest(".a1-page-nav");
  return nav.ownerDocument.defaultView.getComputedStyle(card).position === "fixed"
    ? Math.max(0, card.getBoundingClientRect().bottom - viewportTop)
    : 0;
}

export function PageNav({
  sections = [],
  label = "On this page",
  className = "",
  ...props
}) {
  const [activeId, setActiveId] = useState(sections[0]?.id ?? null);
  const [progress, setProgress] = useState(0);
  const navRef = useRef(null);

  // Track the section nearest the top of the actual scroll viewport. Percentage
  // IntersectionObserver margins are based on width, so a narrow reading band
  // can collapse completely in wide/short viewports.
  useEffect(() => {
    const doc = navRef.current.ownerDocument;
    const view = doc.defaultView;
    const scroller = getScrollParent(sections.length ? doc.getElementById(sections[0].id) : null);
    const target = scroller ?? view;
    function update() {
      const el = scroller ?? doc.scrollingElement ?? doc.documentElement;
      const total = el.scrollHeight - el.clientHeight;
      setProgress(total > 0 ? (el.scrollTop / total) * 100 : 0);
      const targets = sections.flatMap(section => {
        const node = doc.getElementById(section.id);
        return node ? [{ id: section.id, node }] : [];
      });
      const viewportTop = scroller ? scroller.getBoundingClientRect().top + scroller.clientTop : 0;
      const viewportHeight = scroller ? scroller.clientHeight : view.innerHeight;
      const readingLine = viewportTop + Math.max(viewportHeight * 0.08, fixedNavOffset(navRef.current, viewportTop));
      let current = targets[0]?.id ?? null;
      for (const section of targets) {
        if (section.node.getBoundingClientRect().top <= readingLine) current = section.id;
      }
      // The last section may be too short to reach the reading line.
      if (el.scrollTop > 0 && total - el.scrollTop <= 1) current = targets.at(-1)?.id ?? current;
      setActiveId(current);
    }
    target.addEventListener("scroll", update, { passive: true });
    view.addEventListener("resize", update);
    update();
    return () => {
      target.removeEventListener("scroll", update);
      view.removeEventListener("resize", update);
    };
  }, [sections]);

  function handleClick(id) {
    // Immediately highlight the clicked item before scrolling starts.
    setActiveId(id);
    const view = navRef.current.ownerDocument.defaultView;
    const el = navRef.current.ownerDocument.getElementById(id);
    if (!el) return;
    const scroller = getScrollParent(el);
    const viewportTop = scroller ? scroller.getBoundingClientRect().top + scroller.clientTop : 0;
    const offset = fixedNavOffset(navRef.current, viewportTop);
    const top = (scroller ? scroller.scrollTop : view.scrollY) + el.getBoundingClientRect().top - viewportTop - offset;
    (scroller ?? view).scrollTo({ top, behavior: "smooth" });
  }

  return (
    <>
      <Card className={["a1-page-nav", className].filter(Boolean).join(" ")} {...props}>
        {/* Progress bar — spans full card width above padding */}
        <div className="a1-page-nav__progress" aria-hidden="true">
          <div
            className="a1-page-nav__progress-fill"
            style={{ width: `${progress.toFixed(1)}%` }}
          />
        </div>

        <nav ref={navRef} className="a1-page-nav__inner" aria-label={label}>
          <p className="a1-page-nav__heading">{label}</p>
          <ul className="a1-page-nav__list" role="list">
            {sections.map(({ id, label: itemLabel, level = 1 }) => (
              <li key={id} className="a1-page-nav__item">
                <button
                  type="button"
                  className={[
                    "a1-page-nav__link",
                    level === 2 && "a1-page-nav__link--l2",
                    activeId === id && "a1-page-nav__link--active",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  aria-current={activeId === id ? "location" : undefined}
                  onClick={() => handleClick(id)}
                >
                  {itemLabel}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </Card>

      {/* Reserves space for the fixed pill nav on mobile so content isn't hidden beneath it */}
      <div className="a1-page-nav__spacer" aria-hidden="true" />
    </>
  );
}
