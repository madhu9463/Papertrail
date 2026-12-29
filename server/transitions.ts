import { stages, type Action, type Order, type Stage } from '../shared/model'
import { TODAY } from './config'

export class RuleError extends Error {
  constructor(message: string, readonly status = 400) { super(message) }
}

export function required(value: unknown, label: string, max = 120) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    throw new RuleError(label + ' must be between 1 and ' + max + ' characters.')
  }
  return value.trim()
}

export function readAction(body: Record<string, unknown>) {
  if (!body || !['advance', 'hold', 'resume'].includes(String(body.action)) ||
      typeof body.action !== 'string' || Object.keys(body).some(k => !['action', 'version', 'employee', 'reason'].includes(k))) {
    throw new RuleError('Use advance, hold or resume. The server chooses the destination.')
  }
  if (typeof body.version !== 'number' || !Number.isSafeInteger(body.version) || body.version < 0) {
    throw new RuleError('Provide the current order version.')
  }
  const action = body.action as Action
  if (action !== 'hold' && body.reason !== undefined) throw new RuleError('Only holds take a reason.')
  return {
    action, version: body.version, employee: required(body.employee, 'Employee name'),
    reason: action === 'hold' ? required(body.reason, 'Hold reason', 500) : null
  }
}

export function transition(order: Order, input: ReturnType<typeof readAction>, today = TODAY) {
  if (order.version !== input.version) throw new RuleError('This order changed. Reopen it and try again.', 409)
  if (order.stage === 'DELIVERED') throw new RuleError('Delivered orders cannot change.', 409)
  let stage: Stage
  if (order.stage === 'ON_HOLD') {
    if (input.action !== 'resume') throw new RuleError('Resume the order first.', 409)
    if (!order.heldFrom) throw new RuleError('The previous stage is unknown. Review the source data.', 409)
    stage = order.heldFrom
  } else {
    if (input.action === 'resume') throw new RuleError('This order is not on hold.', 409)
    stage = input.action === 'hold' ? 'ON_HOLD' : stages[stages.indexOf(order.stage) + 1]
  }
  return {
    stage, stageSince: today, heldFrom: order.stage !== 'ON_HOLD' && stage === 'ON_HOLD' ? order.stage : null,
    holdReason: input.reason, version: order.version + 1
  }
}
