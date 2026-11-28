import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Button, ChoiceGroup, Code, Heading, Inset, NumberField, Paragraph, SegmentedControl, Stack, Toolbar, ToolbarGroup } from '@gtivr4/a1-design-system-react'
import { ExperimentLayout } from '../ExperimentLayout.jsx'
import { ResponsivePreviewFrame, VIEWPORT_PRESETS, viewportSize } from '../../../a1-web/src/pages/components/detail/ResponsivePreviewFrame.jsx'
import { templates } from './TemplateExamples.jsx'
import { ProductShowcase } from './ProductShowcase.jsx'
import { serviceTemplates } from './ServiceTemplates.jsx'
import { TemplateSectionVariation } from './TemplateSection.jsx'
import { CatalogTemplate } from './CatalogTemplates.jsx'
import { AgentTemplate, useAgentTemplateState } from './AgentTemplate.jsx'
import { NavigationTemplate } from './NavigationTemplate.jsx'
import { MAX_WIDTH, MIN_WIDTH, TemplateCanvas } from './TemplateCanvas.jsx'
import { templatePageJson } from './templatePageJson.js'
import { catalogTemplates } from './catalogTemplates.js'
import { resolveLabel } from '../../../a1-web/src/labels/systemLabels.js'
import labels from '../../../../system/labels/template-variations.json'
import breakpoints from '../../../../system/tokens/breakpoint.json'

const t = key => resolveLabel(labels, 'en', `templateVariations.${key}`)
const PREVIEW_SETTINGS_KEY = 'a1-labs-template-preview'

function readPreviewSettings() {
  const defaults = { viewport: 'lg', previewMode: 'device', canvasWidth: viewportSize('lg').width }
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(PREVIEW_SETTINGS_KEY))
    if (!saved || typeof saved !== 'object') return defaults
    const viewport = VIEWPORT_PRESETS.some(preset => preset.width && preset.value === saved.viewport) ? saved.viewport : defaults.viewport
    const previewMode = ['device', 'canvas'].includes(saved.previewMode) ? saved.previewMode : defaults.previewMode
    const canvasWidth = Number.isInteger(saved.canvasWidth) && saved.canvasWidth >= MIN_WIDTH && saved.canvasWidth <= MAX_WIDTH
      ? saved.canvasWidth : viewportSize(viewport).width
    return { viewport, previewMode, canvasWidth }
  } catch { return defaults }
}

export function TemplatesExperiment({ experiment, onOpenSettings }) {
  const [settings, setSettings] = useState(readPreviewSettings)
  const settingsRef = useRef(settings)
  const { viewport, previewMode, canvasWidth } = settings
  const [variation, setVariation] = useState('alternating')
  const [draftWidth, setDraftWidth] = useState(() => String(canvasWidth))
  const [showJson, setShowJson] = useState(false)
  const [navigationSelection, setNavigationSelection] = useState('docs-overview')
  const [configurationDetent, setConfigurationDetent] = useState(0)
  useEffect(() => {
    if (showJson && window.matchMedia(`(max-width: ${breakpoints.breakpoint.sm.max.$value})`).matches) document.getElementById('template-page-json')?.focus()
  }, [showJson])
  const pageJson = useMemo(() => JSON.stringify(templatePageJson(experiment, variation), null, 2), [experiment, variation])
  const [propertyType, setPropertyType] = useState('all')
  const agent = useAgentTemplateState()
  const demoState = { propertyType, setPropertyType, agent, navigationSelection, setNavigationSelection }
  const catalogEntry = catalogTemplates.find(entry => entry.slug === experiment.template)
  const Template = experiment.template === 'navigation' ? NavigationTemplate : experiment.template === 'dayline' ? AgentTemplate : experiment.template === 'showcase' ? ProductShowcase : templates[experiment.template] ?? serviceTemplates[experiment.template] ?? CatalogTemplate
  const navigateWithinPreview = event => {
    const link = event.target.closest('a[href^="#"]')
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const target = link.ownerDocument.getElementById(link.getAttribute('href').slice(1))
    if (!target) return
    event.preventDefault()
    target.scrollIntoView()
  }
  function updateSettings(patch) {
    const next = { ...settingsRef.current, ...patch }
    settingsRef.current = next
    setSettings(next)
    try { window.sessionStorage.setItem(PREVIEW_SETTINGS_KEY, JSON.stringify(next)) } catch { /* Keep working when storage is unavailable. */ }
  }
  function changeViewport(value) {
    const width = viewportSize(value).width
    updateSettings({ viewport: value, canvasWidth: width })
    setDraftWidth(String(width))
  }
  function commitWidth() {
    const value = Number(draftWidth)
    const next = Number.isFinite(value) && draftWidth.trim() ? Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(value))) : canvasWidth
    setDraftWidth(String(next))
    updateSettings({ canvasWidth: next })
  }
  const configuration = <Inset space={16}><Stack gap={24}>
    <SegmentedControl aria-label={t('previewMode')} value={previewMode} onChange={value => updateSettings({ previewMode: value })} options={[{ value: 'device', label: t('devicePreview') }, { value: 'canvas', label: t('fullPage') }]} />
    <Toolbar label="Viewport"><ToolbarGroup aria-label="Viewport" value={viewport} onChange={changeViewport}
      options={VIEWPORT_PRESETS.filter(preset => preset.value !== 'fit').map(preset => ({ value: preset.value, label: preset.label, icon: preset.icon }))} /></Toolbar>
    {previewMode === 'canvas' && <Stack gap={12}>
      <NumberField label={t('width')} unit="px" size="compact" min={MIN_WIDTH} max={MAX_WIDTH} step={1} value={draftWidth} onChange={event => setDraftWidth(event.target.value)} onBlur={commitWidth} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur() } }} />
      <Paragraph size="sm" color="muted">{t('canvasHelp')}</Paragraph>
    </Stack>}
    {experiment.template !== 'navigation' && <ChoiceGroup label={t('label')} name="template-section-variation" columns={1} size="compact" value={variation} onChange={setVariation} options={[{ value: 'alternating', label: t('alternating') }, { value: 'outlined', label: t('outlined') }, { value: 'contrast', label: t('contrast') }]} />}
    <Button variant="secondary" icon="code" aria-expanded={showJson} aria-controls={showJson ? 'template-page-json' : undefined} onClick={() => { setShowJson(!showJson); setConfigurationDetent(0) }}>{showJson ? t('hideJson') : t('showJson')}</Button>
  </Stack></Inset>
  const showCanvas = previewMode === 'canvas' && !showJson
  return <ExperimentLayout experiment={experiment} onOpenSettings={onOpenSettings} configuration={configuration} configurationDetent={configurationDetent} onConfigurationDetentChange={setConfigurationDetent} edgeToEdge={showCanvas} contentClassName={showCanvas ? 'a1-template-canvas-stage' : undefined}>
    {showJson && <Stack id="template-page-json" tabIndex={-1} gap={12}><Heading as="h2" size="sm">{t('jsonTitle')}</Heading><Paragraph size="sm" color="muted">{t('jsonHelp')}</Paragraph><Code variant="block" editable readOnly rows={16} aria-label={t('jsonTitle')} copyCode>{pageJson}</Code></Stack>}
    <div hidden={showJson || previewMode !== 'device'}><ResponsivePreviewFrame {...viewportSize(viewport)}><div onClick={navigateWithinPreview}><TemplateSectionVariation.Provider value={variation}><Template entry={catalogEntry} demoState={demoState} /></TemplateSectionVariation.Provider></div></ResponsivePreviewFrame></div>
    {showCanvas && <TemplateCanvas title={experiment.title} width={canvasWidth} viewportHeight={viewportSize(viewport).height} label={t('canvas')}><TemplateSectionVariation.Provider value={variation}><Template entry={catalogEntry} demoState={demoState} /></TemplateSectionVariation.Provider></TemplateCanvas>}
  </ExperimentLayout>
}
