# Labs page layouts

Listed under Templates in the header, sidebar and `/templates` gallery,
`/templates/page-layouts` offers Single column (first and default), Two columns,
Three columns, Left sidebar and Right sidebar. The default device is Laptop;
phone, landscape phone, tablet and desktop previews cover all five breakpoints.
The template-specific SM preview uses the 640px sm.max token rather than the
shared 740px device preset.
Configuration uses the standard side panel/mobile sheet. Page layout uses a
two-column A1 ChoiceGroup of icon-and-label tiles with hidden radio indicators;
accessible names, keyboard behavior and single selection remain native.

## Configuration and content

The selected layout title and description appear above the controls in the right
panel and move with them into the mobile configuration sheet.

- Column proportions: shown for 2+ columns, including sidebars. Two-column choices
  are `1/2 | 1/2`, `2/3 | 1/3`, `1/3 | 2/3`, `3/4 | 1/4`, `1/4 | 3/4`.
  Three-column choices are equal thirds, all three placements of a half with two
  quarters, and all three placements of two-thirds with two sixths. Fractions
  are reduced with the greatest common divisor and always sum to one.
  Each layout retains its own selection in the host. Defaults are equal columns,
  except Left sidebar (`1/3 | 2/3`) and Right sidebar (`2/3 | 1/3`).

- Gap: unset (no gap), `xs`, `sm`, `md`, `lg` (default), `xl`. This controls only
  the main Section’s gap. Column Grid and article/card-group spacing stay at `lg`;
  nested content retains its own spacing.
- Content width: `xs`, `sm`, `md`, `lg` (default), `xl`, `2xl`, or `full`.
  `full` omits Section's contentWidth prop. The footer matches the main width.
- Each visible column independently selects `article` or `cards`. Defaults are
  article for column 1 and cards for columns 2 and 3. Choices are retained by
  column position when switching layouts, devices or mobile configuration panels.
  The sidebar column is identified in its control hint.

Gap and content width reuse `apps/a1-web/src/configurator/SectionSizeControl.jsx`,
the same compact, subtle detent Sliders used by the Section configurator.
The `--` first stop omits the Section prop; Labs maps it to `full` for width
and an empty gap for the main Section only.
The allowed sizes follow `Section.d.ts`; no separate Labs scale is maintained.

ExampleArticle is an authored fictional weekend journal with h2/h3 headings,
body paragraphs, an A1 Blockquote and two captioned A1 Figures. ExampleCards
contains three real A1 Cards with descriptive headings, body copy and photos or
an icon. These editorial samples are local fixtures, not extensible record
collections. Photos reuse `examples/portfolio/img/YosemiteTunnel.jpg` and
`Redwood-Twins.jpg`; meaningful alt text describes each image. No remote requests
or generated image assets are needed.

Article headings have no eyebrow labels.

## Reuse and source ownership

`src/page-layouts/PageTemplate.jsx` is the shared, portable implementation.
It exports `PageTemplate`, `PAGE_LAYOUTS`, `pageLayoutDefaults`, `ExampleArticle`
and `ExampleCards`, plus `columnProportions` and `templateGrid`. PageTemplate
accepts `layout`, `gap`, `contentWidth`, `proportions` and
`columnContent` (an array of article/cards choices). `proportions` is the chosen
integer-weight ID (for example `3-1` or `1-2-1`); null, an invalid ID or an ID for
the wrong column count uses the current layout's default. No Labs shell, router,
configuration, storage or preview infrastructure is imported by the template.
The five duplicated template files were consolidated when content became configurable.

`PageLayoutsExperiment.jsx` renders the full example but shares only layout JSX.
Show code in the right panel/mobile configuration sheet opens the snippet in an
A1 Dialog. Code is hidden by default; the dialog supports copying, closing and Escape.
`template-snippet.js` reuses `templateGrid` to resolve the selected responsive
columns/spans, and emits the selected Section gap and contentWidth directly.
Full width and an unset gap omit those props. Single column needs no Grid.
Inline comments mark the header, introduction, columns/sidebar and footer.
Content selections affect only the preview: no prose, image imports, helper
functions, state, CSS or asset downloads appear in the code section. Snippets
are JSX to insert into a page with the normal A1 setup and component imports.
New layouts belong in `PAGE_LAYOUTS`, after Single column.

TopHeader supplies the site name and a working anchor for each visible column.
Its role is presentation because PageLayout already supplies the banner landmark.
A1 React has no separate Footer export: Section, Stack, Paragraph and Link compose
the PageLayout footer, with copyright and Back to top. PageLayout owns banner,
main and footer landmarks; the sidebar is a named aside. Each column has a unique
focusable h2 target, followed by h3 article/card headings, beneath one page h1.

In the about:blank device preview only, `followPreviewAnchor` intercepts fragment
links to scroll and focus inside the iframe. Otherwise relative fragments inherit
the Labs address and load the app inside the frame. Copied templates retain native
anchor navigation. TopHeader reads its owner document for responsive navigation,
mobile dismissal, scroll locking and Escape focus restoration.

Grid/GridItem use the smallest common integer track count and matching spans
for the chosen fractions: quarters use four tracks, thirds three and sixths six.
These are grid-span fractions, including the internal gutters covered by a span;
they are not percentages of content width after subtracting only visible gaps.
No arbitrary CSS percentages or custom layout styles are needed. Two-column and
sidebar proportions apply from md and stack below it. Three-column proportions
apply from lg; md has two equal columns and xs/sm stack all three. Every active
breakpoint explicitly resets spans to avoid accidental implicit grid tracks. Source order remains reading order. PageLayout lets
long articles scroll naturally and keeps short-page footers at the viewport bottom.

## Validation

`node --test apps/a1-labs/tests/page-layouts.browser.mjs` covers all five layouts,
header/footer landmarks, keyboard anchor focus, phone menu selection and Escape,
independent article/card selection, image loading, gap/width effects, hidden-column
state retention, copy output, photo downloads, device overflow and moving controls
between the desktop panel and mobile sheet. Fraction coverage verifies that all
12 presets sum to one, fill one row with correct rendered spans, stack cleanly,
retain per-layout defaults/selections and survive mobile-panel changes. Clipboard
output includes the selected proportions. The Labs unit suite and build pass.

The copied module and local image files were rendered outside Labs: configured
article/cards/article columns, correct responsive column counts and no horizontal
overflow at 390, 560, 820, 1280 and 1600 pixels. Focused axe scans pass at phone and
desktop sizes. Default, Heritage and Accessible themes render in light and dark
modes. The combined Labs/iframe scan previously reported duplicate header/main
landmarks across documents; standalone templates have no violations. Manual
screen-reader review remains outstanding.

Refresh the gallery with `npm run capture:previews --workspace=a1-labs -- http://127.0.0.1:5187 --page-layouts-only`.
The capture waits for the real photos to decode before exporting the article.

CSS review: no custom CSS or new tokens. All presentation uses existing A1 props.

## Related category pages

The original playground is retained alongside eight new category pages. See
[Categorized page templates](labs-template-categories.md) for their 56 layouts
and restricted layout/preview controls.
