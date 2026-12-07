# Decision hierarchy article

`/blog/design-systems-should-eliminate-decisions` presents “Which decisions should a design system make?” in the blog catalog and search. The former `-short` URL resolves to the same article. The canonical route has crawler-readable share metadata.

The article uses an A1 Card containing two sliders and a directly labeled horizontal chart. Each slider selects one of four anchors from the hypothetical decision matrix in `apps/a1-web/src/pages/decision-ownership/model.js`. All four bars use a fixed 0–100% scale and one muted theme color.

Run `node --test apps/a1-web/tests/decision-ownership.test.mjs` for the model. Run `npm run build:a1-web:test` then `npx playwright test --config playwright.a1-web.config.js tests/a1-web/decision-ownership.spec.js` for article discovery, metadata, controls, reflow and accessibility.
