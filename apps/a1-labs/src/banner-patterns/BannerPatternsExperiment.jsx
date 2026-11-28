import React, { useState } from 'react'
import { Accordion, BackgroundBanner, Button, ChoiceGroup, Heading, Inset, Paragraph, SplitBanner, Stack, Switch, TextField, TextareaField, Toolbar, ToolbarGroup } from '@gtivr4/a1-design-system-react'
import { BannerPagePreview } from './BannerPagePreview.jsx'
import { BannerVariant, bannerVariations } from './BannerVariants.jsx'
import { ExperimentLayout } from '../ExperimentLayout.jsx'
import { ResponsivePreviewFrame, VIEWPORT_PRESETS, viewportSize } from '../../../a1-web/src/pages/components/detail/ResponsivePreviewFrame.jsx'
import { Controls as SectionControls, getDefaultConfig as getSectionDefaults } from '../../../a1-web/src/pages/components/detail/section.jsx'
import { resolveSrc } from '../../../a1-web/src/lib/imageLibrary.ts'
import { resolveLabel } from '../../../a1-web/src/labels/systemLabels.js'
import labels from '../../../../system/labels/banner-patterns.json'
import image from '../../../../examples/portfolio/img/YosemiteTunnel.jpg'

const t = key => resolveLabel(labels, 'en', `bannerPatterns.${key}`)
const defaultLayouts = {
  split: [{ value: 'split', label: t('splitBanner') }],
  background: [{ value: 'background', label: t('backgroundBanner') }],
  editorial: [],
  features: [],
}
function layoutsFor(group) {
  return [...defaultLayouts[group], ...bannerVariations
    .filter(variant => group === 'background' ? variant.type.startsWith('background') : variant.type === group)
    .map(variant => ({ value: variant.id, label: t(variant.label) }))]
}
const devices = { xs: 'Phone', sm: 'Landscape phone', md: 'Tablet', lg: 'Laptop', xl: 'Desktop' }


function sectionDefaults(layout) {
  const variant = bannerVariations.find(item => item.id === layout)
  const backgroundImage = layout === 'background' ? image : variant?.type?.startsWith('background') ? variant.image : ''
  const surfaces = { 'editorial-split': 'page', 'editorial-image': 'accent', 'editorial-gallery': 'panel', 'editorial-offset': 'page', 'editorial-quote': 'panel' }
  return { ...getSectionDefaults(), padding: { xs: 'md', lg: 'lg' }, contentWidth: 'xl', height: 'hero', gap: '',
    surface: backgroundImage ? '' : surfaces[layout] || variant?.surface || 'panel',
    backgroundImage, backgroundOverlay: backgroundImage ? 'darken' : '', backgroundOverlayStrength: 'lg', inverse: !!backgroundImage }
}

function sectionPropsFromConfig(config) {
  const backgroundImage = config.backgroundImage ? resolveSrc(config.backgroundImage) : undefined
  const dark = backgroundImage && config.backgroundOverlay === 'darken'
  const light = backgroundImage && config.backgroundOverlay === 'lighten'
  return {
    as: config.as, padding: config.padding, surface: config.surface || undefined, gap: config.gap || undefined,
    contentWidth: config.contentWidth || undefined, height: config.height || undefined, align: config.align || undefined,
    gradient: config.gradient || undefined, gradientPosition: config.gradientPosition,
    backgroundImage, backgroundFit: config.backgroundFit, backgroundPosition: config.backgroundPosition,
    backgroundOverlay: config.backgroundOverlay || undefined, backgroundOverlayStrength: config.backgroundOverlayStrength,
    inverse: config.inverse, borderSize: config.borderSize || undefined, borderStyle: config.borderStyle,
    borderVariant: config.borderVariant, borderSides: config.borderSides, radius: config.radius,
    style: dark ? { backgroundColor: 'var(--component-section-background-overlay-darken)', '--semantic-color-text-default': 'var(--base-color-neutral-0)' }
      : light ? { '--semantic-color-text-default': 'var(--base-color-neutral-900)' }
        : !backgroundImage && !config.surface && config.inverse ? { backgroundColor: 'var(--semantic-color-surface-page)' } : undefined,
  }
}

// Labs supplies sample content; both studies use the formal compositions.
export function BannerStudy({ layout, title, description, showEyebrow, actionCount, showContent, contentAlign, sectionProps }) {
  const actions = actionCount === 'none' ? null : <>{actionCount === 'two' && <Button as="a" href="https://a1design.app" variant="secondary">{t('learn')}</Button>}<Button as="a" href="https://a1design.app">{t('explore')}</Button></>
  const common = { title, description, eyebrow: showEyebrow ? t('sampleEyebrow') : undefined, imageSrc: image, headingAs: 'h2', contentAlign, sectionProps, actions, children: showContent ? <Paragraph>{t('sampleContent')}</Paragraph> : undefined, className: 'a1-banner-patterns-study' }
  const variant = bannerVariations.find(item => item.id === layout)
  if (variant) return <BannerVariant variant={variant} title={title} description={description} eyebrow={common.eyebrow} actions={actions} contentAlign={contentAlign} sectionProps={sectionProps} supporting={t('sampleContent')} featureLabels={[t('featureDesign'), t('featureBuild'), t('featureScale')]}>{common.children}</BannerVariant>
  return layout === 'split'
    ? <SplitBanner {...common} imagePosition={contentAlign === 'right' ? 'left' : 'right'} />
    : <BackgroundBanner {...common} />
}

export function BillboardPatternsExperiment({ experiment, onOpenSettings }) {
  const layouts = layoutsFor(experiment.billboardGroup)
  const [layout, setLayout] = useState(layouts[0].value)
  const [sections, setSections] = useState({})
  const section = sections[layout] || sectionDefaults(layout)
  const setSection = update => setSections(previous => {
    const current = previous[layout] || sectionDefaults(layout)
    return { ...previous, [layout]: typeof update === 'function' ? update(current) : update }
  })
  const [contentAlign, setContentAlign] = useState('left')
  const [viewport, setViewport] = useState('lg')
  const [title, setTitle] = useState(t('sampleTitle'))
  const [description, setDescription] = useState(t('sampleDescription'))
  const [showEyebrow, setShowEyebrow] = useState(true)
  const [actionCount, setActionCount] = useState('two')
  const [showContent, setShowContent] = useState(false)
  const configuration = <Inset space={16}><Stack gap={24}>
    <Toolbar label={t('viewport')}><ToolbarGroup aria-label={t('viewport')} value={viewport} onChange={setViewport}
      options={VIEWPORT_PRESETS.filter(preset => devices[preset.value]).map(preset => ({ value: preset.value, label: devices[preset.value], icon: preset.icon }))} /></Toolbar>
    <ChoiceGroup label={t('layout')} name="billboard-layout" columns={2} size="compact" value={layout} onChange={setLayout} options={layouts} />
    <Toolbar label={t('contentAlign')}><ToolbarGroup aria-label={t('contentAlign')} value={contentAlign} onChange={setContentAlign}
      options={['left', 'center', 'right'].map(value => ({ value, label: t(value), icon: `format_align_${value}` }))} /></Toolbar>
    <TextField label={t('headline')} value={title} onChange={event => setTitle(event.target.value)} />
    <TextareaField label={t('description')} value={description} rows={3} onChange={event => setDescription(event.target.value)} />
    <Switch label={t('showEyebrow')} checked={showEyebrow} onChange={setShowEyebrow} />
    <Switch label={t('showContent')} checked={showContent} onChange={setShowContent} />
    <ChoiceGroup label={t('actions')} name="banner-pattern-actions" columns={1} size="compact" value={actionCount} onChange={setActionCount} options={[{ value: 'none', label: t('none') }, { value: 'one', label: t('primary') }, { value: 'two', label: t('twoActions') }]} />
    <Accordion label={t('sectionProperties')} size="sm" divider><SectionControls config={section} setConfig={setSection} /></Accordion>
    <Stack gap={8}>
      <Heading as="h2" size="sm">{t('contract')}</Heading>
      {bannerVariations.some(item => item.id === layout)
        ? <Paragraph size="sm">{t('experimentalContract')}</Paragraph>
        : <><Paragraph size="sm">{t('locked')}</Paragraph><Paragraph size="sm">{t('configurable')}</Paragraph><Paragraph size="sm">{t('open')}</Paragraph></>}
    </Stack>
  </Stack></Inset>
  return <ExperimentLayout experiment={experiment} onOpenSettings={onOpenSettings} configuration={configuration}>
    <ResponsivePreviewFrame {...viewportSize(viewport)}>
      <BannerPagePreview label={t('preview')}><BannerStudy layout={layout} title={title || t('sampleTitle')} description={description} showEyebrow={showEyebrow} actionCount={actionCount} showContent={showContent} contentAlign={contentAlign} sectionProps={sectionPropsFromConfig(section)} /></BannerPagePreview>
    </ResponsivePreviewFrame>
  </ExperimentLayout>
}
