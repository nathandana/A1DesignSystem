import React, { useState } from 'react'
import { Button, Code, Dialog, Heading, Inset, Paragraph, Stack, Toolbar, ToolbarGroup } from '@gtivr4/a1-design-system-react'
import { templateViewportSize as viewportSize } from './template-preview.js'
import { ExperimentLayout } from '../ExperimentLayout.jsx'
import { ResponsivePreviewFrame, VIEWPORT_PRESETS } from '../../../a1-web/src/pages/components/detail/ResponsivePreviewFrame.jsx'
import { templateCategories } from './catalog.js'
import { EditorialTemplates } from './EditorialTemplates.jsx'
import { DashboardTemplates } from './DashboardTemplates.jsx'
import { EventTemplates } from './EventTemplates.jsx'
import { LandingTemplates } from './LandingTemplates.jsx'
import { SearchTemplates } from './SearchTemplates.jsx'
import { FormTemplates } from './FormTemplates.jsx'
import { AuthTemplates } from './AuthTemplates.jsx'
import { ApplicationTemplates } from './ApplicationTemplates.jsx'
import { WorkspaceTemplates } from './WorkspaceTemplates.jsx'
import { UtilityTemplates } from './UtilityTemplates.jsx'
import { categoryLayoutSnippet } from './layout-snippets.js'

const renderers = {
  editorial: EditorialTemplates, landing: LandingTemplates, events: EventTemplates, dashboards: DashboardTemplates,
  search: SearchTemplates, forms: FormTemplates,
  authentication: AuthTemplates, application: ApplicationTemplates,
  workspaces: WorkspaceTemplates, utility: UtilityTemplates,
}

function followAnchor(event) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const link = event.target.closest('a[href^="#"]')
  const target = link?.ownerDocument.getElementById(link.getAttribute('href').slice(1))
  if (!target) return
  event.preventDefault()
  const panel = target.closest('.a1-page-layout__main-scroll')
  if (panel && ['auto', 'scroll'].includes(target.ownerDocument.defaultView.getComputedStyle(panel).overflowY)) {
    // scrollIntoView also moves ancestor viewports, including the Labs workspace.
    panel.scrollTo({ top: panel.scrollTop + target.getBoundingClientRect().top - panel.getBoundingClientRect().top })
  } else {
    target.scrollIntoView()
  }
  target.focus({ preventScroll: true })
}

export function TemplateCategoryPage({ experiment, onOpenSettings }) {
  const category = templateCategories.find(item => item.key === experiment.templateGroup)
  const layout = experiment.layout
  const [viewport, setViewport] = useState('lg')
  const [showCode, setShowCode] = useState(false)
  const choice = category.layouts.find(item => item.value === layout)
  const Template = renderers[category.key]
  const snippet = categoryLayoutSnippet(layout)
  const configuration = <Inset space={16}><Stack gap="lg">
    <Stack gap="sm"><Heading as="h2" size="md">{choice.label}</Heading><Paragraph size="sm" color="muted">{choice.description}</Paragraph></Stack>
    <Toolbar label="Preview size"><ToolbarGroup aria-label="Preview size" value={viewport} onChange={setViewport} options={VIEWPORT_PRESETS.filter(item => ['xs', 'sm', 'md', 'lg', 'xl'].includes(item.value))} /></Toolbar>
    <Button variant="secondary" icon="code" aria-haspopup="dialog" onClick={() => setShowCode(true)}>Show code</Button>
  </Stack></Inset>
  return <ExperimentLayout experiment={experiment} onOpenSettings={onOpenSettings} configuration={configuration}>
    <ResponsivePreviewFrame {...viewportSize(viewport)}><div onClick={followAnchor}><Template key={layout} layout={layout} /></div></ResponsivePreviewFrame>
    <Dialog open={showCode} onClose={() => setShowCode(false)} title={`${choice.label} code`} size="xl">
      <Stack gap="md"><Paragraph size="sm" color="muted">Layout structure using A1 components. Comments mark where your content belongs.</Paragraph><Code variant="block" copyCode wrapping>{snippet}</Code></Stack>
    </Dialog>
  </ExperimentLayout>
}
