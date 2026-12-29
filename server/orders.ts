import type { PrismaClient, Order as StoredOrder } from '@prisma/client'
import type { Order, Detail, Dashboard } from '../shared/model'
import { TODAY } from './config'
import { withDeadline } from './dates'
import { prioritize } from './priority'
import { readAction, transition, RuleError } from './transitions'

export function asOrder(row: StoredOrder): Order {
  const { demo, heldFrom, ...order } = row
  return { ...order, heldFrom: heldFrom === 'DELIVERED' || heldFrom === 'ON_HOLD' ? null : heldFrom }
}

export async function dashboard(db: PrismaClient): Promise<Dashboard> {
  const rows = await db.order.findMany({ orderBy: { reference: 'asc' } })
  const orders = rows.map(row => withDeadline(asOrder(row)))
  return { today: TODAY, demo: rows.some(row => row.demo), orders, priority: prioritize(orders) }
}

export async function details(db: PrismaClient, reference: string): Promise<Detail> {
  const row = await db.order.findUnique({
    where: { reference }, include: { history: { orderBy: { id: 'desc' } } }
  })
  if (!row) throw new RuleError('Order not found.', 404)
  const { history, ...order } = row
  return { order: withDeadline(asOrder(order)),
    history: history.map(change => ({ ...change, changedAt: change.changedAt.toISOString() })) }
}

export async function updateOrder(db: PrismaClient, reference: string, body: Record<string, unknown>) {
  const input = readAction(body)
  const row = await db.order.findUnique({ where: { reference } })
  if (!row) throw new RuleError('Order not found.', 404)
  const next = transition(asOrder(row), input)
  // A single nested Prisma write is transactional. The version guard prevents a stale
  // browser tab from advancing a second time or recording a misleading history entry.
  await db.order.update({
    where: { reference, version: input.version },
    data: { ...next, history: { create: {
      employee: input.employee, fromStage: row.stage, toStage: next.stage,
      reason: input.reason
    } } }
  })
}
