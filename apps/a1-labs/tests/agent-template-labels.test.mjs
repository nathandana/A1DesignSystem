import test from 'node:test'
import assert from 'node:assert/strict'
import labels from '../../../system/labels/template-agent.json' with { type: 'json' }

test('agent template labels include descriptions and all supported translations', () => {
  for (const [key, item] of Object.entries(labels.label.agentTemplate)) {
    assert.ok(item.$value && item.$description, key)
    for (const locale of ['es', 'fr', 'de', 'pt', 'ja', 'zh', 'ar']) assert.ok(item.locale?.[locale], `${key}: ${locale}`)
  }
})
