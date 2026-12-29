import { describe, expect, it } from 'vitest'
import { addWorkingDays, classify, withDeadline } from '../server/dates'
import { prioritize } from '../server/priority'
import { parseOrders } from '../server/import'
import { readAction, transition } from '../server/transitions'
import { stages, type Order } from '../shared/model'
import demo from '../data/demo-orders.json'

const orders = parseOrders(demo)
const first = orders[0]
describe('Working days and status', () => {
  it.each([
    ['2027-01-08', 3, '2027-01-13'], ['2027-01-09', 3, '2027-01-13'],
    ['2027-01-10', 3, '2027-01-13'], ['2026-12-31', 1, '2027-01-01'],
    ['2027-01-11', 7, '2027-01-20'], ['2027-01-11', 10, '2027-01-25']
  ] as const)('counts from the next weekday: %s + %i', (date, days, expected) => {
    expect(addWorkingDays(date, days)).toBe(expected)
  })
  it.each([
    ['2027-01-08', 'Late'], ['2027-01-11', 'At risk'], ['2027-01-13', 'At risk'],
    ['2027-01-14', 'On track']
  ])('classifies %s correctly', (date, status) => {
    expect(classify(first, date)).toBe(status)
  })
  it('counts Monday and Tuesday as the next two days on Friday', () => {
    expect(classify(first, '2027-01-12', '2027-01-08')).toBe('At risk')
    expect(classify(first, '2027-01-13', '2027-01-08')).toBe('On track')
  })
  it('never marks delivered orders late, but still flags overdue holds', () => {
    expect(withDeadline(orders[10]).status).toBe('Completed')
    expect(withDeadline(orders[9]).status).toBe('Late')
  })
  it('applies the service-specific targets', () => {
    expect(orders.slice(0, 3).map(o => withDeadline(o).dueDate)).toEqual(['2027-01-07', '2027-01-07', '2027-01-11'])
  })
})

describe('Order transitions', () => {
  const action = readAction({ action: 'advance', employee: 'Kim', version: 0 })
  it.each(stages.slice(0, 4))('moves exactly one step from %s', stage => {
    expect(transition({ ...first, stage }, action).stage).toBe(stages[stages.indexOf(stage) + 1])
  })
  it.each(stages.slice(0, 4))('resumes the same stage after holding %s', stage => {
    const held = transition({ ...first, stage }, { ...action, action: 'hold', reason: 'Review' })
    const resumed = transition({ ...first, ...held }, { ...action, action: 'resume', version: 1 })
    expect(resumed).toMatchObject({ stage, holdReason: null, heldFrom: null })
  })
  it('refuses to guess what to resume', () => {
    expect(() => transition({ ...orders[9], heldFrom: null }, { ...action, action: 'resume' })).toThrow(/unknown/)
  })
})

describe('Import and prioritization', () => {
  it('normalizes mixed case, handles repeated customers and preserves missing dates', () => {
    const [a, b] = parseOrders([{ ...first, reference: ' pt-1 ', email: '  A@EXAMPLE.COM ', stage: 'Documents checked' },
      { ...first, reference: 'pt-2', neededBy: null, stageSince: null }])
    expect(a).toMatchObject({ reference: 'PT-1', email: 'a@example.com', stage: 'DOCUMENTS_CHECKED' })
    expect(b).toMatchObject({ neededBy: null, stageSince: null, customerName: a.customerName })
  })
  it('rejects duplicate references and invalid calendar dates', () => {
    expect(() => parseOrders([first, first])).toThrow(/Duplicate/)
    expect(() => parseOrders([{ ...first, receivedAt: '2027-02-30' }])).toThrow(/Invalid/)
  })
  it('combines deadlines and waiting time instead of ranking on service alone', () => {
    const queue = prioritize(orders.map(o => withDeadline(o)))
    expect(queue[0].order.reference).toBe('DEMO-101')
    expect(queue[0].score).toBe(90)
    expect(queue.every(({ order }) => !['DELIVERED', 'ON_HOLD'].includes(order.stage))).toBe(true)
  })
  it('chooses only ten out of forty and breaks ties consistently', () => {
    const sample: Order[] = Array.from({ length: 40 }, (_, i) => ({ ...first, reference: 'PT-' + (199 - i) }))
    const queue = prioritize(sample.map(o => withDeadline(o)))
    expect(queue).toHaveLength(10)
    expect(queue.map(item => item.order.reference)).toEqual(Array.from({ length: 10 }, (_, i) => 'PT-' + (160 + i)))
  })
})
