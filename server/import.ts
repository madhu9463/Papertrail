import { services, stages, stageNames, type Order, type Stage, type Service } from '../shared/model'
import { isDate } from './dates'

const key = (s: string) => s.trim().toUpperCase().replace(/[\s-]+/g, '_')

// The source uses DOCS_CHECKED for both current and previous stages.
function stageCode(value: string) {
  const code = key(value)
  return code === 'DOCS_CHECKED' ? 'DOCUMENTS_CHECKED' : code
}

export function parseOrders(input: unknown): Order[] {
  if (!Array.isArray(input) || !input.length) throw new Error('Expected a non-empty array of orders.')
  const seen = new Set<string>()
  return input.map((row, i) => {
    const fail = (message: string): never => { throw new Error('Row ' + (i + 1) + ': ' + message) }
    if (!row || typeof row !== 'object' || Array.isArray(row)) fail('Expected an order object.')
    const field = (...names: string[]) => {
      for (const name of names) {
        const value = row[name]
        if (value == null) continue
        if (typeof value !== 'string') fail(name + ' must be text.')
        if (value.trim()) return value.trim()
      }
      return null
    }
    const date = (...names: string[]) => {
      const value = field(...names)
      if (value && !isDate(value)) fail('Invalid ' + names[0] + '; use YYYY-MM-DD.')
      return value
    }
    const reference = field('reference')?.toUpperCase() ?? fail('Missing reference.')
    if (seen.has(reference)) fail('Duplicate reference: ' + reference)
    seen.add(reference)
    const receivedAt = date('receivedAt', 'receivedOn', 'receivedDate', 'received', 'dateReceived') ?? fail('Missing received date.')
    const serviceKey = key(field('service', 'serviceType') ?? '')
    const service = (Object.keys(services) as Service[]).find(s => s === serviceKey || key(services[s].name) === serviceKey)
    const stageKey = stageCode(field('stage', 'currentStage') ?? '')
    const stage = (Object.keys(stageNames) as Stage[]).find(s => s === stageKey)
    const from = stageCode(field('heldFrom') ?? '')
    const heldFrom = stages.find(s => s === from && s !== 'DELIVERED') ?? null
    const stageSince = date('stageSince')
    if (stageSince && stageSince < receivedAt) console.warn(reference + ': stage date predates receipt; ignoring it.')
    if (stage === 'ON_HOLD' && !heldFrom) console.warn(reference + ': missing or invalid heldFrom. Resume disabled.')
    const email = field('email')?.toLowerCase() ?? null
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) console.warn(reference + ': no usable email; tracking unavailable.')
    return {
      reference, customerName: field('customerName') ?? 'Unknown customer',
      email, service: service ?? fail('Unknown service: ' + serviceKey), receivedAt,
      stage: stage ?? fail('Unknown stage: ' + stageKey),
      stageSince: stageSince && stageSince >= receivedAt ? stageSince : null,
      neededBy: date('neededBy'), heldFrom: stage === 'ON_HOLD' ? heldFrom : null,
      holdReason: stage === 'ON_HOLD' ? field('holdReason', 'reason') : null, version: 0
    }
  })
}
