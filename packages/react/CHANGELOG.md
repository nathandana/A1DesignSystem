# @gtivr4/a1-design-system-react Changelog

## Unreleased

## 0.35.0 — 2026-11-27

- **TopHeader nested navigation** — keeps the selected parent’s text, icon and chevron on the action foreground across default, hover, focus and open states.

- **Billboard patterns (A1-2745)** — adds SplitBanner and BackgroundBanner with formal content and action contracts, and supports Section background images with surfaces.
- **Canvas and embedded navigation** — adds keyboard panning and owner-document-aware SideNav and TopHeader behavior.

- **Calendar navigation** — switches to labeled icon buttons at constrained container widths before navigation text wraps. Calendar fills its container when centered in a grid so month controls retain separate hit targets.

- **Calendar day indicators** — adds an optional accessible marker for dates with associated content.

- **PageNav fixed-bar offset** — measures the fixed mobile navigation bar when scrolling to sections so headings remain visible below it. Scrolls only the target’s scroll viewport and uses the same offset for active-section tracking. No API or CSS changes.

- **PageNav active section while scrolling** — replaces percentage IntersectionObserver margins with section-position tracking in the actual scroll viewport. This fixes stale active items in wide/short viewports, updates on resize, and activates the final section at the bottom. No API or CSS changes.

- **PageNav in embedded documents** — resolves section targets, scroll containers and intersection observation against the component’s own document/window, so navigation and reading progress work inside iframe previews. No API or CSS changes.

- **TopHeader in embedded viewports** — resolves responsive navigation and mobile-menu dismissal against its own document, so a phone preview inside a desktop page keeps its menu open. Scroll locking and Escape focus restoration also stay inside the rendered document. No API or CSS changes.

## 0.34.2 — 2026-11-01

- **PageTitle placement rule** — registered flush placement in the shared rule catalog so consumers discover it through component rules instead of the general starter prompt.

- **Capitalization is guidance** — removed the mandatory casing rules, Storybook rule examples and matching JavaScript/CSS lint gates. Updated authoring guidance to preserve intentional casing; component behavior is unchanged.

## 0.34.1 — 2026-11-01

- **Design guidance** (A1-2738) — added maintained design rationale and generation of root design.md from resolved A1 tokens, following Google’s DESIGN.md format. Documents the React-first workflow, flush PageTitle placement, themes and accessibility without changing component APIs.

- **Setup guidance** — expanded the shipped setup guide with npm version checks and a minimal React page. MCP now exposes this same guide for agents installing the library.

- **Page title placement** — documented the flush placement rule: no outer margins, padded parent or gap before the title band; keep internal padding and put body spacing in a separate section below.

## 0.34.0 — 2026-10-30

- **Card action zone** — the opt-in `actions` prop renders a small group of actions, primarily Icon Buttons, in a compact bordered container at the Card’s top-right. `actionsLabel` names the group for assistive technology. Cards have no action zone by default, and navigation cards ignore it because nested interactive controls are invalid.

- **Sticky Note: edit in place** (A1-2718) — `editing` turns a note's title and content into in-place text fields (the content as Markdown source), with `onTitleChange`, `onContentChange` and `onEditingChange(false)` when focus leaves the note or Escape is pressed.

- **Canvas: plain frames and placing new content** (A1-2718) — `CanvasFrame variant="plain"` drops the frame chrome for content with its own surface, such as a StickyNote, keeping a focus-only title as the keyboard handle. Frames no longer start a drag from inside text fields or editable text. `canvasMenuItems` can be a function of the right-clicked point, `controlsActions` receive the view centre, and `focusZoom` zooms while bringing `focusNodeId` into view.

- **Textarea: no pill corners** — a multi-line `TextareaField` now caps its corner radius at the new `component.field.textarea.maxBorderRadius` token (`base.radius.xl`). Themes with pill-shaped fields, such as Kong, previously turned textareas into stadium shapes that clipped the text and the resize grip; smaller theme radii are unchanged.

- **Sticky Note** (A1-2718) — new `StickyNote` component: a post-it style note with an optional `title`, an `author` shown as a badge, and content. `color` picks one of seven paper colours (yellow, orange, green, blue, pink, purple, grey) from the theme's colour ramps, so notes follow theme ramp overrides; text meets WCAG AA on every colour and the paper stays light in dark and inverse contexts. `width` and `height` take T-shirt sizes (xs–xl) or `auto`; `resizable` adds a textarea-style vertical resize handle, and a fixed or resizable height scrolls its content in a focusable note. `placement="floating"` layers the note over content at an `anchor` corner of its nearest positioned ancestor, on the content z-layer (below sticky chrome, popovers and dialogs); `movable` adds a move handle so people can drag a floating note or nudge it with the arrow keys, kept inside its parent (`position` / `defaultPosition` / `onMove` for controlled or uncontrolled offsets). String content supports basic Markdown — bold, italics, strikethrough, inline code, links, bulleted and numbered lists and paragraphs — rendered through A1 Paragraph, List, Link and Code with no raw HTML (unsafe link schemes stay as text); `markdown={false}` shows text literally. Renders an `<aside>` named by its title. Notes sit on the `lg` shadow (`component.stickyNote.shadow`), one step above cards. Adds `component.stickyNote.*` tokens, the `stickyNote.author` / `stickyNote.note` labels (7 locales) and `system/rules/sticky-note.yaml`.

- **Canvas: CanvasFrame and custom backgrounds** (A1-2700) — new `CanvasFrame` child places arbitrary content (such as a rendered page) on the Canvas: positioned by its top-left corner, sized by `width` and optional `height` (measured from content when omitted), and fully part of the canvas — selection, drag, arrow-key nudging on its focusable title, context menu, zoom-to-fit and `NodeConnector` routing. Canvas `background` now also accepts a custom CSS colour, the same escape hatch as Section and Card `surface`. New `component.canvas.frame.*` tokens, Frames and Custom background stories, types and docs. Existing Node behaviour is unchanged. **Expandable controls:** `controlsExpandable` keeps the controls compact — zoom in/out, the zoom level and any `controlsActions` icon buttons always show, and a toggle reveals fit, reset and optional `controlsContent` (e.g. a Toolbar of view options); new `canvas.showControls` / `canvas.hideControls` labels in seven locales. CanvasFrame titles and selection chrome now counter-scale with zoom, so frame titles stay readable at any zoom level. New `onNodeDoubleClick` and `focusNodeId` (bring a node into view and select it), and `controlsActions` items take `pressed` to act as toggles. CanvasFrame `scrollable` (with a `height`) lets the body scroll taller content: the wheel and a single finger scroll it while pinch / Ctrl-wheel still zoom the canvas. Connectors keep the same on-screen thickness, arrowhead size and label size at any zoom (non-scaling strokes; labels counter-scale). New Expandable controls story.

- **Autocomplete: Escape no longer closes an enclosing Dialog** — pressing Escape while the listbox is open now closes only the listbox, as the combobox pattern expects. Previously the key also reached the native `<dialog>`, which closed the whole Dialog.

- **Print stylesheet** (A1-2707) — pages now print cleanly with no extra import. Paper is always light: system-preference dark and inverse sections are screen-only, so a dark or inverse page no longer prints pale text on white. Each component carries its own `@media print` rules: navigation chrome (SideNav, TopHeader nav and actions, BottomDrawer, BottomSheet, StickyActions, PageNav, Snackbar, Tooltip) is hidden; PageLayout's viewport-height mode releases its inner scrolling so long pages paginate instead of printing one screen; hero and full-screen Sections lose their minimum height; code expands and wraps; DataTables show every column; headings stay with their content and cards, figures, banners and table rows don't split; external links print their URL; and buttons, badges, banners, chips, switches, checkboxes and other filled controls keep their colour. StickyActions' spacer gains the `a1-sticky-actions__spacer` class. Apps that set `.a1-theme-dark` themselves should swap to `.a1-theme-light` while printing — see the tokens guideline.

- **Badge: long labels truncate** (A1-2704) — a `MessageBadge` label wider than its container now ends in an ellipsis inside the pill instead of overflowing it. The label renders in a new `.a1-message-badge__label` span; string labels also become the badge's `title`, so the full text shows on hover (pass `title` to override). Screen readers still read the full label. New "Long labels — truncate" story.
- **Nested accordion controls** — an open parent no longer visually opens closed child panels while leaving their controls inert. Tree Menu Add child opens the new item editor, and an explicitly empty tree stays empty on JSON import.

- **Menu surface and spacing** — increased the shared border to 2px and shadow to xl, including TopHeader flyouts. Menu accepts token-based `padding` (8, 12, 16, 20 or 24); Settings uses 12px. Mobile minimum spacing and safe-area padding are preserved.

- **Navigation tree search width** — the search field fills the panel when sorting is hidden, using Stack's existing stretch alignment.

- **Verification dialog translations** — title, message and both action labels can bind to the label service, with editable fallbacks and label lookup/create controls in standalone and nested configurations. Default examples translate into all eight supported languages.

- **Verification dialog pattern** — reusable confirmation with an open supporting-content area and fixed Cancel/Confirm actions. Overflow Menu now nests this pattern per action in React and JSON, with shared configuration, nested validation and code export.

- **Navigation tree pattern** — reusable nested side navigation with optional search and A–Z sorting, unlimited categories and subitems, ranked filtering, active-route expansion and responsive SideNav behavior. The Components and Patterns sidebars now share this pattern, preserving routing, examples, translations and saved ordering. Includes the library configurator, editor, stories and formal JSON/MCP contract.

- **Dialog initial focus** — optional `initialFocusId` focuses a named descendant after opening, including Cancel in verification dialogs. Existing focus restoration is preserved.

- **Overflow menu pattern** — `more_vert` icon-button trigger with configurable actions and optional verification dialogs for any action. The library defaults to Edit, Duplicate, Delete with verification on Delete. Includes keyboard/focus handling, disabled actions, verified navigation, JSON/editor/MCP support and a versioned structured action contract.

- **Versioned formal patterns** — system-owned Page title and Overview Card manifests, portable contract/validation/migration package APIs, shared React style and ordering policies, and empty starters. Disabled Button/IconButton anchors block activation and leave the tab order; stacked ButtonContainer links and icon buttons follow its alignment.

- **Overview Card review** — parent-defined width with no constrained story wrapper; composed IconButtons now follow the same secondary/tertiary rule as action data. Added empty and mixed-action stories and protected the fixed Card presentation from prop overrides.

- **Overview card pattern** (A1-2720) — `OverviewCard` composes Card, Heading, DefinitionList and ButtonContainer into a summary card: `icon`, `title`, `titleAs` (h2–h4), `status` + `statusLabel` (status shows only with its label), `details` (`{ label, value }[]`), a content area (`children`, between the details and the actions) and `actions` (composed Buttons, Links and IconButtons, or data). The surface, icon block, heading size, details layout and action size are locked; actions are never primary (`normalizeOverviewCardActions`). Also available at `@gtivr4/a1-design-system-react/patterns/*`.

- **ButtonContainer — button groups and split buttons** (A1-2720) — a ButtonContainer nested directly in another now joins its parent's row, so a group of related buttons flows and stacks with the other actions instead of taking a row of its own. A SplitButton stretches to full width when the container stacks, like a Button, and an IconButton now keeps its natural square size instead of stretching. New story: Button Container › Nested group and split button.

- **Page title pattern** (A1-2720) — the first first-class pattern. `PageTitle` composes Section, Breadcrumb, Heading, Paragraph and ButtonContainer into the standard top band of a page: `breadcrumb`, `eyebrow`, `title` (always the page's h1, + `titleId`), `description`, a `meta` row of badges always directly below the title (badge data or composed badges), `actions` (composed Button, SplitButton, Link, IconButton, ButtonContainer group, Toolbar or SegmentedControl, or `{ kind, label, variant, icon, href }` data rendered as a Button, Link or IconButton — at most one primary button, always rendered last; `normalizePageTitleActions` exposes the rule) and `contentWidth`. The panel surface, title scale and heading level are locked, so patterns stay minimally configurable. Props only — no CSS or tokens of its own. Patterns live in `src/patterns/` and are also available at `@gtivr4/a1-design-system-react/patterns/*`. A composed `Button` or `SplitButton` with no `variant` counts as the primary action (its default), so it is moved last too; a `ButtonContainer` group stays together, with its primary at its end and the group last.

## 0.33.0 — 2026-10-12

- **Package export documentation** — included `codeLineIndent` in the shipped guidelines export inventory.

- **Labs token families** (A1-2698) — includes tokens for avatars, code highlighting, celebrations, slides, timelines, page construction and loading, fitted type, contextual help, password strength, mode switches, and animated radio, checkbox, accordion, dialog and segmented-control studies. Experiment implementations remain isolated in A1 Labs.

- **Code: wrapped lines keep their indentation** — with `wrapping`, continuation rows of an indented line (spaces or tabs) now align with that line's code instead of the block's left edge. Plain-text children render as per-line spans; the new `codeLineIndent(line)` export gives the same indent for element children (e.g. highlighted spans). New "Wrapping with indentation and line numbers" story.
- **Code: line numbers stay aligned when wrapping** — each wrapped line's number was rounded up to a whole pixel, drifting about 0.6px per line down the block; numbers now use exact heights.
- **Code: line spacing hooks** — `--a1-code-line-height` and `--a1-code-line-gap` (unset by default, so nothing changes) set the line height and the space between logical lines for the code, line-number gutter and wrap measurement together.
- **Code: scrollable blocks are keyboard-reachable** — a read-only block whose lines overflow sideways becomes a focusable region named "Scrollable code" (`code.scrollRegion`, 7 locales) with the focus ring, fixing axe `scrollable-region-focusable`. Short blocks add no tab stop.

- **Current tabs** — selected tabs and counts no longer change appearance on hover or press; reselecting the current tab does not emit a change. Horizontal tab scrolling respects reduced motion.

- **Category flyout activation** — clicking a header category keeps its submenu open when hover opened it first; keyboard and touch opening remain available.

- **Toolbar selected state is clear in dark mode** — selected toggles and group items now use the same treatment as a selected SegmentedControl segment: the page surface with `semantic.shadow.xs`, on the raised bar. In dark mode the selected fill now reaches 1.55:1 against the bar (from about 1.15:1 with the old 16% shade). The overflow menu's inline active item matches, a focused selected tool keeps its focus ring, and hover on a pressed toggle darkens the selected fill. Visual baselines for Toolbar stories will change.

- **DataTable `paginationPosition="both"`** — renders the result count and page controls above and below the rows. Both copies share one page/page-size state; their navigation landmarks are named "Pagination above table" and "Pagination below table". `renderPagination` now also receives `placement` (`"top" | "bottom" | "inline"`) and, for both, that `label`. Includes types, a PaginationBoth story and the A1 Web configurator option.

- **TopHeader `endContent`** — new optional `ReactNode` rendered in the end zone after `actions`, inside the header's surface and bottom border, for compact composed controls such as an inline appearance switcher. Previously such controls had to sit beside the TopHeader, where its bottom border stopped short of them. Includes types, an "End content" Storybook story and the A1 Web configurator toggle. Runtime-only: not in page JSON or Figma.

- **DataTable custom page navigation** — optional `renderPagination(context)` replaces only the page controls while retaining the built-in result count, page-size menu, placement, sorting and filtering. Includes resolved page/range context, Storybook and a compact example in the A1 Web configurator/editor.

- **PageLayout sticky header in document-scroll mode** — without `viewportHeight`, `__main` and `__main-scroll` used `flex: 1 1 0` with `min-height: 0`, so the layout stayed one viewport tall while its content overflowed it, and `stickyHeader` stopped sticking after the first screen. In document-scroll mode they now size to content (`flex-basis: auto`); `viewportHeight` layouts are unchanged. Found on the Labs home page.

- **Inline DataTable pagination** — `paginationPosition="inline"` places page controls beside filters when they fit, wrapping below on narrower layouts. Preserves page/filter state and keeps one pager. Documented in Storybook, types and A1 Web configurator/editor.

- **DataTable zebra rows fixed** — `zebra` never striped desktop rows: each data row is followed by a hidden mobile-card row, so `tbody tr:nth-child(even)` only ever matched those hidden rows. Striping now counts data rows only (`:nth-child(even of .a1-data-table__desktop-row)`). Visual baselines for zebra stories will change.

- **Button heights match the control standard** — secondary and tertiary buttons were 2px taller than other variants at `sm` (30 vs 28) and `md` (42 vs 40) because their 1px border was added on top of the block padding. Bordered variants now subtract their border width (`--a1-button-padding-adjust`), so every variant is 28 / 40 / 56 px in all themes. Visual baselines for secondary/tertiary buttons will change by 2px.

- **DataTable pagination placement** — `paginationPosition="top" | "bottom"` places the result count and page controls above or below the rows, defaulting to bottom. `paginationSize="sm" | "md"` controls page button size (default small). Includes Storybook, types, A1 Web configurator/snippets and editor support; used by the Labs Table pagination experiment.

- **Chat experiment tokens** — added transcript/message dimensions, entrance geometry and simulated reply pacing. Shared component behavior is unchanged.

- **Magnetic reordering tokens** — added snap-distance aliases, attraction, hysteresis and spring stiffness/damping for the isolated Labs grid option.

- **Step tracker motion tokens** — added fade, pop, bounce and ripple geometry for isolated Labs transitions. Shared StepTracker markup and styles are unchanged.

- **Button interaction tokens** — added wrapper motion, shadow and ripple values for six isolated Labs hover/press treatments. Shared Button styling is unchanged.

- **Labs 3D switch and billboard tokens** — added physical switch depth, bevel, lighting and lift tokens; added rapid per-character durations for the billboard wheel.

- **Flip clock tokens** — added compact maximum width and stage ratio for the frameless Labs clock variant.

- **Flip billboard tokens** — removed the unused per-card stagger duration; the Labs billboard flips all cards simultaneously.

- **Focus animation tokens** — added subtle zoom scale, lift distance and corner length for four new isolated Labs focus treatments. Shared control focus styles remain unchanged.

- **Flip billboard tokens** — added the headline grid, letter fitting, camera and stagger/hold timing for a Labs landing-page hero using the shared split-flap mechanism.

- **Flip clock tokens** — added physical monochrome card materials, housing geometry, camera and lighting tokens for the isolated Labs Three.js clock.

- **StatusBar pause control** — added `showPauseControl` (default `true`) so automatic verification flows can omit the delayed animation pause/play button while preserving reduced-motion behavior. Includes the Storybook example, property documentation and A1 Web configurator/editor support.

- **Reordering tokens** (A1-2698) — added isolated Labs lift, squash, tilt and drag-opacity tokens. Existing semantic motion and A1 component styles remain unchanged.

- **Verify button tokens** (A1-2698) — added isolated Labs safety-shutter geometry and 1/2/3-second hold durations; rebuilt token outputs. Shared Button behavior is unchanged.

- **Thinking cursor height** (A1-2698) — changed the cursor-height token to 1em to follow the text size.

- **Thinking terminal output** (A1-2698) — removed the unused reserved-height token as the Labs indicator now renders as a background-free text row.

- **Thinking terminal tokens** (A1-2698) — added typing, reading, cursor timing and output geometry tokens for the isolated Labs AI thinking experiment.

- **Switch morph gentler easing** (A1-2698) — softened the experiment’s easing curve to remove the pronounced midpoint slowdown.

- **Switch morph rotation refinement** (A1-2698) — reduced the experiment’s stroke rotation token to 90 degrees.

- **Switch morph easing** (A1-2698) — added an experiment-specific curve with a slower middle and faster ends. Shared Switch motion is unchanged.

- **Switch morph rotation token** (A1-2698) — added a 180-degree stroke rotation token for the isolated Labs switch animation.

- **Switch morph standard scale** (A1-2698) — added the 1× scale token so the Labs switch can use standard A1 dimensions.

- **Switch morph tokens** (A1-2698) — added scale factors and normalized two-stroke geometry for the Labs switch transition, with a Foundations token story. Existing A1 switch, field and motion tokens supply general styling; shared Switch behavior is unchanged.

- **Focus animation tokens** (A1-2698) — added experiment-scoped focus travel/accent dimensions and a Foundations token story. The Labs focus scope uses existing theme focus and motion tokens without changing shared focus behavior.

- **Page loading tokens** (A1-2698) — added Labs viewport-border cycle durations, width, glow and radius tokens, with a Foundations token story. No shared component API changes.

- **Image generation color modes** (A1-2698) — changed animation colors to semantic aliases and registered them in the shared light/dark mode contract, including system and inverse scopes. Canvas consumers can now resolve the active theme instead of a fixed black/blue/green palette.

- **Glowing blob tokens** (A1-2698) — added experimental image-generation tokens for blob geometry, complexity, luminosity, layers and glow. The Image generation token story includes the new style’s values.

- **SideNav collapse control** (A1-2698) — documented and typed the existing `collapseButtonPlacement="none"` option, with a responsive story. It hides the desktop collapse button while retaining mobile close.

- **Toolbar text contrast** (A1-2698) — enabled tools use the default semantic text role on the raised toolbar surface. Fixes inactive labels falling below AA contrast in Aperture. Hover/selected fills darken the surface in both modes, avoiding low-contrast lightened selected fills in Fresh dark mode.

- **Dispatch tree selection contrast** (A1-2698) — use the existing white token for selected TreeMenu labels in default, hover and pressed states. Fixes the theme’s pale-blue label contrast; added a focused story.

- **Segmented control contrast** (A1-2698) — removed legacy dark/inverse inactive-color overrides so the existing semantic text roles govern default and hovered segments. Fixes dim inactive icons in dark settings menus and matches Pure CSS behavior.

- **Image generation tokens** (A1-2698) — added experimental timing, geometry and palette tokens for the A1 Labs loading animation, with a Foundations token story. No existing component tokens changed.

- **PageLayout landmarks** (A1-2698) — gave sidebar and supplementary panels distinct accessible names so layouts with both panels have distinguishable landmarks.

## 0.32.0 — 2026-09-25

- **Heading mark line spacing** — Highlighted `HeadingMark` text now uses a tokenized vertical paint inset so its background does not overlap glyphs on the preceding line in wrapped display headings.

- **Custom block** (A1-2541) — Added the React-only `CustomBlock` with empty markup/CSS/JavaScript source, sandboxed document isolation, scoped theme-token inheritance, accessible titles, tokenized heights, declarations and stories.

## 0.31.0 — 2026-09-11

### Added

- **React Server Component compatibility** (A1-2554) — marked shipped component modules as client boundaries, documented Next.js `transpilePackages` and supported PostCSS configuration, made TopHeader's responsive initial render hydration-stable, aligned the Button and Link declarations with their polymorphic runtime APIs, and allowed deprecated Cluster gaps to use Stack's semantic `xs`–`xl` scale.

- **Avatar** (A1-2055) — added a token-driven user image and initials component with `xs` through `xl` sizes, automatic failed-image fallback, accessible naming, TypeScript declarations, Storybook coverage, usage rules, and a1-web configurator/editor support.

## 0.30.0 — 2026-08-13

### Added

- **Section and Card background colors** (A1-2537) — `Section.surface` and
  `Card.surface` each gained five new named surfaces (`accent`, `info`,
  `success`, `warn`, `error`), backed by existing semantic surface tokens, and
  now accept any custom CSS color (e.g. a hex value) as an escape hatch,
  matching the pattern `Card.heroColor` already used. Any non-default Card
  surface disables status-stripe rendering. The a1-web editor's Section/Card
  surface pickers gained a "Custom" color option (a small dialog with a hex
  field and native swatch picker) and turned on `ToolbarGroup`'s `overflow` so
  the original color set stays visible while the new ones move into an
  overflow menu on narrow containers.

### Fixed

- **`ToolbarGroup overflow` menu duplicated every visible option** — the
  overflow `ToolbarMenu` was fed the full `options` list instead of just the
  options that didn't fit, so anything already visible in the toolbar row
  appeared a second time in the overflow menu. Affects every existing
  `ToolbarGroup overflow` consumer, not just Section/Card.
- **`Section inverse` silently overrode an explicit `surface`** — including
  the pre-existing `page` / `panel` / `raised` values, not only the new ones
  added in this release. `.a1-section.a1-inverse`'s two-class specificity beat
  the single-class surface modifier rules; the surface rules are now qualified
  to match and ordered to win. The equivalent generated Pure CSS
  (`packages/pure/dist/a1-base.css`, from `scripts/build-html-css.mjs`) had the
  same issue via source order and was fixed the same way.

### Fixed

- **Compact form font size** (A1-184) — compact form elements now keep a 16px
  minimum text size on xs/sm viewports to prevent mobile focus zoom and
  preserve readable touch forms. This covers the shared Field family,
  Autocomplete, DataTable's searchable column selector, CheckboxGroup,
  RadioGroup, ChoiceGroup, Slider, Switch, inline edit inputs, and TreeMenu
  rename inputs while preserving compact typography on larger screens.

- **Theme and Canvas accessibility** (A1-368) — restored each theme's authored
  light-mode component exceptions inside inverse scopes on explicit dark
  pages, resolving the remaining button contrast failure in the CatLympics
  dark regression story. Accessible dark action nodes and Heritage dark
  success nodes now use their existing high-contrast foreground ramp steps so
  their labels meet AA without changing the theme backgrounds. Edit-mode node
  groups no longer intercept Enter or Space from their nested connection
  buttons, preserving native keyboard activation.
  CatLympics, Crochet, and Marshmallow light/dark regression stories are now
  included in release accessibility and visual gates instead of being
  optional. React and Pure CSS generation keep mode-specific theme overrides in
  their matching light/dark scopes. The full A1-368 Canvas and
  color-regression set now passes axe across xs–xl.

## 0.29.0 — 2026-07-24

### Added

- **Content standards** (A1-2063) — added the shipped public content guide for
  voice, grammar, casing, numerals, dates, phone numbers, addresses,
  accessibility and localization. The guide uses the current AP Stylebook by
  default and records explicit A1 overrides; matching AI guidance makes the
  same decision hierarchy discoverable to repository agents. The canonical
  guide also powers the a1-web Foundations → Content → Standards page. These
  documentation surfaces add no automated enforcement.

- **Dispatch theme** — new warm editorial theme (`.a1-theme-dispatch`, in the generated `themes.css`): cream paper (`#FAF7F4`) + ink (`#252525`), an azure-blue action colour for buttons and links (a single ramp anchored one step deeper than the source `#088CD4`, at `#0A76B4`, so white button labels **and** blue link text both clear WCAG AA on the cream page), a highlighter-yellow (`#E9E642`) warn/"important" accent with a dark-ink foreground, soft-grey solid secondary buttons (`neutral.100` = `#E6E3E0`, not the default outline), and a three-font stack — **Zilla Slab** Light (slab-serif display), **Geist** SemiBold (geometric-sans headings + buttons), and **Atkinson Hyperlegible** (body). Token overrides in `system/themes/dispatch/`; light-mode. Component-tier tokens that bake the default accent/info colour at build time (links, focus rings, chip/tab/switch/slider/tree-menu selected states, status-bar + circular-progress fills, heading mark, card accents) are remapped to the azure ramp via the theme's `customProperties` block. a11y-validated: axe-core reports **0 colour-contrast violations** across a full themed component gallery, and every text/link/button/badge pair clears WCAG AA. Live example at `examples/dispatch/`.

### Fixed

- **Grid item span export parity** — added the existing `gridItemSpanClassNames` runtime export to the package root type declarations and shipped guideline export list, keeping the public JavaScript, TypeScript, and documentation surfaces aligned.

- **Chip — `selected` now renders inside `selectionMode="none"` groups.**
  `ChipGroup` passed an explicit `__selected: false` to every chip in
  non-selectable rows, clobbering the chip's own `selected` prop through the
  `__selected ?? selected` fallback — so documented filter-chip patterns (a
  selected menu chip in a `selectionMode="none"` row, and the existing
  "Filters" story) silently rendered unselected. The group now returns
  `undefined` in none mode, since it carries no selection semantics there,
  letting each chip's `selected` prop stand. Single/multiple selection
  behavior is unchanged.

### Changed

- **TopHeader `loginButton` accepts a plain string label.** `loginButton` renders
  a small primary Button after the actions; it now takes `{ label?, onClick? }`
  or a plain string used as the label — the JSON-safe form emitted by page
  definitions and the Figma JSON bridge. Previously a string rendered the
  default "Log in" text. `TopHeader.d.ts` was corrected from the stale
  `React.ReactNode` type to the actual `string | { label?, onClick? }` contract,
  and a "Login button with string label" story was added.

- **Control-height standard (28/40/56)** — sized controls now share one total-height
  scale, and three components were brought onto it: **Segmented Control**'s tokens
  now describe the OUTER track (28/40/56 total; segments derive 20/32/48 via
  `calc`, sm segments drop their block padding), **Accordion** triggers now apply
  their height tokens (previously declared but unused — heights were
  padding-emergent 33/40/52) at 28/40/56 with tighter sm padding, and **Chip**
  gained `component.chip.minHeight`/`smMinHeight`/`lgMinHeight` tokens
  (28/40/56; previously untokenized 28/35/42). Tabs `variant="segment"` follows
  the same derivation (40px strip). The standard — including the field-density
  scale (32/40/52) and the 32px utility band — is documented in
  `packages/react/ai/project-foundations.md` under "Control heights". Visual
  regression baselines for these components need a `npm run test:qa:update`.

### Fixed

- **SegmentedControl — consumer `className` no longer clobbers component styling.**
  The root spread `{...props}` came after the computed `className`, so passing any
  `className` (including `undefined`, as the a1-web configurator's utility-class
  wiring does) replaced the entire `a1-segmented` class list and the control
  rendered unstyled — plain labels with no track, selected pill, or shadow.
  `className` is now destructured and merged with the component's own classes
  (the same pattern as Button), and is documented in `SegmentedControl.d.ts`.

### Added

- **Figma Link bridge** — the Component JSON plugin now imports, exports, and
  updates Link size, weight, label, optional Material icon, and icon position.
  A blue or blue-violet underlined standalone text layer receives a Link
  suggestion; **AutoFix** applies the nearest named Link text style, underline,
  and semantic `link/color` variable before it exports as Link JSON. Inline
  underlined Heading and Paragraph ranges now render through
  `content.inlineLinks` as nested A1 Links.

- **Figma core primitives** — added documented Figma component sets for Link,
  Icon Button, Select, and Divider. The assets reuse the package's existing
  tokens and Material icon library, cover their visual React prop contracts,
  and include repo-side Code Connect templates for later publication on a
  supported Figma plan.

- **Figma Link typography** — Link labels now use the named
  `Link/{size}/{weight}` A1 text styles and expose the same solid, token-offset
  underline as the React link text. Material icons remain outside the underline.

- **Code line numbers** — `Code` now accepts `lineNumbers` for block code and `rows` to set an editable block's visible height. The non-interactive, aria-hidden gutter updates as editable content gains or removes lines, follows vertical editor scrolling, and aligns each logical number to wrapped code without changing copied content.

## 0.28.0 — 2026-07-07

### Added

- **TopHeader searchable submenu slot** (A1-408) — nav items can now render a compact `menuHeader` above their submenu sections. The slot accepts a React node or `({ onClose }) => ReactNode`, so consumers can place governed controls such as `SearchField` inside a menu and close it after submit-style navigation. Added Storybook coverage for a searchable submenu.

- **SectionSeparator component** — added a React `SectionSeparator` layout component for organic responsive transitions between neighboring `Section` surfaces. It supports independent `topSurface` / `bottomSurface`, per-side inverse scopes, seven SVG path shapes, responsive height sizes, and optional Divider-token border highlighting that follows the curve.

- **Card accent surface** — added `surface="accent"` to Card for a strong action-colour surface. Accent cards use the stronger action background step, apply the primary-action foreground as their local text context, disable status stripe rendering because the two treatments compete, and consumers should still verify contrast for complex nested controls or explicit colour props.

- **Card hero separator** — hero-icon Cards now support `heroSeparator` and `heroSeparatorShape` for a shaped SVG edge between the hero icon area and content. The separator fills with the Card content surface and flips from horizontal to vertical when the hero becomes a left strip.

- **BarChart per-bar colors** — `BarChart` rows can now override the series color per datum with tokenized `tone` fields, explicit `fill`, or series-key-specific fields such as `latencyTone` / `latencyFill` for grouped and stacked bars.

- **Recharts chart components** — added Recharts 3.9.2 and React-only A1 wrappers for `LineChart`, `BarChart`, `AreaChart`, `ComposedChart`, `PieChart`, `ScatterChart`, `RadarChart`, `RadialBarChart`, `FunnelChart`, `TreemapChart`, `SankeyChart`, and `SunburstChart`, with the generic `Chart` export retained for Cartesian compatibility. Chart styling is governed by A1 component tokens for axes, polar grids, legends, tooltips, focus rings, chart heights, line weight, area opacity, and semantic/status series tones; Recharts animation is disabled by default so chart motion does not bypass A1 motion tokens. Added TypeScript declarations, Storybook stories, package exports, rules, and a1-web/editor registration.

## 0.27.0 — 2026-07-06

### Added

- **Figma Button component** (A1-419) — created the Button component set in the A1 Figma file with token-bound variants for `variant`, `size`, interactive state, and icon position, plus label/icon component properties, focus/loading visual states, prototype interactions, documentation/examples, and a repo-side Code Connect template for the React `Button` API. The Figma asset search default is intentionally secondary/md. Button color variables now alias through the shared Color collection so dark mode is switched only once, destructive/success hover and pressed states have component color roles, dark-mode primary Button background uses accent-300, and Button labels use size-specific text styles that match React font weights.

- **Figma Text Field component** (A1-959) — created the Text Field component set in the A1 Figma file with token-bound `Size` and visual `State` variants plus editable `Label`, `Value`, `Hint`, `Error`, and `Required label` text properties, `Show label` / `Show hint` toggles, documentation/example frames, field-specific Color aliases for light/dark interaction states, Field FLOAT variables for exact React dimensions, semibold Field label text styles, and a repo-side Code Connect template for the React `TextField` API. The Figma v1 component intentionally represents the label-above pattern only; React's `labelPosition="before"` remains a documented mapping gap.

- **Overlay component** (A1-417) — added a tokenized React `Overlay` for rare full-screen status moments such as game results, major completion states, and blocking announcements. It uses native modal dialog semantics with focus containment, translated dismiss labeling, status color treatments (`neutral`, `info`, `success`, `warn`, `error`), default or custom large icons, title/body copy, action and child slots, and a darker scrim-like transparent backdrop with responsive full-screen layout. Added component tokens, rules, TypeScript declarations, Storybook stories, and package exports.

- **Tooltip component** (A1-378) — added a tokenized React `Tooltip` overlay for short, non-interactive hover/focus help. It supports `content`, `placement` (`top` / `right` / `bottom` / `left`), `delay` (clamped 0–1500 ms, default 400 ms), `disabled`, and `className`, opens on hover and keyboard focus, closes on blur, pointer leave, or Escape, portals to `document.body`, and connects the trigger via `aria-describedby` while open. The surface includes a tokenized arrow, entry/exit motion that respects reduced motion, dark-mode inversion, and Storybook/configurator examples for Button, IconButton, and Link triggers. Added component tokens, rules, Storybook stories, and Pure CSS surface classes.

- **TreeMenu collapsed variant** (A1-377) — `TreeMenu` now supports `variant="collapsed"`: root items render as icon-only triggers and each branch opens its children in an anchored A1 `Menu` flyout. Leaf root items still select or navigate directly, selected descendants highlight their root icon, collapsed root icons match expanded item icon size and color, and keyboard users can rove root icons with Arrow Up/Down/Home/End, open with Arrow Right, and close with Arrow Left. Added tokenized collapsed sizing, localized flyout labels, and collapsed Storybook coverage.

- **Snackbar stacking and timed dismiss** (A1-313) — React `Snackbar` now supports `autoHideDuration` for opt-in timed dismissal that pauses while hovered or focused, animates off screen before closing, and exports `SnackbarStack` for short, intentional multiple-snackbar displays using the existing snackbar surface, border, and shadow separation. The Web Component mirrors timed dismissal with `auto-hide-duration` and the same close animation; React Native already exposes the equivalent `duration` prop.

### Changed

- **Card status frame** — status Cards now tint the full card border to match the status stripe and size the inline-start stripe to at least 8px or the card radius, whichever is larger, so rounded corners no longer read as a doubled border.

- **Error border token** — `--semantic-color-status-error-border` now resolves one ramp step darker in light/default themes (`error.400` instead of `error.300`), giving field error outlines and other error borders a stronger visible edge while preserving existing dark-mode aliases.

- **Wireframe redacted theme removed** (A1-403) — removed the `wireframe-redacted` theme source and generated `.a1-theme-wireframe-redacted` output. Use the standard `wireframe` theme for Priority Guide structure previews.

- **Button loading spinner** (A1-308) — Button now composes the shared `CircularProgress` component for its `loading` indicator instead of maintaining a custom spinner. The loading state keeps the same public API, icon-slot sizing, inert behavior, and `aria-busy` treatment while reusing the governed progress implementation.

### Fixed

- **StickyActions dark-mode background** — `--component-sticky-actions-background` now participates in the generated light/dark color-mode contract and aliases the active page surface, so fixed action bars no longer stay on the light surface in system or explicit dark mode.

- **System light and explicit light now share the same color contract** (A1-1436) — generated color-scheme CSS now emits a `:root` light-mode baseline from `LIGHT_MODE_DECLARATIONS`, so Auto/System mode on a light OS resolves status, action, surface, and component aliases the same way as forced Light mode. Theme-specific light declarations are also restored when `.a1-theme-light` is combined with a theme class, so forcing Light no longer flattens themed page/panel/action aliases back to generic A1 light values. Fresh also restores its light mint body gradient under explicit light even when the OS prefers dark.

- **Field error border colour** — TextField and Textarea error states now use the same `--semantic-color-status-error-border` token for the side accent and the rest of the border, keeping the error outline visually consistent.

- **Figma Text Field compact typography** (A1-959) — compact Text Field value, hint, and error layers now use the smaller body text style so Figma compact variants match the React component scale.

- **Snackbar visibility in dark mode** (A1-313) — the default Snackbar surface now inverts with the document colour scheme, so it is a dark toast on a light page (unchanged) and a **light** toast on a dark page instead of a dark toast that disappears against a dark background. The React surface reads `--semantic-color-surface-page` / `--semantic-color-text-default` inside the snackbar's own `.a1-inverse` scope; the Web Component mirrors the same inversion in its shadow styles (flipping to the light neutral ramp under `prefers-color-scheme: dark` and `.a1-theme-dark`), and its action/close controls follow the flipped foreground. The fixed `--component-snackbar-default-*` tokens remain as the out-of-scope fallback.

- **Typography overflow wrapping** (A1-398) — Paragraph, Heading, and List item content now allow emergency wrapping for long unbroken prose fragments such as paths, props, and token names, preventing text from creating horizontal page overflow in narrow containers. The matching HTML/CSS typography classes were aligned.

- **Dialog vertical-only scrolling** (A1-397) — dialog bodies now clip horizontal overflow and keep their inline size shrinkable, so wide child content no longer creates horizontal scrolling in dialogs while vertical scrolling continues to work.

- **Menu embedded labels** — menu section labels and labels from embedded field/choice controls now use the same compact muted treatment inside `.a1-menu`, so settings-style menus do not render full-form label emphasis in a compact menu panel.

- **BottomSheet — mobile height respects TopHeader** — the expanded sheet is now capped to the viewport area below the sticky TopHeader by default, using `--component-top-header-height` plus the safe-area inset. Consumers without a top header can override `--a1-bottom-sheet-block-start-offset`.

## 0.26.0 — 2026-07-04

### Added

- **Shipped agent guidelines** — the npm tarball now includes the five companion guideline files that `guidelines/Guidelines.md` has always referenced but which never existed: `setup.md` (install, required CSS import order, fonts, PostCSS custom-media config, providers), `components.md` (every named export with key props and composition rules), `icon-discovery.md` (icon naming, verification, sizes, `custom:*` icon fonts), `tokens.md` (token tiers, theming, dark-mode/inverse contract), and `styles.md` (layout-first law, spacing scales, breakpoints, utilities). The hub's stale inline export table was replaced with a names-only category list of all `src/index.js` exports, and its theming table now covers every shipped theme.
- **`npm run pack:check`** (repo root) — `scripts/verify-pack.mjs` dry-packs this package and fails if a shipped module imports a file missing from the tarball, a `package.json` entry point doesn't ship, a guidelines file is missing, or the Guidelines export list drifts from `src/index.js`. Run it before every publish.
- **`./utilities/sr-only.css` export** — the visually-hidden utility stylesheet shipped in the tarball but was not resolvable through the exports map; it now has a subpath export like the spacing and width utilities.
- **Package metadata + shipped changelog** — added `repository` (with `directory`), `bugs`, and `homepage` to package.json, and `CHANGELOG.md` now ships in the tarball so consumers can see what changed between versions.
- **Type definitions completed** — `index.d.ts` had drifted 20 exports behind `index.js` (`BottomSheet`, `Canvas`/`Node`/`NodeConnector`/`CanvasEdge`, `Stat`, `TopHeader`, `TokenSelect`, `LabelsProvider`/`useLabel`, `DataTableFilters`, `SearchField`, `ZIP_MASKS`, and the Date/Time/Phone/Zip/CreditCard fields were all untyped at the package root). Rewrote it to mirror `index.js` 1:1 and added the nine missing `.d.ts` files (`DateField`, `TimeField`, `PhoneField`, `ZipField`, `CreditCardField`, `Labels`, `TokenSelect`, `TopHeader`, `DataTableFilters`). `npm run pack:check` now fails on index-level declaration drift and on `index.d.ts` references to modules with no shipped `.d.ts`.
- **`onChange` conventions documented** — `guidelines/components.md` now states the signature convention explicitly: field-family components pass the DOM event, selection controls pass the value, and `Switch` passes `(checked, event)`. (Unifying the signatures is a breaking change deferred to the next major — tracked in `TODO.md`.)
- **Chip component** (A1-390) — added React `Chip` and `ChipGroup` for compact filters, selectable tags, navigation chips, and menu-trigger chips. `ChipGroup` supports no selection, single selection, or multiple selection; controlled/uncontrolled values; group sizing; and wrapping on/off. `Chip` supports icons, short titles, disabled and selected states, navigation via `as` / `href`, and menu trigger content composed with the existing A1 `Menu`. DataTable filters now use the shared Chip component instead of a local chip button. Tokenized via `system/tokens/component/chip.json`, governed by `system/rules/chip.yaml`, exported from the package index, and documented in Storybook.
- **Action Tiles** (A1-389) — added a React `ActionTiles` component for grouped icon-led action surfaces. It always renders a group (`items` array, including single-item groups), supports `grid` and `stack` layouts with gap on/off, and keeps per-tile `icon`, `title`, `subtitle`, optional `accessory`, optional `footer`, and optional whole-tile navigation/button semantics through item-level `as` / `href`. Size is container-driven rather than prop-driven, the body slot was removed, padding is tighter than Card, interactive tile items use the same blue border treatment as navigation Card, and the component has no shadow. Interactive tile items automatically drop nested accessory/footer controls so interactive elements are never nested inside an interactive tile. Tokenized via `system/tokens/component/action-tile.json`, exported from the package index (`ActionTile` kept as an alias), and documented in Storybook. Added `action-tile-interactive-no-nested-interactive` and `action-tile-single-primary-action` guidance in `system/rules/action-tile.yaml`.
- **Color ramps — 25 step** (A1-342) — added a `25` step to every base color ramp, filling the lightest gap between `0` and `50` for accent, highlighted, info, error, warn, and success. Neutral already had `25`.
- **Section — background image with contrast overlays** (A1-345) — `Section` now accepts `backgroundImage` (URL of a decorative image layered behind the content), `backgroundFit` (`cover` default / `contain` / `tile` — tile repeats at natural size), `backgroundPosition` (9-value focal point matching Figure's `crop` vocabulary), and a contrast scrim via `backgroundOverlay` (`darken` / `lighten`) + `backgroundOverlayStrength` (`sm` / `md` default / `lg`). The overlay, image, and surface colour render as one background stack (no extra DOM); overlay colour/strength come from new `component.section.backgroundOverlay.*` tokens via `color-mix`. `backgroundImage` takes precedence over `gradient` (the wash is suppressed while an image is set). Pair `darken` with the `inverse` prop for readable light text. Equivalent `.a1-section-bg-*` classes added to Pure `a1-base.css`. New rules `section-background-image-contrast` and `section-background-image-decorative` in `system/rules/section.yaml`. Storybook: `Background image`, `Background overlays`, and `Background fit & position` stories.
- **TreeMenu — inline rename** (A1-22) — `TreeMenu` now supports renaming items in place. New props `editingId` (the id being edited), `onRenameCommit(id, label)` (Enter/blur; empty falls back to the original label), and `onRenameCancel()` (Escape). When `editingId` is set, that item's label is replaced by an auto-focused/selected `<input aria-label="Rename item">` styled as an A1 field, drag is suspended for it, and its keydown is stopped so the tree's arrow/Enter navigation doesn't fire while editing. Rename is consumer-driven (the consumer triggers edit mode and owns the `items` update). A new `onRenameStart(id)` prop fires when the user **double-clicks** an item's label or presses **F2** on the focused item, so consumers can enter edit mode without a context menu (disabled items never fire it). The rename input uses the field family's text colour rather than inheriting the selected row's inverse text, so it stays readable on a selected row. Added an `Inline rename` Storybook story.
- **Stat component** (A1-375) — a React `Stat` component for a single highlighted metric: a muted `title` (with optional `icon`), a large tokenized `value` (numbers are formatted via `format` / `locale` / `precision` / `groupSeparator` / `decimalSeparator`, with optional `prefix` / `suffix`), an optional supporting `description`, and an optional status `badge` (`badgeStatus` / `badgeSubtle` / `badgeSize` / `badgeIcon`). `size` (`xs`–`xl`) and `align` (`start` / `center` / `end`) control scale and alignment. Tokenized through `system/tokens/component/stat.json` (`--component-stat-*`), exported from the package index, and documented in Storybook. (Component shared with A1-375.)
- **Toolbar overflow pattern** (A1-354) — `Toolbar` now accepts `overflow` and `overflowLabel`. When enabled, the toolbar keeps direct tools on one row, measures the available inline space, and moves trailing tools into a More menu when the toolbar is narrower than its contents. Added an `Overflow toolbar` Storybook story and exposed the setting in the a1-web Toolbar configurator. Use this for whole-bar responsiveness; keep `ToolbarGroup overflow` for collapsing options inside one group.
- **Icon — registered custom fonts** — `Icon` now resolves `custom:<name>` values through a runtime custom-font registry while preserving Material Symbols for every unprefixed name. Exported `registerCustomIconFont()` and `clearCustomIconFont()` allow browser applications to register a generated font URL and name-to-codepoint map.
- **`neutral.25` colour-ramp step** (`#f7fafe`) — a near-white step between `neutral.0` and `neutral.50`. `semantic.color.surface.page` now resolves to it, so the default themes (base, a1-light) render on a barely-tinted off-white page; white cards/fields read as raised surfaces against it. Branded themes keep their own page backgrounds.
- **Color-token architecture guardrails** — added a shared light/dark mode contract used by React, Pure CSS, and React Native generation, a blocking token/theme/CSS audit (`tokens:audit:check`), and computed-style contracts across all focused theme/mode/inverse fixtures (`tokens:contract:check`). The audit now prevents duplicate paths, unresolved aliases, unknown references, raw authored React colors, mode-contract drift, direct base-color use in component CSS, and new `brand.*` definitions.
- **Component token contracts (Phase 3)** — replaced all 10 direct `--base-color-*` references in component CSS with proper semantic or component tokens: added `component.link.inverse.{color,colorHover,colorPressed}` (link on dark/inverse), `component.notification.neutral.{background,foreground}`, `component.section.gradient.highlight`, `component.segmented.inactive.{color,colorHover}`, `component.snackbar.default.{background,border,foreground}` (new token file), `component.switch.thumb.on.background`. Removed raw `rgba()` fallback from snackbar box-shadow — the `--semantic-shadow-lg` token is guaranteed. Added `componentBaseColorReferences` to the blocking audit check so zero base-color component refs is now enforced. `tokens:audit:check` reports `base tier: 0` and `Direct base-color use: 0`.
- **Color-mode CSS generation (Phase 2)** — all 7 runtime light/dark/inverse selector blocks are generated from `system/color-modes.mjs` via `system/build-themes.mjs`. Hand-authored content (box-model reset, typeface, field interaction defaults, contrast-more, reduced-motion, accessible-dark, Fresh gradient) lives in `color-scheme-static.css`; generated selectors live in `color-scheme-modes.css`; and the published `color-scheme.css` is a generated, self-contained bundle of both sources so consumers do not depend on CSS `@import` path resolution. The audit also verifies `html.a1-theme-light` against `LIGHT_MODE_DECLARATIONS` (`reactLightContractDrift` blocking check). Also fixed two pre-existing bugs: `--semantic-color-surface-inverse` was not set in light-restore `.a1-inverse` blocks under `html.a1-theme-dark` (inverse-surface token was wrong in that context), and `--semantic-color-surface-field` was missing from `@media prefers-color-scheme: dark .a1-inverse`. Added `component.scrim.colorLight` token alias to eliminate the only raw `rgba()` in the generated output.
- **Structured theme sources** — theme metadata and activation selectors now live separately from typed DTCG overrides. A shared validator feeds React, Pure CSS, and React Native generation; Style Dictionary builds canonical tokens only, and the obsolete global `theme.*` namespace has been removed. Default font families are canonical `base.font.family.*` tokens.
- **Explicit inverse scope contract** — `Inverse` and `Section inverse` now expose `data-a1-color-scope="inverse"`. Inverse means opposite the document mode and remains stable through nested inverse boundaries; native top-layer dialogs retain the inherited scope. Generated mode CSS owns the selector order.
- **Removed unused brand alias tier** — removed the unconsumed `brand.a1.*` color and typography aliases. The token audit now blocks new `brand.*` definitions.

### Fixed

- **npm tarball was missing runtime `.js` modules — fresh installs could not build** — the `files` whitelist only included `src/index.js`, so the four internal runtime modules (`src/components/structure-utils.js`, `src/components/fieldset/FieldsetContext.js`, `src/components/field/maskUtils.js`, `src/components/icon/customIconRegistry.js`) were excluded from every published tarball. Fifteen shipped components (Stack, Cluster, Inset, Bleed, Fieldset, Switch, FieldRow, and the whole field family) had unresolvable imports, and since `src/index.js` re-exports everything, importing _anything_ from the package root failed to bundle in a clean install (present since 0.3.1; consumers needed a postinstall patch). The whitelist now ships `src/**/*.js` and excludes `src/storybook/**` (Storybook-only helpers that import monorepo-relative JSON). Consumers can remove their `patch-design-system` postinstall workaround after upgrading to 0.26.0.
- **Field `placeholder` discard is now visible** — `TextField` has always accepted-and-ignored the `placeholder` prop (fields communicate via `label`/`hint` by design), but silently; it now logs a one-time console warning in development. `TextareaField` previously **leaked** `placeholder` through to the DOM against the design contract — it is now stripped like the rest of the field family, with the same dev warning, and `TextareaField.d.ts` omits the prop.
- **Snackbar deprecated props marked** — the accepted-but-ignored `variant` and `inverse` props are now declared with `@deprecated` JSDoc in `Snackbar.d.ts` so editors strike them through and consumers migrate before removal.
- **Experimental DataGrid no longer ships** — `src/components/data-grid/` (an unexported react-data-grid evaluation wrapper) was included in the tarball while its `react-data-grid` dependency is a devDependency, so any consumer importing the file directly would hit an unresolvable module. Excluded from the package until it graduates.
- **README corrected** — the published README used a wrong install name (`@a1-design-system/react` instead of `@gtivr4/a1-design-system-react`) and its usage example omitted the required `tokens.css` import — without which every component renders unstyled, since `themes.css` contains no `:root` token definitions. Rewritten with the real package name, the three-import CSS order, font loading (Material Symbols + Inter), the PostCSS custom-media requirement, and pointers to the shipped `guidelines/` docs.
- **Icon loading layout** — `.a1-icon` now reserves a `1em` inline/block box and clips the raw ligature text while the Material Symbols font is loading, preventing icon names from widening controls before the icon font resolves.
- **SplitButton secondary styling** (A1-380) — removed the adjoining internal borders between the main target and caret toggle so secondary split buttons render one shared outer outline with the intended hairline divider instead of a doubled seam.
- **Form fields — read-only autofill guard** (A1-51) — `TextField` and `TextareaField` now force native autocomplete off when `readOnly` is true, add common password-manager ignore hints, and restore the existing value if an autofill/input event still attempts to mutate the control. `SearchField` also hides its clear button while read-only so the value cannot be changed through the field UI.
- **Switch — page no longer scroll-jumps on toggle** — `.a1-switch__row` is now `position: relative` so the visually-hidden (`position: absolute`) `role="switch"` input is contained within the switch. Previously the input resolved against a distant positioned ancestor, so clicking the switch moved focus to that far-off location and the browser scrolled it into view — jumping the page (e.g. scrolling a sticky header out of view). Focus still lands on the input for keyboard/screen-reader users; it just no longer triggers a scroll. CSS-only; no API change.
- **Toolbar overflow — no menu-from-a-menu** (A1-354) — when a `ToolbarMenu` is moved into the toolbar's More menu, its choices now render **inline** inside that menu as a labelled section (preserving the active selection and original order) instead of as a button that opens a second, nested submenu. Choosing an inline item applies the value and closes the More menu. The selected inline item uses the Toolbar's subtler selected treatment (default text on a darker neutral fill) rather than the bold action-background `MenuItem` highlight, so it matches the rest of the bar.
- **Toolbar overflow panel layout** — the More panel now wraps overflowed tools into horizontal grouped rows, with dividers acting as full-width group breaks, instead of forcing every direct toolbar child into a vertical stack.
- **Color ramps** (A1-371) — fixed the highlighted color-ramp token spelling to `base.color.highlighted` / `--base-color-highlighted-*`, and updated the heading/section highlight aliases.
- **DataTable icon-only row actions** — row action objects can now set `iconOnly: true` to render as an accessible `IconButton` using the action `label`, useful for compact edit/view controls.
- **DataTable search uses SearchField** — the built-in DataTable search control now composes the official `SearchField` component instead of a hand-rolled input, while using `autocomplete="off"`, a generated neutral field name, password-manager ignore hints, and autocorrect/autocapitalization/spellcheck suppression so saved email addresses are not suggested in table search boxes.
- **DataTable search shortcut targeting** — the built-in DataTable search input now carries the standard page-search marker used by a1-web, so app-level `/` search focus can land in table search controls without any consumer prop changes.
- **InlineEditable focus and radius tokens** — replaced nonexistent `--base-border-radius-sm` and `--semantic-color-interactive-default` references with the established `--base-radius-sm` and field focus-ring tokens, restoring the intended visible focus treatment.

## 0.25.0 — 2026-06-24

### Added

- **Canvas / Node / NodeConnector** (A1-312) — new experimental components for infinite pan/zoom node graphs. Compositional API: `Canvas` renders `Node` and `NodeConnector` children. `Node` supports `shape` (circle / square / squircle / rectangle), `color`, `subtle`, `size` (sm–xl), `sublabel`, `title` (native hover tooltip), `anchorSnap`, and custom `backgroundColor`/`foregroundColor`. `NodeConnector` supports `direction` (to / from / both / none), `variant` (solid / dashed / dotted), `weight`, `curved`, and `label`. `Canvas` props include `mode="edit"`, `draggableNodes` (drag without edit mode), `traceConnections` (click a node to highlight its ancestor + descendant connectors only), `gridSpacing` (visible grid lines), `showGrid`, `showControls`, `inverse`, `edgeStyle`, `snapToGrid`, and context-menu hooks. Token `--component-canvas-node-size`.

### Fixed

- **Button — default size renders semibold** — `component.button.font.weight` moved from medium (500) to semibold (600). The default (md) button never received the `.a1-button--md` class (it is only emitted for non-default sizes), so its intended semibold weight was dead CSS and it rendered at the base medium fallback; the token change makes the default render semibold to match the design. `sm` (medium) and `lg` (bold) are unaffected — they set their own weight via size modifiers.
- **Card — status stripe pulse respects reduced motion** (A1-221) — the `statusPulse` keyframe animation is now opt-in via `@media (prefers-reduced-motion: no-preference)` instead of opt-out. This fixes two gaps: users who haven't set a system preference no longer get the animation by default, and the Storybook `.a1-reduce-motion` test class (which only collapsed semantic duration tokens) now also suppresses the pulse via an explicit `html.a1-reduce-motion .a1-card--status-pulse::before { animation: none }` rule.

## 0.24.0 — 2026-06-23

### Fixed

- **IconButton `sm` size aligned with Button `sm`** — `size="sm"` now renders at 28×28px with a 20px icon (opsz 20), matching Button's small height and icon size exactly. Previously it was 24×24px / 16px. Updated React CSS, `a1-pure.css`, and the component registry note.
- **Button small size** (A1-274) — `size="sm"` buttons were no longer rendering at the correct 28px height after the label-wrapping change removed the old fixed `height` rule. The base `padding-block` (10px per side) was overriding the `min-height: 28px` and making small buttons ~37px tall. Added a `component.button.small.paddingBlock` token (4px) and applied it as `padding-block` in `.a1-button--sm` so the button height is correctly constrained. Same fix applied to `.a1-button-small` in `packages/pure/dist/a1-base.css` and `a1-pure.css`.

### Added

- **Spacing utility zero values** — spacing utilities now include explicit reset classes for padding, margin, and gap: `a1-p-0`, `a1-p{t|b|l|r|x|y}-0`, `a1-m-0`, `a1-m{t|b|l|r|x|y}-0`, and `a1-gap-0`. These use `0 !important` so a utility can intentionally remove component default spacing.
- **ToolbarGroup `overflow`** — non-grid `ToolbarGroup`s can now set `overflow` to keep as many options visible as fit in the available inline space and add an icon-only overflow menu (`more_horiz`) containing the full option list in the original option order. The group measures option widths with `ResizeObserver`; visible buttons can be prioritized with per-option `overflowPriority`, while all choices remain selectable/active from the menu. Options also gained `showLabel` to suppress visible text for individual items while keeping their accessible name. Added an `Overflow group` Storybook story. Used by a1-web utility controls so common utility values stay visible and every value remains available from overflow.
- **Min/max width utility** (A1-282) — a new `./utilities/width.css` (mirrors `./utilities/spacing.css`) with tokenised inline-size constraints: **`a1-max-w-{3xs,2xs,xs,sm,md,lg,xl,2xl,full,none}`** and **`a1-min-w-{0,3xs,2xs,xs,sm,md,lg,xl,2xl,full}`**. The `3xs…2xl` scale uses a **separate `base.width.*` token path** (`--base-width-*`, 5rem–50rem / 80px–800px in `system/tokens/size.json`) distinct from Section's `contentWidth` scale (`--base-content-width-*`, 28.5rem–90rem). Uses logical `max-inline-size` / `min-inline-size` so the constraint is correct in RTL. Exported from the package; documented in a `Utilities/Width` Storybook story.

### Fixed

- **BottomSheet — default margin inline** — the sheet now has a default `margin-inline` of `1rem` (16px) at xs and `2rem` (32px) at sm (481px+), driven by new `component.bottomSheet.marginInline` / `component.bottomSheet.marginInlineSm` tokens. The `inset-inline: 0` constraint still applies, so the sheet is 2×margin narrower than the viewport and offset from the screen sides on both breakpoints. Override with the `marginInline` utility class in the editor or by setting `--component-bottom-sheet-margin-inline` directly.
- **BottomSheet — dark mode background** (A1-279) — `--component-bottom-sheet-background` is now overridden in all three dark-mode contexts (`.a1-inverse`, `@media (prefers-color-scheme: dark)`, `html.a1-theme-dark`) to `var(--semantic-color-surface-card)` so the sheet surface adapts to dark correctly instead of staying `#ffffff`. Added a `DarkMode` Storybook story.
- **Utilities override component defaults** — spacing and width utilities now mark their declarations as explicit overrides, so applied utility classes win over component root defaults like Card padding or Section width constraints even when component CSS is loaded later in the cascade.

### Changed

- **Toolbar — subtle border by default** (A1-220) — `Toolbar` now carries a **hairline subtle border** (`--component-divider-size-xs` width, `--semantic-color-border-subtle` colour) by default for better definition against the page surface. The **accessible theme** and OS **high-contrast** (`prefers-contrast: more` / `forced-colors`) step the border up to the thicker `--component-divider-size-sm` width and the stronger `--semantic-color-border-default` colour for a clearly delimited boundary when more contrast is needed. CSS-variable only (`--a1-toolbar-border-width` / `-color`) — no API change; the `overlay` variant keeps its own card-on-page border.
- **Toolbar label — tied to form-label tokens** (A1-165) — the Toolbar's visible `label` caption now uses the **same tokens as a compact form label**: `--semantic-font-size-form-label-compact` for size and `--component-field-compact-label-font-weight` for weight (colour was already `--semantic-color-text-default`, matching field labels). Previously it used `--semantic-font-size-body-xs` (same value) with the _default_ field-label weight (600) — an inconsistent compact-size / default-weight mix. The caption now renders identically to a compact `Field` / `Fieldset` legend label sitting beside it (12px / weight 500 / text-default). CSS-only; no API change.

## 0.23.0 — 2026-06-22

- **`DataGrid` — A1-themed editable data grid (experimental, Storybook-only)** (A1-94) — a thin wrapper around **react-data-grid** (Comcast, `7.0.0-beta.59`, a `devDependency` of `packages/react`) added to evaluate it as the editable **data editor** for the upcoming page-data / data-binding feature (an editable table for modifying dataset values, plus a JSON importer). `packages/react/src/components/data-grid/` (`DataGrid.jsx` + `data-grid.css` + `DataGrid.d.ts` + `DataGrid.stories.jsx`). The wrapper merges an `a1-data-grid` class onto react-data-grid's root and maps **every** `--rdg-*` theming variable to an A1 semantic/component token (surfaces, text, borders, selection/focus accents, font-size) plus `accent-color` / border-radius — react-data-grid scopes all its own CSS in `@layer rdg`, so the **unlayered** A1 rules win cleanly and the grid follows the active A1 theme. Re-exports `textEditor` (the default inline editor — use as a column `renderEditCell`) and `SelectColumn`. Four stories: `Editable` (live JSON of the edited model), `RowSelection`, `SortableResizable`, `ReadOnly`. **Deliberately not finished as a system component:** not exported from `src/index.js`, not added to the component registry, and **not wired into the a1-web configurator** — it ships in Storybook only so it can be test-driven before we commit to it for the data feature.

## 0.22.0 — 2026-06-22

### Added

- **`SearchField`** — a field-family search input with a **leading search icon** inside the field and a **trailing clear button** that appears only when there's a value. Built on `TextField`, so it inherits label / hint / error / size (`compact` · `default` · `comfortable`) / `disabled` and the field-family sizing; renders a native `type="search"` input (the browser's own clear affordance is suppressed in favour of the A1 clear button). Works controlled or uncontrolled — the clear button dispatches a native input event so both styles update, `onSearch(value)` fires on Enter, and `onClear()` fires after clearing. Use `aria-label` (no visible `label`) for a compact search bar. The clear button's accessible name comes from the new `field.clearSearch` label (localised es/fr/de/pt/ja/zh/ar). CSS-variable architecture in `field.css` (`.a1-field--search` / `--search-has-value`, logical padding so it's RTL-correct); no new tokens. Stories cover empty/with-value, no-visible-label, sizes, and states; a1-web configurator added (Inputs → Search Field). React only.

- **Marshmallow theme — soft pillowy pastel with subtle neumorphism** — a new system theme (`system/themes/marshmallow/`, shipped via `packages/react/src/themes.css`, selector `.a1-theme-marshmallow`). Dusty-lavender accent on warm marshmallow-cream surfaces (a deliberately mid-light, not pure-white, surface so both the light highlight and the soft shadow read), reusing the crochet pastel status ramps. The **subtle 3D / neumorphic depth is achieved entirely through existing tokens**: buttons set `--component-button-box-shadow` (a gentle dual highlight + drop shadow, raised at rest), `--component-button-box-shadow-hover` (more lift), `--component-button-box-shadow-active` (**inset** — the button reads as pressed _into_ the surface), and `--component-button-press-transform: translateY(1px)`; cards and raised surfaces use a soft dual `--semantic-shadow-xs`/`-sm`; `--semantic-shadow-md` and `--component-dialog-shadow` are softened. Generous rounding (`--base-radius-md/lg/xl`, button `14px`, card `18px`, dialog `20px`). Rounded type — **Varela Round** for display + headings (single 400 weight; hierarchy carried by size) and **Nunito** for body. The only component change is theme-agnostic and a **no-op for every existing theme**: `.a1-button--tertiary` now nulls its box-shadow tokens so ghost (transparent) buttons never carry the raised shadow (which would otherwise halo an invisible body). Added to the Storybook theme toolbar.
- **Marshmallow theme tweaks** (A1-222) — **theme-token only**, no component changes: the **primary button is subtler so its dimension reads** — a light dusty-lavender fill (`accent-300`) with dark text (`accent-900`) instead of a saturated solid, a smaller `--component-button-border-radius` (14px → 10px), and an inner-structure (inset highlight + deboss) box-shadow per the requested neumorphic reference. Buttons, cards, dialogs, fields (recessed **wells**), and the switch & segmented-control tracks/thumbs get tuned raised/inset shadows; an elevated `--semantic-shadow-lg` lifts Menu / Snackbar / Toolbar / TopHeader. Heading + display type changed to **Space Grotesk** (weights 500 / 600; Nunito body; Space Grotesk added to the a1-web font link). Shadow values authored directly in `system/themes/marshmallow/theme.json`; tokens rebuilt.
- **Card `status` side stripe + badge, with in-progress pulse** (A1-188) — `status` (`"neutral"` | `"info"` | `"success"` | `"warn"` | `"error"`, default none) draws a tokenized coloured **stripe** down the card's inline-start edge (a clipped `::before`, colours mirror the MessageBadge status tones). `statusLabel` renders a small matching `MessageBadge` at the top of the content — the "side stripe with a badge". `statusPulse` (boolean, default false) **subtly pulses** the stripe to signal in-progress/ongoing work and **respects `prefers-reduced-motion`** (the stripe stays static). The stripe is a decorative reinforcement, so pair it with `statusLabel` (or status text in the content) so meaning isn't conveyed by colour alone. New tokens `component.card.statusStripe.width` (4px) + `component.card.statusPulse.duration` (1800ms) + a `component.card.status.{neutral,info,success,warn,error}` stripe palette where **warn/success are two ramp steps lighter** (warn-500 `#d97706`, success-500 `#16a34a`) so a thin stripe reads as amber/green instead of the very dark status-background tone. CSS-variable architecture: `.a1-card--has-status` + `.a1-card--status-{tone}` + `.a1-card--status-pulse` + `.a1-card__status-badge`. Added a design rule **`card-status-not-color-only`** (`system/rules/card.yaml`): status must be conveyed by text, never the colour stripe alone — WCAG 2.1 SC 1.4.1, Level A (also fixed a long-standing YAML parse error in `card.yaml` that was silently dropping every Card rule). Added `Status stripe + badge` and `In progress (animated stripe)` stories, the three argTypes, and the a1-web Card configurator controls (switch-linked helper text) + Properties rows.
- **Dialog `size`** (`"sm"` | `"md"` | `"lg"` | `"xl"`, default `"md"`) — sets the dialog width: `sm` (440px) for short confirmations, `md` (560px, the previous fixed width) for standard content, and `lg` (720px) / `xl` (920px) for wide, content-rich or tabbed dialogs (e.g. a record detail view with editable fields and tabs). Implemented via the CSS-variable architecture — a new `--a1-dialog-width` layer over `--component-dialog-width{,-sm,-lg,-xl}` tokens (`system/tokens/component/dialog.json`) — so every size still caps at the viewport (`calc(100vw - …)`). Added a `Wide (size=lg)` story, the `size` argType, plus the a1-web Dialog configurator **Width** control (switch-linked helper text) and Properties row.

### Changed

- **Slider — handle now sits inside the track** — the track is as tall as the thumb and _contains_ the handle instead of the thumb riding on a thin rail, so the whole track is a larger touch target; the track also gains a subtle 1px border (`--semantic-color-border-default`). Sizes scale together per `size` (compact / default / comfortable) and the thumb stays centered via the existing `(track − thumb) / 2` formula. CSS-variable only (`--a1-slider-track-height` / `-thumb-size` / new `--a1-slider-track-border`) — no API change, works across all themes. (Improves WCAG 2.2 target size.)

### Fixed

- **Slider — detent ticks/handle alignment + thumb fits the channel** — the detent tick dots and labels drifted off the thumb centre (most visible at the track ends) and the thumb bulged _outside_ the track channel. Two causes in `slider.css`: the thumb's 2px ring used default `content-box`, so its rendered width was `thumb-size + 4px` — wider than the `thumb-size/2 + p·(100% − thumb-size)` calc the ticks/labels use, shifting the thumb centre off them; and the track's 1px `border` inset the thumb's travel range. Fixes: the thumb pseudo-elements now use `box-sizing: border-box` (rendered width = `thumb-size`, ring drawn inside, thumb sits flush in the channel), the track channel outline is an **inset `box-shadow`** instead of a `border` (so it no longer insets travel), and the tick dot transform is `translate(-50%, -50%)`. The native thumb centre now equals the tick/label position at every value. CSS-only — no API change, all sizes/themes. (Will shift Slider visual-regression baselines.)
- **Design-rule violations surfaced by the new lint gate** (A1-37) — `DataTable` avatar initials no longer uppercase the whole joined string (`charAt(0).toUpperCase()` per word — identical output, but compliant with the never-uppercase law); and raw colours in `page-nav.css` (active link `#fff` → `var(--semantic-color-text-inverse)`, separator shadow → `var(--semantic-shadow-sm)`), `token-select.css` (swatch hairlines → `var(--semantic-color-border-subtle)`), and `tokens/_shared.jsx` (demo swatch borders) now use tokens. These are now enforced by **`eslint-plugin-a1`** + the CSS gate (see the repo-level changelog / `packages/eslint-plugin-a1`).

## 0.21.0 — 2026-06-21

### Fixed

- **Tabs no longer force a container or page wider (overflow scroll engages)** — a `line` tab strip with more tabs than fit (e.g. the Releases version tabs) was widening its container and forcing a horizontal page scroll because the scrollable list couldn't shrink below the tabs' intrinsic width. Added `min-width: 0` to the scrollable list (and defensive `min-width: 0` / `max-width: 100%` on the Tabs root + list wrapper) so the strip scrolls **internally** and the existing prev/next chevron arrows appear automatically. The selected tab is now kept in view by adjusting only the strip's own horizontal scroll (never `scrollIntoView`, which would also move the page). Annotated the `Overflow (many tabs)` story.

## 0.18.0 — 2026-06-19

### Added

- **ToolbarGroup `labelMode`** (`"all"` | `"selected"`, default `"all"`) — `"selected"` shows the label only on the currently-selected option and renders the rest **icon/swatch-only** (a `"none"`/empty value falls back to the standard none icon); non-selected options keep an `aria-label` so the accessible name stays stable. For swatch/variant pickers where only the chosen option needs naming — e.g. a Section surface/gradient picker or a Button/IconButton variant picker. Added a `Label on selected only (swatch picker)` story.
- **Grid `gap="none"`** — a zero gap (matches the shared `resolveSpacing` "none" → 0 convention). Added to the `GapKey` type and the Gap Scale / argType stories.
- **Grid responsive 8-column classes** — `columns={{ … }}` now supports `8` at every breakpoint (`.a1-grid--{xs…xl}-8`), alongside the existing 1/2/3/4/6/12. Fixed (non-responsive) `columns={8}` already worked via the inline column variable. Added `8` to the Column Counts story.
- **Autocomplete grouped + icon options** — options gained **`icon`** (a Material Symbols glyph rendered beside the option, chip, and selected value) and **`group`** (a sticky category heading before each group; results are ordered by each group's first appearance). Also **`maxVisible`** (+ `moreText(shown)`) caps how many options render for very large lists (e.g. an icon picker), hiding the rest behind a "keep typing" footer. Fully backward compatible. Added `Grouped options + icons` and `Grouped + capped (maxVisible)` stories.
- **Paragraph `weight`** (`"regular"` | `"medium"` | `"semibold"` | `"bold"`) — set the body text weight via the base font-weight tokens (CSS-variable architecture: `--a1-paragraph-weight`). Omit to inherit the default body weight. Added a `Weights` story + a1-web configurator control.

### Changed

- **Accordion divider spacing** — when `divider` is set, the open panel now has a `padding-block-start` (scaled to the accordion `size`) so the first content item no longer sits directly against the divider line.
- **SegmentedControl sizing** — the segment icon is one step larger (`1.25em`) so glyphs read clearly; the default (md) segment inline padding steps down one notch (`component.segmented.segmentPaddingInline` 0.75rem → 0.5rem; affects md only, since sm/lg carry their own padding tokens); and the sm size tightens the icon↔label gap.
- **Slider compact size** — the compact track and thumb step up one notch (track `base-spacing-6` → `8`, thumb `base-spacing-16` → `20`) so the smallest slider stays grabbable; the compact label/detent text is unchanged. (Note: this brings the compact track/thumb in line with the default size; the sizes still differ by label scale.)
- **Toolbar sub-component prop forwarding** — `ToolbarMenu`, `ToolbarGroup`, and `ToolbarDivider` now spread `...rest` and merge `className` onto their root element (matching `ToolbarToggle` / `ToolbarButton`), so callers can attach `data-*` attributes, `className`, etc. Enables canvas selection (e.g. the a1-web Toolbar configurator's click-to-edit).
- **PageNav now sticks on desktop** — on viewports ≥ 769px the nav uses `position: sticky` (`top` = `var(--a1-page-nav-top, 16px)` so a consumer can offset for a sticky header), `align-self: start`, and a `max-height` + internal scroll for long lists. (Mobile keeps the fixed top pill bar.)

### Fixed

- **PageNav progress + active section now track the real scroll container.** It read `document.documentElement.scrollTop` / observed the viewport, so in a **nested scroll container** (e.g. a viewport-height `PageLayout`) the window never scrolled and the progress bar + active highlight froze. It now finds the nearest scrollable ancestor and uses it for both the scroll listener and the IntersectionObserver `root` (falling back to the window when the document scrolls).
- **SegmentedControl `fullWidth`** now actually fills its container. `.a1-segmented--full-width` set `display: flex` but no width, so inside a centering flex/grid parent it stayed content-width; it now also sets `inline-size: 100%` so the equal-width segments stretch as intended.

## 0.17.0 — 2026-06-18

### Added

- **Figure `placeholder`** (boolean, default true) + **`placeholderIcon`** (default `"image"`) — when `src` is missing or fails to load, Figure now renders a tokenized diagonal-stripe placeholder pattern with a centered icon instead of a broken image. Respects `aspectRatio`/`size` (4:3 fallback box). Added a `Placeholder pattern` story. Set `placeholder={false}` to opt out.
- **DataTable column `type="image"`** — renders a small fixed-size thumbnail (`object-fit: cover`, ~2.5rem; ~2rem at compact density). The cell value is an image URL string or `{ src, alt }`; an empty value renders a dashed placeholder.
- **Autocomplete** — a new filtering combobox component, single- or multi-select (`multiple`). Filters `options` as you type; multi mode renders removable chips. Optional `allowCreate` (+ `onCreate`) offers an "Add …" entry so users can add a value that isn't in the list. Matches the field family (`size`, `label`, `hint`, `error`, `required`, `disabled`) and follows the ARIA combobox/listbox pattern with full keyboard navigation (Arrow Up/Down, Enter, Escape, Backspace to remove the last chip). Exported from the package; `Single`, `Multiple`, `Multi-select + create`, and `Sizes` stories.
- **SegmentedControl `labelMode`** (`"all"` | `"selected"`, default `"all"`) — `"selected"` shows the label only on the currently-selected segment and renders the rest **icon-only**, using each option's `ariaLabel`/`label` for its accessible name (options without an icon keep their label so they never render blank). Formalizes the compact "active = icon + label, others = icon" pattern. Added a `Label on selected only` story.

### Fixed

- **SegmentedControl `size`** now actually changes the control. The `sm`/`lg` classes previously had no CSS, so the `size` prop had no visible effect. `sm` now uses tighter padding and a font size one step down (`body-xs`); `lg` uses roomier padding and `body-md`. Added `component.segmented.segmentPaddingBlockLg` / `segmentPaddingInlineLg` tokens.

## 0.16.0 — 2026-06-18

### Added

- **Banner `variant="calendar"`** — an event/date callout. A tokenized date block (a new `date` prop — accepts a `Date`, an ISO date string, or `{ month, day }`) replaces the status icon; a new `eyebrow` overline sits above a larger `title`; and `action`/`onDismiss` continue to work. The `neutral` status defaults the date block to the action colour, but any `status` still tints it. Month names render in sentence case (never uppercased). The root uses `role="group"` (not `role="alert"`) since a date callout is not an alert. Added `Calendar`, `CalendarWithLink`, and `CalendarStatuses` stories and a1-web configurator support (Variant gains Calendar; eyebrow + Date month/day fields; icon controls hidden for the calendar variant). React only.

## 0.15.0 — 2026-06-17

### Added

- **SplitButton** — a new component: a primary action joined to a caret toggle that opens a `Menu` of related/secondary actions. Composes the A1 `Button` + `Menu`, so variant/size/icon/loading/disabled, keyboard, and focus come from those. Props: `children` (main label), `onClick`, `variant`, `size`, `icon`, `iconPosition`, `loading`, `disabled`, `actions` (`{ id, label, icon?, disabled?, onClick? }[]`), `menuLabel`, `toggleLabel`. The toggle carries `aria-haspopup="menu"` / `aria-expanded`. CSS-variable architecture over existing button/divider tokens (the two targets share one pill outline with a hairline divider). Exported from the package; Storybook stories (Default, Variants, Sizes, WithIcon, Disabled); surfaced in the a1-web Button configurator via a **Split (menu)** toggle. React only.
- **Accordion `subtext` + `divider`** — `subtext` shows secondary info in the trigger after the label, visible only while collapsed (a glanceable summary, e.g. applied settings) and hidden when open; it truncates with an ellipsis. `divider` adds a bottom border to separate stacked accordions. The trigger also lost its border-radius and uses a more compact inline padding. Added a `Subtext` story.
- **IconButton `sm` size** — a 24×24px target (the WCAG 2.2 AA minimum target size) with a 16px icon, for dense toolbars. React + Pure classes, types, stories, and the a1-web configurator.
- **Slider `bubbleLabel`** — an alternate label for the value bubble (visual only; `aria-valuetext` is unchanged). A node is used as-is; a function receives the current value and the active detent. When omitted, the bubble keeps its current content. Useful for spelling a size out in the bubble (e.g. "Small") while the detent under the track stays "SM" — the a1-web size/spacing sliders use this. Added `Bubble label (long size names)` and `Bubble stays within the track at the ends` stories.
- **Slider `variant="subtle"`** — shows the selection (fill, thumb, active detent) in neutrals instead of the action colour. Added a `Subtle variant` story and a configurator control; used for the Section Content width slider.
- **Slider `size` + visible `label`** — `size` (`"compact" | "default" | "comfortable"`) mirrors the field family so a Slider sits naturally beside form fields, scaling the label, detent labels, track, and thumb. `label` now renders a **visible field label** above the control (associated via `htmlFor`, still the accessible name); use `aria-label`/`aria-labelledby` for an invisible name. Track heights increased (compact / default / comfortable = `--base-spacing-6` / `8` / `12`). Added a `Sizes` story and configurator controls.
- **Section `borderSides`** — control which sides the border is drawn on. `"all"` (default) keeps all four; pass an array like `["top", "bottom"]` for a partial border (an empty array draws none). Requires `borderSize`; implemented with per-side `border-width` CSS variables. Added a `Border sides` story and a1-web configurator controls (an "All" button + per-side toggles).
- **Toolbar `swatch`** — `ToolbarToggle` / `ToolbarButton` and `ToolbarGroup` options accept a `swatch` (any CSS color) that renders a small bordered colour chip inside the tool (the border stops a light swatch from bleeding into the bar). Used in the a1-web Section Surface control to preview the surface colours.
- **`semantic.font.size.body.3xs`** (0.5rem) — a new smallest body type step (`base.font.size.scale.25`).
- **Toolbar** — new compact container for grouped editing controls (think a text-editor toolbar, or the component configurator), denser than a ChoiceGroup (which is retained for full-size selectors). Compositional: `Toolbar` (`role="toolbar"`) + `ToolbarToggle` (on/off, e.g. bold), `ToolbarButton` (action), `ToolbarGroup` (single-select button group with radio semantics + roving-tabindex arrow nav; set `columns` for a grid like a 3×3 crop picker; icon-only or `showLabels`), `ToolbarMenu` (a button that opens a dropdown `Menu` of choices — e.g. a text-size t-shirt-size picker, or a list-type none/bulleted/numbered/checklist picker; caret + `aria-haspopup`/`aria-expanded`, active item marked), and `ToolbarDivider` between tools. Subtle surface, clearly highlighted selection, and an exported standard `TOOLBAR_NONE_ICON` (`block`) auto-applied to "none" options. Optional `label` renders a compact caption above the bar (matches the ChoiceGroup compact label); optional `overlay` lifts the bar onto a floating, elevated surface for a toolbar that hovers over page content (the consumer positions it); optional `fullWidth` stretches the bar to fill its container with the tools growing to share the width (default is `fit-content`). The bar gains a border in the accessible theme and under OS high-contrast (`prefers-contrast: more` / `forced-colors`). One size for now; React only.
- **Toolbar overflow** — the bar now wraps its tools onto new rows instead of overflowing its container (caps to `max-inline-size: 100%`; non-grid groups wrap their own buttons). No horizontal scrolling.
- **Toolbar responsive labels** — `showLabel` (`ToolbarToggle` / `ToolbarButton` / `ToolbarMenu`) and `showLabels` (`ToolbarGroup`) now accept a responsive `{ xs?, sm?, md?, lg?, xl? }` object as well as a boolean, so a tool can show its label at wide breakpoints and collapse to icon-only when space is tight (cascades xs → xl). When a label can be hidden at any breakpoint the tool keeps an `aria-label`, so its accessible name stays stable. New `ToolbarShowLabel` type; `Responsive labels` Storybook story.
- **Menu** — the selected/active `MenuItem` now uses the same highlight as a selected TreeMenu item: a solid action-background fill with action-foreground text/icon (and hover/pressed/focus action states), replacing the previous left-border + tinted-surface treatment.
- **Slider** — new range-input component with optional **detents** (snap stops with optional labels — or an **icon** instead of the label, e.g. alignment icons — e.g. None / XS / SM / MD / LG), continuous (`min`/`max`/`step`) or detent mode, and a value bubble that follows the thumb and flips above/below to stay in the viewport (`showValue`, `valuePosition`, `formatValue`). Built on a native `<input type="range">`, so keyboard (arrows, Home/End, Page Up/Down), focus, touch, and form semantics work out of the box; the current value is announced via `aria-valuetext`. CSS-variable architecture (`--a1-slider-*`) over existing tokens. Storybook stories + a1-web configurator. One size for now; React only.
- **Figure `cropRect`** — a freeform, non-destructive crop. Pass `cropRect={{ x, y, width, height }}` (fractions 0–1 of the natural image) to show just that sub-rectangle; it's rendered with a CSS clipping wrapper (the image is never modified) and takes precedence over `aspectRatio`/`crop`. The a1-web configurator gained an interactive in-preview crop editor (draw a freeform rectangle, dim outside, drag edges/corners, constrain to a standard ratio via a floating overlay Toolbar) that produces this metadata. Added a `FreeformCrop` story. (React only so far — not yet replicated in Pure.)
- **Figure aspect ratios** — added more standard fixed ratios: `4:3`, `3:2`, `2:3`, `3:4`, `9:16`, `21:9` (alongside `16:9` and `1:1`). React + Pure classes, types, Storybook control, and the a1-web configurator.
- **Figure size scale + align + radius** — the Figure width scale is now `3xs` / `2xs` / `xs` / `sm` / `md` / `lg` / `xl` / `xxl` (5 / 8 / 12 / 20 / 30 / 40 / 50 / 60rem), including center-align overrides. `align` gained `"none"` (now the default — the figure flows normally; `start` / `center` / `end` are explicit alignments). Radius is square by default — the old base used an undefined token that resolved to 0, identical to `radius="none"`, so the duplicate "Default" option was removed from the a1-web Radius control. The a1-web configurator also hides the Crop control unless an `aspectRatio` is set (crop has no effect on a natural-ratio image). Reflected in `Figure.d.ts`, the "Size scale" story, the a1-web configurator, and the editor Figure config bridge.
- **Figure `aspectRatio` + `crop`** — Figure can now lock the image to a fixed aspect ratio (`"16:9"` or `"1:1"`), filling and cropping via `object-fit: cover`. The `crop` prop sets the focal point — `center` (default), `top`, `bottom`, `left`, `right`, `top-left`, `top-right`, `bottom-left`, `bottom-right` — mapped to `object-position`. CSS variable architecture: ratio modifiers set `aspect-ratio`, crop modifiers set `--a1-figure-crop`. Replicated in the Pure package (`.a1-figure-ratio-16-9` / `-1-1`, `.a1-figure-crop-*`), the a1-web configurator, and Storybook ("Aspect ratios" + "Crop points" stories).
- **IconButton `as` / `href`** — IconButton now accepts `as` (default `"button"`). Pass `as="a"` with an `href` to render it as a navigation link while keeping the icon-button styling. When rendered as an anchor, `disabled` maps to `aria-disabled` (the native `disabled` attribute does not apply to anchors). Added a Storybook "As link" story and the `as`/`href` types.

### Changed

- **Button label wrapping** — a long button label now wraps onto multiple lines (centered) and the button grows taller, instead of being clipped to a fixed-height pill. The button keeps its standard target height for a single line via `min-height` (the fixed `height`/`max-height` and `white-space: nowrap` were removed; `overflow-wrap: anywhere` breaks an over-long word).
- **Section block flow when unaligned** — a Section with no `align` now flows as **block** (block children fill the width; natural-width content like a Button or Badge keeps its size) instead of a stretch grid. When a `gap` is set without alignment, the spacing is recreated with margins between direct children; an aligned Section (or `height="hero"`) still uses grid with `justify-items` and grid-gap.
- **Slider value bubble stays within the track** — the floating value bubble is now anchored by progress (left-aligned at the start, centered mid-track, right-aligned at the end) and its caret tracks the thumb, so the bubble no longer spills past the control's edges at the extremes.
- **Card padding 20 → 16px** — `base.space.card.padding` now resolves to `{base.spacing.16}` (1rem) instead of `{base.spacing.20}` (1.25rem), so `--component-card-padding` is 16px for consistency with the core spacing step. Rebuilt token + html-css outputs.
- **Toolbar surface** — the bar's default background is now `--semantic-color-surface-raised` (was `surface-panel`), so it reads clearly on panel-coloured surfaces like the configurator/editor side panels.
- **Toolbar selected state** — a selected radio-group item (`aria-checked`) no longer shows a hover/active change, since it can't be deselected (clicking it does nothing). Toggles (`aria-pressed`), which can be turned off, keep their hover feedback.
- **IconButton `lg` icon** — the large icon button's icon is now 32px (was an undersized 20px), so it reads correctly at the 3.5rem target.
- **Toolbar `label` size** — the optional caption above a Toolbar is now two type steps smaller (`--semantic-font-size-body-3xs`, a new 0.5rem token below the compact form-label size).

### Fixed

- **Toolbar stretched to full width in flex columns** — a labelled `<Toolbar label>` placed in a column flex container (e.g. a `Stack` with the default `align-items: stretch`, as in the component configurators) was forced to full width instead of `fit-content`. The `.a1-toolbar-field` wrapper now uses `align-items: flex-start`, so the bar keeps its natural width (a `fullWidth` bar still fills, since it sets its own `inline-size: 100%`).
- **Menu positioning inside transformed ancestors** — a `Menu` whose anchor sits inside an element with a CSS `transform`/`filter` (which becomes the containing block for the menu's `position: fixed`) was misaligned — e.g. a `ToolbarMenu` opened inside an `overlay` `Toolbar`. The menu now measures where it actually landed and corrects by the containing-block offset so it stays anchored to the viewport.
- **Prop forwarding** — `Banner`, `MessageBadge`, `MessageEmptyState`, `Pagination`, `TopHeader`, `BottomDrawer`, and `Accordion` now spread `...rest` (and merge `className`) onto their root element. They previously dropped unknown props, which broke consumers that rely on passing through DOM attributes / event handlers (e.g. the a1-web Editor's click-to-select).

See `ai/components.md` (Maintenance log) for the full per-component history.
