import type { Dashboard, Detail, Tracking, Action } from '../shared/model'

async function request<T>(path: string, body?: object): Promise<T> {
  const response = await fetch('/api/' + path, body ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  } : {})
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Request failed.')
  }
  return response.status === 204 ? undefined as T : response.json()
}

const orderPath = (reference: string) => 'orders/' + encodeURIComponent(reference)
export const api = {
  dashboard: () => request<Dashboard>('orders'),
  detail: (reference: string) => request<Detail>(orderPath(reference)),
  change: (reference: string, data: { action: Action; version: number; employee: string; reason?: string }) =>
    request<void>(orderPath(reference) + '/actions', data),
  track: (reference: string, email: string) => request<Tracking>('track', { reference, email })
}

export const message = (error: unknown) => error instanceof Error ? error.message : 'Could not reach the server.'
export const date = (value: string, long = false) => new Date(value).toLocaleDateString('en-GB', {
  day: 'numeric', month: long ? 'long' : 'short', year: 'numeric', timeZone: 'UTC'
})
