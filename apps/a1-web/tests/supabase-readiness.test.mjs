import assert from 'node:assert/strict'
import test from 'node:test'
import { checkSupabase, VISIT_RPC_ARGUMENTS, visitSchemaProblems } from '../scripts/check-supabase.mjs'

function schema() {
  return {
    paths: { '/rpc/a1_record_site_visit': { post: { parameters: [{ in: 'body', schema: { properties: Object.fromEntries(VISIT_RPC_ARGUMENTS.map((name) => [name, {}])) } }] } } },
    definitions: { a1_site_visit_audit: { properties: { visitor_context: {} } } },
  }
}

test('accepts the migrated schema and identifies the observed production drift', () => {
  const current = schema()
  assert.deepEqual(visitSchemaProblems(current), [])
  delete current.paths['/rpc/a1_record_site_visit'].post.parameters[0].schema.properties.p_visitor_context
  delete current.definitions.a1_site_visit_audit.properties.visitor_context
  assert.deepEqual(visitSchemaProblems(current), [
    'Missing RPC argument: p_visitor_context', 'Missing column: a1_site_visit_audit.visitor_context',
  ])
})

test('readiness check only reads metadata and fails with the exact migration path', async () => {
  let calls = 0
  const options = { url: 'https://project.supabase.co/', key: 'secret', fetchImpl: async (url, init) => {
    calls += 1
    assert.equal(url, 'https://project.supabase.co/rest/v1/')
    assert.equal(init.method, undefined)
    return Response.json(schema())
  } }
  assert.match(await checkSupabase(options), /ready/)
  assert.equal(calls, 1)
  options.fetchImpl = async () => Response.json({})
  await assert.rejects(checkSupabase(options), /20260801_a1_site_visit_context.sql/)
  options.fetchImpl = async () => new Response('secret', { status: 401 })
  await assert.rejects(checkSupabase(options), /^Error: Supabase schema inspection failed \(HTTP 401\)\.$/)
})
