import React, { useState } from 'react'
import { Button, ChoiceGroup, Code, Dialog, Heading, Inset, Paragraph, SelectField, Stack, Toolbar, ToolbarGroup } from '@gtivr4/a1-design-system-react'
import { templateViewportSize as viewportSize } from '../template-categories/template-preview.js'
import { ExperimentLayout } from '../ExperimentLayout.jsx'
import { ResponsivePreviewFrame, VIEWPORT_PRESETS } from '../../../a1-web/src/pages/components/detail/ResponsivePreviewFrame.jsx'
import { PageTemplate, PAGE_LAYOUTS, pageLayoutDefaults, columnProportions } from './PageTemplate.jsx'
import { templateSnippet } from './template-snippet.js'
import { SectionSizeControl } from '../../../a1-web/src/configurator/SectionSizeControl.jsx'

const deviceNames = { xs: 'Phone', sm: 'Landscape phone', md: 'Tablet', lg: 'Laptop', xl: 'Desktop' }
const layoutIcons = { single: 'crop_portrait', two: 'vertical_split', three: 'view_column', left: 'dock_to_left', right: 'dock_to_right' }

// Fragment URLs in an about:blank preview resolve against the host URL.
// Keep sample navigation inside the preview; exported templates use native links.
function followPreviewAnchor(event) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const link = event.target.closest('a[href^="#"]')
  const target = link?.ownerDocument.getElementById(link.getAttribute('href').slice(1))
  if (!target) return
  event.preventDefault()
  target.scrollIntoView()
  target.focus({ preventScroll: true })
}

export function PageLayoutsExperiment({ experiment, onOpenSettings }) {
  const [template, setTemplate] = useState(pageLayoutDefaults.layout)
  const [gap, setGap] = useState(pageLayoutDefaults.gap)
  const [contentWidth, setContentWidth] = useState(pageLayoutDefaults.contentWidth)
  const [columnContent, setColumnContent] = useState(pageLayoutDefaults.columnContent)
  const [proportionsByLayout, setProportionsByLayout] = useState({})
  const [viewport, setViewport] = useState('lg')
  const [showCode, setShowCode] = useState(false)
  const selected = PAGE_LAYOUTS.find(item => item.value === template)
  const proportions = proportionsByLayout[template] ?? selected.defaultProportions ?? null
  const configurationValues = { layout: template, gap, contentWidth, proportions, columnContent }
  const snippet = templateSnippet(configurationValues)
  const configuration = <Inset space={16}><Stack gap={24}>
    <Stack gap="sm"><Heading as="h2" size="md">{selected.label}</Heading><Paragraph size="sm" color="muted">{selected.description}</Paragraph></Stack>
    <ChoiceGroup label="Page layout" name="page-layout" columns={2} size="compact" hideIndicator value={template} onChange={setTemplate}
      options={PAGE_LAYOUTS.map(({ value, label }) => ({ value, label, icon: layoutIcons[value] }))} />
    <Toolbar label="Viewport"><ToolbarGroup aria-label="Viewport" value={viewport} onChange={setViewport}
      options={VIEWPORT_PRESETS.filter(preset => deviceNames[preset.value]).map(preset => ({ value: preset.value, label: deviceNames[preset.value], icon: preset.icon }))} /></Toolbar>
    <Stack gap={12}>
      <Heading as="h2" size="sm">Section properties</Heading>
      <SectionSizeControl property="gap" value={gap} onChange={setGap} />
      <SectionSizeControl property="contentWidth" value={contentWidth === 'full' ? '' : contentWidth} onChange={value => setContentWidth(value || 'full')} />
    </Stack>
    {selected.count > 1 && <SelectField label="Column proportions" size="compact" value={proportions}
      hint={selected.count === 3 ? 'Left to right on large screens. Medium screens use 2 equal columns; small screens stack.' : 'Left to right. Small screens stack into one column.'}
      onChange={event => {
        const value = event.target.value
        setProportionsByLayout(previous => ({ ...previous, [template]: value }))
      }}>
      {columnProportions(selected.count).map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
    </SelectField>}
    <Stack gap={12}>
      <Heading as="h2" size="sm">Column content</Heading>
      {Array.from({ length: selected.count }, (_, index) => <SelectField key={index} label={`Column ${index + 1} content`} size="compact"
        hint={selected.aside === index ? 'Sidebar' : undefined} value={columnContent[index]}
        onChange={event => setColumnContent(previous => previous.map((value, position) => position === index ? event.target.value : value))}>
        <option value="article">Example article</option>
        <option value="cards">Cards</option>
      </SelectField>)}
    </Stack>
    <Button variant="secondary" icon="code" aria-haspopup="dialog" onClick={() => setShowCode(true)}>Show code</Button>
  </Stack></Inset>

  return <ExperimentLayout experiment={experiment} onOpenSettings={onOpenSettings} configuration={configuration}>
    <ResponsivePreviewFrame {...viewportSize(viewport)}><div onClick={followPreviewAnchor}><PageTemplate {...configurationValues} /></div></ResponsivePreviewFrame>
    <Dialog open={showCode} onClose={() => setShowCode(false)} title={`${selected.label} code`} size="xl">
      <Stack gap={12}>
        <Paragraph size="sm" color="muted">Layout structure using A1 components. Comments mark where your content belongs.</Paragraph>
        <Code variant="block" copyCode wrapping>{snippet}</Code>
      </Stack>
    </Dialog>
  </ExperimentLayout>
}
