import React, { useState } from 'react'
import { ChoiceGroup, Inset, Paragraph, Stack, Toolbar, ToolbarGroup } from '@gtivr4/a1-design-system-react'
import { ExperimentLayout } from '../ExperimentLayout.jsx'
import { ResponsivePreviewFrame, VIEWPORT_PRESETS, viewportSize } from '../../../a1-web/src/pages/components/detail/ResponsivePreviewFrame.jsx'
import { NavigationTemplate } from '../templates/NavigationTemplate.jsx'
import { navLabel as t } from './labels.js'

const modes = ['title', 'title-icon', 'header', 'floating-icon', 'floating', 'bottom', 'edge']
export function DocumentationNavigationExperiment({ experiment, onOpenSettings }) {
  const [mode, setMode] = useState('title')
  const [viewport, setViewport] = useState('xs')
  const [navigationSelection, setNavigationSelection] = useState('docs-overview')
  const configuration = <Inset space={16}><Stack gap={24}>
    <Toolbar label="Viewport"><ToolbarGroup aria-label="Viewport" value={viewport} onChange={setViewport} options={VIEWPORT_PRESETS.filter(item => item.value !== 'fit').map(item => ({ value: item.value, label: item.label, icon: item.icon }))} /></Toolbar>
    <ChoiceGroup label={t('label')} name="documentation-navigation-mode" columns={1} size="compact" value={mode} onChange={setMode} options={modes.map(value => ({ value, label: t(value) }))} />
    <Paragraph size="sm" color="muted">{t('help')}</Paragraph>
  </Stack></Inset>
  return <ExperimentLayout experiment={experiment} onOpenSettings={onOpenSettings} configuration={configuration}>
    <ResponsivePreviewFrame {...viewportSize(viewport)}><NavigationTemplate navigationMode={mode} demoState={{ navigationSelection, setNavigationSelection }} /></ResponsivePreviewFrame>
  </ExperimentLayout>
}
