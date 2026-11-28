# Labs template categories

The Templates gallery (`/templates`) contains individual pages grouped by purpose. The 93 layouts in `catalog.js`, the 33 numbered examples and Page layouts are all separate entries. Category pages live at `/templates/category/<category>`; each catalog layout lives at `/templates/<category>/<layout>`. Legacy `/experiments/templates-*`, numbered-template and Page layouts links redirect to the new routes.

| Category | Route | Catalog layouts |
| --- | --- | --- |
| Dashboards | `/templates/category/dashboards` | 21 |
| Events | `/templates/category/events` | 10 |
| Content & editorial | `/templates/category/editorial` | 6 |
| Landing & discovery | `/templates/category/landing` | 7 |
| Search & results | `/templates/category/search` | 8 |
| Forms & transactions | `/templates/category/forms` | 10 |
| Authentication & onboarding | `/templates/category/authentication` | 7 |
| Application & data | `/templates/category/application` | 9 |
| Panels & workspaces | `/templates/category/workspaces` | 7 |
| Utility & system | `/templates/category/utility` | 8 |

Business & services and Portfolios & personal also categorize numbered examples. `template-groups.js` assigns every entry to one group. The Templates gallery, header menu and template-only workspace tree use the same groups; experiment navigation excludes templates. Sitewide search includes both.

## Controls and examples

Each catalog layout page has its own preview, title, description and copyable layout-only snippet. The configuration panel offers Preview size and Show code; it has no layout selector. Preview size exposes XS, SM, MD, LG and XL; `template-preview.js` resolves sizes and SM uses A1 sm.max (640px). State remains mounted when changing preview size. Numbered templates retain their existing device/canvas and page-JSON controls. Both use the mobile configuration sheet.

Short form in a card is a separate `short-form-card` option after Short form.
Keep the introduction outside the Card and the entire DemoForm, including its
submit action and feedback, inside. The outer Section uses `surface="raised"` for a stronger neutral background,
distinct from the page and card surfaces. It darkens in light mode and follows
the raised neutral hierarchy in dark mode.

Long form uses `contentWidth="xs"` (two steps narrower than md). VisitFields uses
A1 DateField for natural date-input width. Multi-column form includes phone,
street/unit, city/region and postal code/country fields; DemoForm’s optional
`reset` action uses a left-aligned ButtonContainer and a secondary native reset
button. Reset restores initial values and clears submission feedback.

ContextualForm reads the preview owner window’s sm.max media query. At md+,
guidance is in a Card beside the form; at xs/sm it is a collapsed Accordion above
the form. Keep the form mounted across breakpoint changes so entered values
survive. Use A1 Grid, Card and Accordion; no custom layout CSS is needed.

The 93 layouts have appropriate fictional Northstar content: outdoor editorial
and discovery pages, searchable local places, group-visit requests, account
forms, booking operations, document workspaces and system messages. Interactions
are local examples, without network submissions or real account operations.
Template introductions and result cards omit eyebrow labels. `Intro` accepts
only title and description children; preserve functional progress and article metadata.
The multi-step form uses A1 StepTracker (`steps={labels.length}`,
`currentStep={step + 1}`), alongside the current step name. Its five steps are
Your details, Visit details, Your group, Access and support, and Review.
Following Downtracker’s onboarding composition, StickyActions (`contentWidth="xs"`)
contains the centered tracker above `ButtonContainer size="lg" fillButtons`.
An `IconButton` supplies the square Back action from step two onward; the primary
submit button fills the remaining width and names the next step. Review uses
Submit request. Keep native form submission/validation and `type="button"` on
Back. StickyActions reserves its own space; do not add manual bottom padding.
The layout omits the page footer. Controlled values survive forward/back
navigation, and the review includes group and access details.
Search, sort, filters, detail views, form steps, review editing, tabs, calendar
selection, panel toggles and Kanban moves work locally. Workspace Save acknowledges
the current in-memory draft; it does not persist across layout changes or reloads.
The map is explicitly an illustrative neighborhood map, not a geographic service.

Login, login in a card and split-screen login use comfortable email and password fields, a large Sign in button and a tertiary Forgot password action.

Split-screen login uses directly stretched Grid children without an outer width constraint or gap. Both panels fill the page body, and the right surface reaches its edges; they stack on narrow screens.

Login in a card places the login and recovery content inside a centered Card in a raised Section.

Welcome and onboarding uses the multi-step form’s StickyActions, centered three-step tracker, large filling primary action and Back icon button. Interests persist when navigating back. The flow omits the footer.

Landing and discovery uses the reusable neutral ActionBillboard inside an inverse section on the homepage, with links to its discovery and community sections. The homepage follows with an expanded local knowledge section, image and statistic cards, ways to participate and an inverse closing action. Service update uses A1 Web’s centered inverse hero arrangement: constrained content, a two-size display title, accent gradient and hero height, without hero media. Event landing centers its introduction and calendar banner in an extra-small raised section with a top highlight gradient and small gap. SectionSeparators connect it to the panel-surface event details and the page surface below. Service update, Event and Visitor information layouts demonstrate system, calendar and inline Banner variants with in-page actions. Hero landing uses the billboard’s display typography and a large action beside media; both stack on narrow screens. Layout-only snippets describe the corresponding A1 compositions.

Gridded cards follows A1 Web Foundations: a flush PageTitle, section introduction and navigation cards with icons in a 1/2/4-column grid. Selecting a card updates the local detail area.

Feature overview follows the A1 Web Figma plugin foundation page: PageTitle with action, icon feature cards, a panel-surface two-column process, guidance with an info Banner, and a raised closing section with cards and an action.

## Dashboard templates

`/templates/category/dashboards` groups 21 illustrative dashboard examples. Line usage is a headerless PageLayout with a flush PageTitle, account sidebar, cycle metrics, selectable region/usage/chart style, billing and native accordions. Its chart and summary share local example data. The revenue series and traffic mix are copied from A1 Web’s chart component examples; other values are fictional. Each dashboard starts with a flush A1 PageTitle followed by its padded content section. A1 area, line, bar, pie, radial and funnel charts, metrics, cards and DataTable provide responsive presentations. Layouts use distinct full-width, asymmetric, queue-first, three-column, map-first and monitoring compositions, with raised or panel surfaces grouping related content. Some examples add local task, location, home-device or approval interactions. Map panels are illustrative diagrams with selectable location details, not geographic services. Reporting-period choices do not filter the fixed example data. These are exploratory starting points and do not implement every specialized interaction in the dashboard brief. No dashboard connects to a live service; the previews omit disclaimer copy at the user’s request.

## Event templates

`/templates/category/events` groups ten event layouts with individual pages and preview controls. Events use varied inverse and accent split heroes, centered editorial heroes and photographic backgrounds with dark overlays. They share A1 sections, grids, cards, banners, agenda tabs, FAQ accordions and local registration; the multi-city example uses location tabs. Registration forms use extra-small content width. Photos are remote Unsplash images and require network access. The form is illustrative and does not send data.

## Application examples

Calendar and schedule uses equal-width columns at md and above. Calendar day indicators derive from the same booking records as the selected agenda, and announce the visit count. Empty days remain selectable; the Today button navigates to the current month and past dates are dimmed and cannot be selected.


Dashboard composes A1 Stat inside each metric Card and `EventStream dividers` inside
one Card for recent activity, with the heading inside and Dividers only between
entries. ActivityChart follows the
CryptoMarketCards composition in a1-web’s `detail/chart.jsx`, adapted to fictional
visits: compact LineChart, change badge, Divider and location rows containing
badges/StatusBar meters. Use the A1 chart components, not the old custom SVG.
The divided form of EventStream renders a div of unnumbered article entries; plain event streams
retain their chronological ol unless `ordered={false}` is passed. Other EventStream usages retain their plain
chronological presentation. RecordsTable defaults to six summary bookings for
Dashboard without search or pagination. The Data table layout passes `browse`,
using 100 rows from `createDataset('visits', 'medium')`, searchable id/name/owner
columns, filterable status/location columns and sortable visitor counts. DataTable
owns search, filters, result counts and sort state. It displays all matching rows
without pagination. Preserve the six-record prefix for other booking examples.
ApiGatewayCard reproduces a1-web’s `LiveApiIncidentCard` from `detail/chart.jsx`,
including API Gateway / Incident Recovery copy, status badge/card tone, a 1:4
latency-value/BarChart grid, hidden chart axes and Recovery target row. It uses
the source latency pattern, 18-point sliding window, 1.2-second interval and
80/105ms warn/error thresholds. This is local simulated data, matching the source
example, with interval cleanup on unmount. The replaced queue and its added
controls are removed. Layout-only snippets mark the card regions without the
example data or behavior.

Master-detail uses Shell's viewport-height PageLayout with a left SideNav panel
containing A1 TreeMenu. The first record is selected initially; selectedId and
onSelect connect the tree to the summary and two supporting Cards. Keep the
record names/order and native TreeMenu keyboard behavior. Through md, Back to
bookings opens SideNav's overlay; selection closes it without clearing the
selected record. The template handles Escape inside the preview document,
focuses the selected tree item on open and restores focus to the trigger on
close. Keep the closed mobile panel inert and hidden from assistive technology. The workspace
omits the footer. `Record framed` adds the supporting detail Cards only in this
layout. The layout-only snippet records PageLayout's sidebar and content slots.
No custom CSS is needed.

Account and settings uses the same local `TreeWorkspace` composition as
master-detail: TreeMenu in SideNav, viewport-height Shell and no footer. Its
items are Profile, Notifications and Privacy, with Profile selected initially;
the form uses `contentWidth="sm"`. Back to settings opens the mobile panel.
The shared wrapper owns the preview-window breakpoint listener, inert/hidden
closed panel, selected-item focus, Escape and trigger focus restoration. Keep
form children mounted across navigation opening and viewport changes. Existing
form content and local submission behavior remain unchanged. No custom CSS.

Activity and timeline shares one `contentWidth="sm"` value between the main
Section and Shell's footerContentWidth, with md padding on both so mobile
gutters also match. EventStream uses `ordered={false}` to
render article entries without native ordered-list indentation. Dates, headings,
descriptions and the introduction fill the same column. Other event streams keep
their existing presentation; the shared header remains application chrome.
The layout snippet uses matching sm content/footer widths. No custom CSS.

ComparisonTemplate follows the supplied pricing-matrix reference with four
plan headers, yearly billing, a current-plan badge/column and eleven feature rows.
Use native table semantics (`scope="col"` / `scope="row"`) with A1 Heading,
Paragraph, Button, Switch, Icon and MessageBadge. Plan selection and billing
are local demonstration state. Included/not-included values have screen-reader
text even when visually shown as a check or blank. At xs/sm, render stacked A1
Cards with description, price, current-plan badge, a collapsed Accordion of all
11 feature/value pairs in DefinitionList, and a full-width plan action. Read
sm.max from the preview owner window, with listener cleanup; billing and plan
selection live above both presentations so resizing preserves them. Only the
active presentation is mounted. At md+, retain the focusable matrix region.
Mobile uses existing A1 components without custom CSS.

The user explicitly authorized custom CSS for this reference. Its isolated
`.a1-template-comparison` rules own table borders, equal minimum column widths,
header row alignment, badge placement, current-column surface and mobile sticky
labels. Inline-size/layout containment keeps the wide native table from expanding
the surrounding preview. All visual dimensions/colors use existing A1 tokens.
A1 DataTable does not provide these rich interactive pricing headers; this CSS
belongs to the template composition. Keep it out of the layout-only snippet,
which shares only the semantic header/feature-row skeleton.

## Editorial example content

All six editorial layouts have substantial sample content. The shared article
contains six chapters with multiple paragraphs, subheadings and a quotation;
its PageNav sections derive from the same chapter list. Article with table of
contents places the article first (9 columns) and PageNav to its right (3 columns)
at lg. PageNav supplies sticky positioning, reading progress, active-section
tracking and fixed pill navigation on small screens. Its target lookup and scroll listeners use the rendered document, including
the Labs iframe. Active sections follow their positions at 8% of the scroll
viewport height; avoid percentage observer margins, which resolve against
width and can collapse the tracking region on wide screens. At the bottom,
activate the final section even if it cannot reach the reading line. When
PageNav is fixed on mobile, measure its bottom edge and offset linked targets
below it; include this offset in the active-section reading line. Scroll only
the target’s own scroll container or document, preserving ancestor viewports. Related adds route details,
access/facilities, guided visits and follow-up resources, each in its own Card.
Article with side column uses `Grid gap="xxl"`, two sizes above its former lg
gap; spacing inside the cards stays unchanged. Rich media uses `contentWidth="sm"` for its article text (one step wider than
its original xs region) and has four
figures including its lead image, plus two quotations. Documentation has seven
linked sections with illustrative installation, authentication, requests/responses,
filtering, pagination, errors and launch guidance. FAQ has 18 questions across
five topic groups. Each topic wraps its accordions in `Stack gap={0}`; keep
spacing between the topic heading and list, and between topic groups. Keep this authored content in the preview, outside layout-only
snippets; preserve navigation targets when expanding it.

## Implementation and export

- `apps/a1-labs/src/template-categories/catalog.js` preserves the complete supplied
  category/layout list, descriptions, technical layout and responsive guidance.
  It drives individual routes, navigation metadata and gallery entries.
- `TemplateCategoryPage.jsx` owns Labs chrome, viewport controls and copied code.
- Eight `*Templates.jsx` modules render the populated previews with a `layout`
  prop and `defaultLayout` export.
- `templateKit.jsx` provides shared preview composition, sample data and helpers.
- `layout-snippets.js` owns layout-only JSX for each catalog entry. Keep section
  widths, column relationships and shell regions aligned with the preview.
  Inline JSX comments mark content areas. Do not share sample content, state,
  event handlers, CSS, image imports or the whole category implementation.
- Snippets are JSX to insert into an A1 page, not standalone example apps. They
  intentionally omit content-dependent interactions and preview-specific CSS.
  Show code in the right panel/mobile configuration sheet opens an A1 Dialog
  with one copyable block and no stylesheet or photo downloads. Keep code hidden
  by default; the dialog has a close action and Escape support.

Use the standard A1 React setup (tokens, themes, fonts and component styles).
A1 TopHeader and PageLayout provide the page shell; the footer is composed from
Section, Stack, Paragraph and Link. Minimal account/system shells omit nav links. `Shell.showFooter` controls both
the footer and its header link; the multi-step form sets it to false.
Viewport-height workspaces omit the footer. Article/section links remain inside
the Labs iframe; viewport-height layout anchors scroll their center panel directly
with relative target coordinates, then focus with preventScroll. Do not use
scrollIntoView for these targets because it also shifts ancestor viewports; snippets mark navigation areas without copying example links.

Most layout comes from A1 Section, Grid and Stack. The scoped `templates.css`
adds fixed token-sized support columns, workspace overflow, sticky contents,
responsive view switching, alternating feature order and print behavior. All
selectors are under `.a1-template-catalog`; spacing and panel width use existing
A1 tokens. SVG coordinates are intrinsic illustration geometry, with theme-token
colors. No shared component CSS or token changes are required.

## Responsive behavior

Content grids stack on narrow viewports. Documentation uses the Labs-style
viewport-height PageLayout, left SideNav and separate token-width right rail.
SideNav becomes an overlay through md; the settings rail becomes a BottomSheet
at sm. Its breakpoint queries read the iframe’s own window and A1 tokens.
The right panel is Document settings, not a contents list: ToolbarGroup sets
heading/paragraph alignment, ChoiceGroup tiles set reading width (sm/md/full), and Switches
toggle code examples and the response example. These are tools inside the
example, separate from Labs configuration. Keep selections when resizing; the
same tools appear in the mobile sheet. Left SideNav retains section anchors. Its overlay toggle shares an A1 Stack
row with the h1; keep the introduction paragraph below this row.
This replaces the original 3:7:2 documentation-grid brief at the user’s request. Search filters use a modal on
smaller screens; map/list and master/detail switch views. DataTable uses its
built-in mobile presentation; comparisons use stacked plan cards at xs/sm.
Workspace support panels collapse or stack; Kanban keeps horizontal scrolling.
The print layout hides its shell/actions and avoids breaking content sections.

## Validation and previews

Keep checks lightweight per the user’s Labs preference. The template browser
smoke opens each layout page, verifies preview and code controls, and checks search/detail and multi-step form behavior.
It is not a theme or breakpoint matrix. Run against the Labs dev server:

```
node --test apps/a1-labs/tests/template-categories.browser.mjs
npm run build --workspace=a1-labs
```

Refresh all individual catalog-layout gallery images with:

```
node apps/a1-labs/scripts/capture-previews.mjs http://127.0.0.1:5187 --template-categories-only
```

Validation completed for this addition: Labs build and unit tests; a single
render/selection smoke across the 56 layouts; search/detail and multi-step form
interactions; all eight combined export modules compiled as JSX; standalone
copied Search/Workspace examples at desktop and phone widths, including filter
modal Escape dismissal, no phone overflow and viewport workspace height. The
standalone search passed a focused axe scan. No exhaustive screen/theme matrix.

Documentation panel refinement: build and focused desktop/phone panel navigation
check, including anchor focus, Escape dismissal and the contents sheet.

Mobile comparison refinement (0.90.1): Labs build and 169 unit tests pass.
The focused browser check verifies xs/sm cards, keyboard feature expansion,
no horizontal overflow, mobile billing/selection and state retention at md–xl.
Focused axe scans pass in dark xs and light sm after theme transitions settle.
No screen-reader audit or exhaustive theme matrix was run. No new CSS.

The checkout flow (`/templates/forms/checkout-flow`) opens with the account completed and the number-transfer step expanded, beside an equal-width order summary with an applied promotion; the columns stack on narrow screens. The promotion code NORTHSTAR20 updates the example total; checkout state is local to the preview.
