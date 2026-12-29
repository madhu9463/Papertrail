import { describe, expect, it } from 'vitest'
import { parseOrders } from '../server/import'
import { withDeadline } from '../server/dates'
import { prioritize } from '../server/priority'
import { readAction, transition } from '../server/transitions'
import { publicStatus } from '../server/tracking'
import sample from '../orders.json'

const rows = parseOrders(sample).map(order => withDeadline(order))
const order = (ref: string) => rows.find(row => row.reference === ref)!

describe('Supplied orders as of 11 January 2027', () => {
  it('keeps both Priya Nair orders, trims email and accepts the source stage code', () => {
    expect(rows).toHaveLength(12)
    expect(rows.filter(o => o.customerName === 'Priya Nair').map(o => o.reference))
      .toEqual(['PT-1007', 'PT-1008'])
    expect(order('PT-1003').email).toBe('mei.tanaka@example.com')
    expect(order('PT-1002').stage).toBe('DOCUMENTS_CHECKED')
  })

  it('puts the old hold back in Documents checked without inventing a reason', () => {
    const held = order('PT-1009')
    expect(held).toMatchObject({ stage: 'ON_HOLD', holdReason: null, heldFrom: 'DOCUMENTS_CHECKED' })
    const next = transition(held, readAction({ action: 'resume', version: 0, employee: 'Sam' }))
    expect(next).toMatchObject({ stage: 'DOCUMENTS_CHECKED', heldFrom: null, holdReason: null })
  })

  it.each([
    ['PT-1001', '2027-01-07', 'Late'],
    ['PT-1002', '2027-01-11', 'At risk'],
    ['PT-1003', '2027-01-12', 'At risk'],
    ['PT-1004', '2027-01-18', 'On track'],
    ['PT-1005', '2026-12-30', 'Completed'],
    ['PT-1006', '2027-01-15', 'On track'],
    ['PT-1007', '2027-01-13', 'At risk'],
    ['PT-1008', '2027-01-13', 'At risk'],
    ['PT-1009', '2027-01-06', 'Late'],
    ['PT-1010', '2027-01-08', 'Late'],
    ['PT-1011', '2027-01-22', 'On track'],
    ['PT-1012', '2027-01-08', 'Late']
  ])('checks %s against the working-day calendar', (ref, dueDate, status) => {
    expect(order(ref)).toMatchObject({ dueDate, status })
  })

  it('ranks nine workable orders with stable ties and no held or delivered entries', () => {
    expect(prioritize(rows).map(({ order, score }) => [order.reference, score])).toEqual([
      ['PT-1001', 60], ['PT-1012', 60], ['PT-1002', 60], ['PT-1010', 50],
      ['PT-1007', 50], ['PT-1008', 50], ['PT-1003', 20], ['PT-1006', 0], ['PT-1011', 0]
    ])
  })

  it('shows a delay, not a past promise, and keeps internal details out of tracking', () => {
    const delayed = publicStatus(order('PT-1001'))
    expect(delayed.dueDate).toBeNull()
    expect(delayed.message).toContain('delay')
    expect(publicStatus(order('PT-1002')).dueDate).toBe('2027-01-11')
    expect(publicStatus(order('PT-1005')).dueDate).toBeNull()
    const held = publicStatus(order('PT-1004'))
    expect(held.dueDate).toBeNull()
    expect(JSON.stringify(held)).not.toMatch(/passport|unreadable|lucas|email|reason|history/i)
  })
})
