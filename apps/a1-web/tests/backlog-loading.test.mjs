import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import test from 'node:test'

const supabaseModule = 'data:text/javascript,export const supabase = {}'
registerHooks({ resolve(specifier, context, next) {
  if (context.parentURL?.endsWith('/supabaseBackend.ts')) {
    if (specifier === '../../lib/supabase.js') return { url: supabaseModule, shortCircuit: true }
    if (specifier === './types') return next(new URL('./types.ts', context.parentURL).href, context)
  }
  return next(specifier, context)
} })
const { supabase } = await import(supabaseModule)
const { createSupabaseBackend } = await import('../src/services/backlog/supabaseBackend.ts')

function mockItems(rows, failAt = -1) {
  const requests = []
  supabase.from = (table) => {
    assert.equal(table, 'backlog_items')
    const request = { before: Infinity }
    requests.push(request)
    const query = {
      select() { return query },
      order(field, options) { assert.equal(field, 'number'); assert.equal(options.ascending, false); return query },
      limit(size) { request.size = size; return query },
      lt(field, value) { assert.equal(field, 'number'); request.before = value; return query },
      then(resolve) {
        if (requests.length === failAt) return Promise.resolve({ error: { code: '57014', message: 'statement timeout' }, status: 500 }).then(resolve)
        const data = rows.filter((row) => row.number < request.before).sort((a, b) => b.number - a.number).slice(0, request.size)
        // A new ticket arriving between pages must not shift the next page.
        rows.push({ id: `incoming-${requests.length}`, number: 2000 + requests.length })
        return Promise.resolve({ data, error: null, status: 200 }).then(resolve)
      },
    }
    return query
  }
  return requests
}

test('reads beyond the PostgREST row cap without offsets or duplicates during inserts', async () => {
  const rows = Array.from({ length: 1205 }, (_, i) => ({ id: `ticket-${i + 1}`, number: i + 1, type: 'feature' }))
  const requests = mockItems(rows)
  const items = await createSupabaseBackend(() => null).listItems()
  assert.deepEqual(items.map((item) => item.number), Array.from({ length: 1205 }, (_, i) => 1205 - i))
  assert.equal(requests.length, 13)
  assert.ok(requests.every((request) => request.size === 100))
  assert.equal(requests[1].before, 1106)
})

test('a timeout on any page rejects the entire read with operation and cursor diagnostics', async () => {
  for (const failAt of [1, 2]) {
    mockItems(Array.from({ length: 150 }, (_, i) => ({ id: `ticket-${i}`, number: i + 1 })), failAt)
    await assert.rejects(createSupabaseBackend(() => null).listItems(), (error) => {
      assert.equal(error.code, '57014')
      assert.equal(error.status, 500)
      assert.equal(error.operation, 'backlog_items.list')
      assert.equal(error.before, failAt === 1 ? null : 51)
      return true
    })
  }
})

test('a successful empty backlog is distinct from a failed read', async () => {
  mockItems([])
  assert.deepEqual(await createSupabaseBackend(() => null).listItems(), [])
})
