import { type Recommendation, type Row } from '../shared/model'
import { addWorkingDays } from './dates'
import { TODAY } from './config'

const points = { late: 50, atRisk: 20, customer: 30, waiting: 10 }

export function prioritize(orders: Row[], today = TODAY): Recommendation[] {
  const cutoff = addWorkingDays(today, 2)
  const candidates: Recommendation[] = []
  for (const order of orders) {
    if (order.stage === 'DELIVERED' || order.stage === 'ON_HOLD') continue
    const reasons: string[] = []
    let score = 0
    if (order.status === 'Late') {
      score += points.late
      reasons.push('Past service deadline')
    } else if (order.status === 'At risk') {
      score += points.atRisk
      reasons.push(order.dueDate === today ? 'Due today' : 'Due within 2 working days')
    }
    if (order.neededBy && order.neededBy <= cutoff) {
      score += points.customer
      reasons.push(order.neededBy < today ? 'Customer deadline passed' : 'Customer needs it soon')
    }
    if (order.stageSince && addWorkingDays(order.stageSince, 3) <= today) {
      score += points.waiting
      reasons.push('In this stage for 3+ working days')
    }
    if (!reasons.length) reasons.push('Next available by due date')
    candidates.push({ order, score, reasons })
  }
  return candidates.sort((a, b) => b.score - a.score ||
    a.order.dueDate.localeCompare(b.order.dueDate) ||
    a.order.reference.localeCompare(b.order.reference)).slice(0, 10)
}
