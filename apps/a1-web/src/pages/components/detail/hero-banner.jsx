import React from 'react'
import { BackgroundBanner, Code, SplitBanner, Stack, TextField, ChoiceGroup, SelectField } from '@gtivr4/a1-design-system-react'
import { nodeToJsx } from '../../../editor/definitionToJsx.ts'
import { patternConfigNode } from '../../../editor/patternConfig.js'
import { PATTERN_AREAS } from '../../../editor/patternAreas.ts'
import { WithHelp } from './configKit.jsx'
import { useT } from '../../../labels/useT.js'
import { RenderNode } from '../../../editor/pageRenderer.tsx'
import { SlotPlaceholder } from '../../../editor/SlotPlaceholder.jsx'

export function bannerDetail(type) {
  const split = type === 'SplitBanner'
  const Pattern = split ? SplitBanner : BackgroundBanner
  const controlled = ['title', 'eyebrow', 'description', 'imageSrc', 'imageAlt', 'imagePosition', 'contentAlign', 'headingAs']
  const getDefaultConfig = () => ({ title: 'Make room for what matters', eyebrow: '', description: 'Introduce the message and the next step.', imageSrc: '', imageAlt: '', imagePosition: 'right', contentAlign: 'left', headingAs: 'h1' })
  const propsFromConfig = config => Object.fromEntries(controlled.filter(key => config[key] && (split || !['imageAlt', 'imagePosition'].includes(key))).map(key => [key, config[key]]))
  const configFromProps = props => ({ ...getDefaultConfig(), ...props })
  const toJson = config => ({ node: patternConfigNode(type, config, controlled, propsFromConfig(config), {}), note: null })
  const fromJson = node => ({ ...configFromProps(node?.props ?? {}), sourceNode: node })
  function Preview({ config, utilityClass = '', editableAreas = [] }) {
    const slots = config.sourceNode?.children ?? []
    const content = slots.find(slot => slot.props?.area === 'content')
    const actions = slots.find(slot => slot.props?.area === 'actions')
    const area = id => editableAreas.find(item => item.id === id)
    return <Pattern {...propsFromConfig(config)} className={utilityClass || undefined} actions={actions?.children?.map(node => <RenderNode key={node.id} node={node} />) ?? (area('actions') && <SlotPlaceholder {...area('actions')} />)}>
      {content?.children?.length ? <RenderNode node={content} /> : area('content') && <SlotPlaceholder {...area('content')} />}
    </Pattern>
  }
  function Controls({ config, setConfig }) {
    const t = useT()
    const label = key => t(`bannerPatterns.${key}`)
    const set = (key, value) => setConfig(current => ({ ...current, [key]: value }))
    return <Stack gap="md">
      <TextField label={label("title")} size="compact" value={config.title} onChange={e => set('title', e.target.value)} />
      <ChoiceGroup label={label("headingLevel")} columns={3} size="compact" value={config.headingAs} onChange={value => set('headingAs', value)} options={['h1', 'h2', 'h3'].map(value => ({ value, label: value.toUpperCase() }))} />
      <TextField label={label("eyebrow")} size="compact" value={config.eyebrow} onChange={e => set('eyebrow', e.target.value)} />
      <TextField label={label("description")} size="compact" value={config.description} onChange={e => set('description', e.target.value)} />
      <WithHelp helper={label("imageHelp")}><TextField label={label("imageUrl")} size="compact" value={config.imageSrc} onChange={e => set('imageSrc', e.target.value)} /></WithHelp>
      {split && <WithHelp helper={label("altHelp")}><TextField label={label("imageAlt")} size="compact" value={config.imageAlt} onChange={e => set('imageAlt', e.target.value)} /></WithHelp>}
      {split && <ChoiceGroup label={label("imagePosition")} columns={2} size="compact" value={config.imagePosition} onChange={value => set('imagePosition', value)} options={['left', 'right'].map(value => ({ value, label: label(value) }))} />}
      <SelectField label={label("contentAlign")} size="compact" value={config.contentAlign} onChange={event => set('contentAlign', event.target.value)}>{['left', 'center', 'right'].map(value => <option key={value} value={value}>{label(value)}</option>)}</SelectField>
    </Stack>
  }
  function Snippet({ config }) { return <Code variant="block" wrapping copyCode>{nodeToJsx(toJson(config).node)}</Code> }
  return { jsonType: type, bareDisplay: true, acceptsJsonChildren: true, editableAreas: PATTERN_AREAS[type].map(area => ({ id: area.id, label: area.label, hint: area.zone ? area.zone.rules : area.hint, zone: !!area.zone })), getDefaultConfig, configFromProps, propsFromConfig, toJson, fromJson, Preview, Controls, Snippet }
}
export const splitBanner = bannerDetail('SplitBanner')
export const backgroundBanner = bannerDetail('BackgroundBanner')
