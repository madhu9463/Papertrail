import { stages, type Order, type Step, type Tracking } from '../shared/model'
import { withDeadline } from './dates'

const descriptions = {
  RECEIVED: 'We’ve received your order. Our next step is to check your documents.',
  DOCUMENTS_CHECKED: 'We’ve checked your documents and will submit your request next.',
  SUBMITTED: 'Your request has been submitted. We’re waiting for it to be processed.',
  ISSUED: 'Your document is ready. We’re arranging delivery.',
  DELIVERED: 'Your order has been delivered.',
  ON_HOLD: 'Your order is paused. Please contact our team to find out what’s needed.'
}

// Only these explicitly selected fields may leave the customer endpoint.
export function publicStatus(order: Order): Tracking {
  const { reference, service, stage, dueDate } = withDeadline(order)
  const step: Step | null = stage === 'ON_HOLD' ? order.heldFrom : stage
  return { reference, service, stage, dueDate, message: descriptions[stage],
    step: step ? stages.indexOf(step) + 1 : null }
}
