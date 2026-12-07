import { supabase } from '../lib/supabase.js'

const USER_ADMIN_ENDPOINT = '/.netlify/functions/user-admin'

async function userAdminRequest(method, body, query) {
  const { data, error: sessionError } = supabase ? await supabase.auth.getSession() : { data: null, error: null }
  if (sessionError || (!data?.session?.access_token && supabase)) {
    throw new Error('Your session is no longer valid. Sign in again.')
  }

  const search = query ? new URLSearchParams(query).toString() : ''
  const endpoint = search ? `${USER_ADMIN_ENDPOINT}?${search}` : USER_ADMIN_ENDPOINT
  const response = await fetch(endpoint, {
    method,
    headers: {
      ...(data?.session?.access_token ? { authorization: `Bearer ${data.session.access_token}` } : {}),
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(result.error ?? 'User administration failed.')
  }
  return result
}

export function listSkills() {
  return userAdminRequest('GET', undefined, { resource: 'skills' })
}

export function listManagedUsers() {
  return userAdminRequest('GET')
}

export function getManagedUserProfile(userId) {
  return userAdminRequest('GET', undefined, { userId })
}

export function listVisitAnalytics() {
  return userAdminRequest('GET', undefined, { resource: 'visits' })
}

export function getVisitAnalyticsDetails(sessionId) {
  return userAdminRequest('GET', undefined, { resource: 'visits', sessionId })
}

export function inviteManagedUser(email, role) {
  return userAdminRequest('POST', { email, role })
}

export function updateManagedUserRole(userId, role) {
  return userAdminRequest('PATCH', { userId, role })
}

export function deleteManagedUser(userId, confirmEmail) {
  return userAdminRequest('DELETE', { userId, confirmEmail })
}
