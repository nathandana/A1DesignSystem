import test from 'node:test'
import assert from 'node:assert/strict'
import labels from '../../../system/labels/banner-patterns.json' with { type: 'json' }

test('banner labels provide every supported locale', () => {
  for (const [key, value] of Object.entries(labels.label.bannerPatterns)) {
    assert.ok(value.$description && value.$value, key)
    for (const locale of ['es', 'fr', 'de', 'pt', 'ja', 'zh', 'ar']) {
      assert.ok(value.locale?.[locale], `${key}: ${locale}`)
    }
  }
})
