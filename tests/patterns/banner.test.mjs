import test from 'node:test'
import assert from 'node:assert/strict'
import { createPatternNode, getPatternManifest, normalizePatternItems } from '../../packages/react/src/patterns/patternPolicies.js'
import { validatePatterns } from '../../packages/react/src/patterns/patternValidation.js'

test('banner contracts preserve open content and constrain action areas', () => {
  for (const type of ['SplitBanner', 'BackgroundBanner']) {
    const manifest = getPatternManifest(type)
    assert.equal(manifest.propsSchema.properties.sectionProps.type, 'object')
    assert.deepEqual(manifest.areas.map(area => area.id), ['content', 'actions'])
    assert.equal(manifest.areas[0].kind, 'open')
    const node = createPatternNode(type)
    assert.equal(validatePatterns(node).valid, true)
    assert.equal(validatePatterns({ ...node, props: { ...node.props, sectionProps: { height: 'screen', backgroundImage: 'javascript:alert(1)' } } }).valid, false)
    assert.equal(validatePatterns({ ...node, props: { ...node.props, sectionProps: { dangerouslySetInnerHTML: { __html: '<img>' } } } }).valid, false)
    const actions = normalizePatternItems(type, 'actions', [
      { type: 'Button', props: { variant: 'primary' } },
      { type: 'Button', props: { variant: 'secondary' } },
      { type: 'Button', props: { variant: 'primary' } },
    ])
    assert.deepEqual(actions.map(action => action.props.variant), ['secondary', 'secondary', 'primary'])
    const zone = node.children.find(child => child.props.area === 'actions')
    zone.children = Array.from({ length: 5 }, (_, index) => ({ id: `action-${index}`, type: 'Button', props: { variant: 'secondary' }, content: { fallback: 'Action' } }))
    assert.equal(validatePatterns(node).valid, false)
  }
})
