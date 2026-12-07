import test from 'node:test'
import assert from 'node:assert/strict'
import { handleConfigurePattern } from '../netlify/functions/configure-pattern.mjs'
import { createPatternNode } from '../../../packages/react/src/patterns/patternPolicies.js'

const node = createPatternNode('OverflowMenu', { id: 'menu', props: { label: 'Actions', actions: [] } })
const request = (body = { description: 'Add an edit action', node }, token = 'token') => new Request('https://example.test', { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
const deps = { url: 'https://example.test', serviceKey: 'secret', apiKey: 'secret', createClient: () => ({ auth: { getUser: async () => ({ data: { user: { app_metadata: { role: 'admin' } } } }) } }) }
const output = result => async (_url, options) => {
  const body = JSON.parse(options.body)
  assert.equal(body.model, 'gpt-6-luna')
  assert.equal(body.store, false)
  assert.deepEqual(body.tools, [{ type: 'mcp', server_label: 'a1', server_url: 'https://mcp.a1design.app/mcp', allowed_tools: ['get_pattern', 'get_component'], require_approval: 'never' }])
  assert.equal(JSON.parse(body.input).contract.type, 'OverflowMenu')
  return Response.json({ output: [{ type: 'mcp_call', server_label: 'a1', name: 'get_pattern', arguments: JSON.stringify({ name: 'OverflowMenu' }), output: '{}', error: null }, { content: [{ type: 'output_text', text: JSON.stringify(result) }] }] })
}

test('applies a valid model response and supplies the pattern contract', async () => {
  const updated = { ...node, props: { ...node.props, actions: [{ id: 'edit', label: 'Edit' }] } }
  const response = await handleConfigurePattern(request(), { ...deps, fetch: output({ accepted: true, node: updated }) })
  assert.deepEqual(await response.json(), { accepted: true, node: updated })
})

test('rejects non-admin requests before using credits', async () => {
  const response = await handleConfigurePattern(request(), { ...deps, createClient: () => ({ auth: { getUser: async () => ({ data: { user: { app_metadata: { role: 'user' } } } }) } }), fetch: () => assert.fail('provider called') })
  assert.equal(response.status, 403)
})

test('returns incompatibility without changing the node', async () => {
  const response = await handleConfigurePattern(request(), { ...deps, fetch: output({ accepted: false, reason: 'Unsupported behavior' }) })
  assert.deepEqual(await response.json(), { accepted: false, reason: 'Unsupported behavior' })
})

test('rejects changed identity and invalid pattern output', async () => {
  for (const changed of [{ ...node, id: 'other' }, { ...node, props: { actions: [{ id: 'x' }] } }]) {
    const response = await handleConfigurePattern(request(), { ...deps, fetch: output({ accepted: true, node: changed }) })
    assert.equal(response.status, 502)
  }
})


test('fails closed if the A1 MCP lookup is missing, fails or names another pattern', async () => {
  for (const call of [null, { type: 'mcp_call', server_label: 'a1', name: 'get_pattern', arguments: '{"name":"OverflowMenu"}', error: 'unavailable' }, { type: 'mcp_call', server_label: 'a1', name: 'get_pattern', arguments: '{"name":"PageTitle"}', output: '{}' }]) {
    const fetch = async () => Response.json({ output: [call, { content: [{ type: 'output_text', text: JSON.stringify({ accepted: true, node }) }] }].filter(Boolean) })
    const response = await handleConfigurePattern(request(), { ...deps, fetch })
    assert.equal(response.status, 502)
  }
})
