import { services, type Order, type Row, type Status } from '../shared/model'
import { TODAY } from './config'

// ISO calendar dates are kept in UTC. A local timezone or DST cannot shift the day.
export function isDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
}

function nextWorkingDay(date: Date) {
  do date.setUTCDate(date.getUTCDate() + 1)
  while (date.getUTCDay() === 0 || date.getUTCDay() === 6)
}

export function addWorkingDays(start: string, days: number) {
  const date = new Date(start)
  for (let i = 0; i < days; i++) nextWorkingDay(date)
  return date.toISOString().slice(0, 10)
}

export function classify(order: Pick<Order, 'stage'>, due: string, today = TODAY): Status {
  if (order.stage === 'DELIVERED') return 'Completed'
  if (due < today) return 'Late'
  return due <= addWorkingDays(today, 2) ? 'At risk' : 'On track'
}

export function withDeadline(order: Order, today = TODAY): Row {
  const dueDate = addWorkingDays(order.receivedAt, services[order.service].days)
  return { ...order, dueDate, status: classify(order, dueDate, today) }
}
