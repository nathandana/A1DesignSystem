#!/usr/bin/env node
import { pathToFileURL } from 'node:url'

export const VISIT_RPC_ARGUMENTS = [
  'p_session_id', 'p_ip_address', 'p_page', 'p_path', 'p_user_id', 'p_user_email', 'p_end', 'p_visitor_context',
]
export const VISIT_CONTEXT_MIGRATION = 'apps/a1-web/supabase/migrations/20260801_a1_site_visit_context.sql'

export function visitSchemaProblems(schema) {
  const rpc = schema.paths?.['/rpc/a1_record_site_visit']?.post
  const argumentsSchema = rpc?.parameters?.find((parameter) => parameter.in === 'body')?.schema
  const args = argumentsSchema?.properties ?? {}
  const problems = VISIT_RPC_ARGUMENTS.filter((name) => !(name in args)).map((name) => `Missing RPC argument: ${name}`)
  if (!schema.definitions?.a1_site_visit_audit?.properties?.visitor_context) {
    problems.push('Missing column: a1_site_visit_audit.visitor_context')
  }
  return problems
}

export async function checkSupabase({ url, key, fetchImpl = fetch }) {
  if (!url || !key) throw new Error('Set SUPABASE_URL (or VITE_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY.')
  const response = await fetchImpl(`${url.replace(/\/$/, '')}/rest/v1/`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) throw new Error(`Supabase schema inspection failed (HTTP ${response.status}).`)
  const problems = visitSchemaProblems(await response.json())
  if (problems.length) throw new Error(`${problems.join('\n')}\nApply ${VISIT_CONTEXT_MIGRATION}, then rerun this check.`)
  return 'Supabase visit analytics schema is ready.'
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(await checkSupabase({
      url: process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
      key: process.env.SUPABASE_SERVICE_ROLE_KEY,
    }))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
