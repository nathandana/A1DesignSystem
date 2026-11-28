import { createElement } from 'react'
import { Banner } from '@gtivr4/a1-design-system-react'
import { getPatternManifest } from '../../../../../../packages/react/src/patterns/patternPolicies.js'
import { validatePatterns, formatPatternDiagnostics } from '../../../../../../packages/react/src/patterns/patternValidation.js'
import * as generic from './generic.jsx'
import * as heading from './heading.jsx'
import * as paragraph from './paragraph.jsx'
import * as blockquote from './blockquote.jsx'
import * as code from './code.jsx'
import * as customBlock from './custom-block.jsx'
import * as divider from './divider.jsx'
import * as inline from './inline.jsx'
import * as link from './link.jsx'
import * as breadcrumb from './breadcrumb.jsx'
import * as buttonContainer from './button-container.jsx'
import * as calendar from './calendar.jsx'
import * as canvas from './canvas.jsx'
import * as node from './node.jsx'
import * as card from './card.jsx'
import * as list from './list.jsx'
import * as sideNav from './side-nav.jsx'
import * as topHeader from './top-header.jsx'
import * as bottomDrawer from './bottom-drawer.jsx'
import * as bottomSheet from './bottom-sheet.jsx'
import * as tabs from './tabs.jsx'
import * as pageNav from './page-nav.jsx'
import * as button from './button.jsx'
import * as splitButton from './split-button.jsx'
import * as actionTile from './action-tile.jsx'
import * as chip from './chip.jsx'
import * as iconButton from './icon-button.jsx'
import * as switchControl from './switch.jsx'
import * as segmentedControl from './segmented-control.jsx'
import * as slider from './slider.jsx'
import * as toolbar from './toolbar.jsx'
import * as stickyActions from './sticky-actions.jsx'
import * as textField from './text-field.jsx'
import * as searchField from './search-field.jsx'
import * as numberField from './number-field.jsx'
import * as dateField from './date-field.jsx'
import * as timeField from './time-field.jsx'
import * as phoneField from './phone-field.jsx'
import * as zipField from './zip-field.jsx'
import * as creditCardField from './credit-card-field.jsx'
import * as textarea from './textarea.jsx'
import * as select from './select.jsx'
import * as autocomplete from './autocomplete.jsx'
import * as checkboxGroup from './checkbox-group.jsx'
import * as radioGroup from './radio-group.jsx'
import * as choiceGroup from './choice-group.jsx'
import * as fieldset from './fieldset.jsx'
import * as fieldRow from './field-row.jsx'
import * as inlineEditable from './inline-editable.jsx'
import * as banner from './banner.jsx'
import * as badge from './badge.jsx'
import * as notification from './notification.jsx'
import * as snackbar from './snackbar.jsx'
import * as emptyState from './empty-state.jsx'
import * as statusBar from './status-bar.jsx'
import * as stat from './stat.jsx'
import * as stickyNote from './sticky-note.jsx'
import * as verificationDialog from './verification-dialog.jsx'
import * as overflowMenu from './overflow-menu.jsx'
import * as navigationTree from './navigation-tree.jsx'
import * as overviewCard from './overview-card.jsx'
import { splitBanner, backgroundBanner } from './hero-banner.jsx'
import * as pageTitle from './page-title.jsx'
import * as circularProgress from './circular-progress.jsx'
import * as stepTracker from './step-tracker.jsx'
import * as definitionList from './definition-list.jsx'
import * as section from './section.jsx'
import * as sectionSeparator from './section-separator.jsx'
import * as stack from './stack.jsx'
import * as treeMenu from './tree-menu.jsx'
import * as contextMenu from './context-menu.jsx'
import * as tooltip from './tooltip.jsx'
import * as cluster from './cluster.jsx'
import * as grid from './grid.jsx'
import * as gridItem from './grid-item.jsx'
import * as bleed from './bleed.jsx'
import * as inset from './inset.jsx'
import * as spacer from './spacer.jsx'
import * as pageLayout from './page-layout.jsx'
import * as figure from './figure.jsx'
import * as dialog from './dialog.jsx'
import * as overlay from './overlay.jsx'
import * as menu from './menu.jsx'
import * as dataTable from './data-table.jsx'
import * as chart from './chart.jsx'
import * as pagination from './pagination.jsx'
import * as icon from './icon.jsx'
import * as avatar from './avatar.jsx'
import * as accordion from './accordion.jsx'
import componentExamples from '../componentExamples.json'

// Registry of per-component detail modules. A component only needs an entry when
// it requires bespoke preview, controls, snippet, or default config. Anything
// not provided by a module falls back to the generic implementation.
const REGISTRY = {
  heading,
  paragraph,
  blockquote,
  code,
  'custom-block': customBlock,
  divider,
  inline,
  link,
  breadcrumb,
  'button-container': buttonContainer,
  calendar,
  canvas,
  node,
  card,
  list,
  'side-nav': sideNav,
  'top-header': topHeader,
  'bottom-drawer': bottomDrawer,
  'bottom-sheet': bottomSheet,
  tabs,
  'page-nav': pageNav,
  'navigation-tree': navigationTree,
  'overview-card': overviewCard,
  'split-banner': splitBanner,
  'background-banner': backgroundBanner,
  'overflow-menu': overflowMenu,
  'verification-dialog': verificationDialog,
  'page-title': pageTitle,
  button,
  'split-button': splitButton,
  'action-tile': actionTile,
  chip,
  'icon-button': iconButton,
  switch: switchControl,
  'segmented-control': segmentedControl,
  slider,
  toolbar,
  'sticky-actions': stickyActions,
  'text-field': textField,
  'search-field': searchField,
  'number-field': numberField,
  'date-field': dateField,
  'time-field': timeField,
  'phone-field': phoneField,
  'zip-field': zipField,
  'credit-card-field': creditCardField,
  textarea,
  select,
  autocomplete,
  'checkbox-group': checkboxGroup,
  'radio-group': radioGroup,
  'choice-group': choiceGroup,
  fieldset,
  'field-row': fieldRow,
  'inline-editable': inlineEditable,
  banner,
  badge,
  notification,
  snackbar,
  'empty-state': emptyState,
  'status-bar': statusBar,
  stat,
  'sticky-note': stickyNote,
  'circular-progress': circularProgress,
  'step-tracker': stepTracker,
  'definition-list': definitionList,
  section,
  'section-separator': sectionSeparator,
  stack,
  'tree-menu': treeMenu,
  'context-menu': contextMenu,
  tooltip,
  cluster,
  grid,
  'grid-item': gridItem,
  bleed,
  inset,
  spacer,
  'page-layout': pageLayout,
  figure,
  dialog,
  overlay,
  menu,
  'data-table': dataTable,
  'line-chart': chart.lineChartDetail,
  'bar-chart': chart.barChartDetail,
  'area-chart': chart.areaChartDetail,
  'composed-chart': chart.composedChartDetail,
  'pie-chart': chart.pieChartDetail,
  'scatter-chart': chart.scatterChartDetail,
  'radar-chart': chart.radarChartDetail,
  'radial-bar-chart': chart.radialBarChartDetail,
  'funnel-chart': chart.funnelChartDetail,
  'treemap-chart': chart.treemapChartDetail,
  'sankey-chart': chart.sankeyChartDetail,
  'sunburst-chart': chart.sunburstChartDetail,
  pagination,
  icon,
  avatar,
  accordion,
}

const patternAdapterCache = new WeakMap()
function patternAdapters(specific) {
  if (patternAdapterCache.has(specific)) return patternAdapterCache.get(specific)
  const rejected = config => config?.rejectedPatternNode
  const errorPreview = config => createElement(Banner, { status: 'error', title: 'Pattern needs attention' }, formatPatternDiagnostics(validatePatterns(rejected(config)).diagnostics))
  const adapters = {
    Preview: props => rejected(props.config) ? errorPreview(props.config) : createElement(specific.Preview, props),
    Controls: props => rejected(props.config) ? errorPreview(props.config) : createElement(specific.Controls, props),
    Snippet: props => rejected(props.config) ? errorPreview(props.config) : createElement(specific.Snippet, props),
    toJson: config => rejected(config) ? { node: rejected(config), note: null } : specific.toJson(config),
    fromJson: node => validatePatterns(node).valid ? specific.fromJson(node) : { ...specific.getDefaultConfig(), rejectedPatternNode: node },
  }
  patternAdapterCache.set(specific, adapters)
  return adapters
}

export function getDetailModule(componentId) {
  const specific = REGISTRY[componentId] ?? {}
  const formal = !!getPatternManifest(specific.jsonType)
  const adapters = formal ? patternAdapters(specific) : specific
  return {
    getDefaultConfig: specific.getDefaultConfig ?? generic.getDefaultConfig,
    Preview: adapters.Preview ?? generic.Preview,
    Controls: adapters.Controls ?? generic.Controls,
    Snippet: adapters.Snippet ?? generic.Snippet,
    // When true, the preview owns its own surface/height and is rendered without
    // the wrapping Section. The Display tab hides the Section-related controls.
    bareDisplay: specific.bareDisplay ?? false,
    // A pattern's editable areas (`{ id, label, hint }[]`): outlined in the
    // preview, with a show/hide toggle in the display toolbar.
    editableAreas: specific.editableAreas ?? null,
    // Platforms the component can be viewed/coded as (React / Native / Pure).
    // Present only on modules that opt in; drives the page's "View as" toolbar.
    viewAsModes: specific.viewAsModes ?? null,
    // Lightweight JSON-backed preconfigured examples/sticker sheets. Selecting
    // one applies its config to the same live configurator state.
    examples: specific.examples ?? componentExamples[componentId] ?? [],
    // Page-definition JSON contract (A1-1651). Modules that export jsonType +
    // toJson + fromJson get the Code | JSON format toggle with copy/import on
    // their configurator snippet.
    jsonType: specific.jsonType ?? null,
    toJson: adapters.toJson ?? null,
    fromJson: adapters.fromJson ?? null,
    acceptsJsonChildren: specific.acceptsJsonChildren === true,
  }
}
