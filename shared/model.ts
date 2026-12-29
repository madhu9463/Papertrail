export const services = {
  POLICE_CERT: { name: 'Police certificate', days: 10 },
  APOSTILLE: { name: 'Apostille', days: 7 },
  FINGERPRINT: { name: 'Fingerprinting', days: 3 }
} as const
export type Service = keyof typeof services

export const stages = ['RECEIVED', 'DOCUMENTS_CHECKED', 'SUBMITTED', 'ISSUED', 'DELIVERED'] as const
export type Step = typeof stages[number]
export type Stage = Step | 'ON_HOLD'
export const stageNames: Record<Stage, string> = {
  RECEIVED: 'Received', DOCUMENTS_CHECKED: 'Documents checked', SUBMITTED: 'Submitted',
  ISSUED: 'Issued', DELIVERED: 'Delivered', ON_HOLD: 'On hold'
}
export const statuses = ['Late', 'At risk', 'On track', 'Completed'] as const
export type Status = typeof statuses[number]

export interface Order {
  reference: string
  customerName: string
  email: string | null
  service: Service
  receivedAt: string
  stage: Stage
  stageSince: string | null
  neededBy: string | null
  heldFrom: Step | null
  holdReason: string | null
  version: number
}
export interface Row extends Order {
  dueDate: string
  status: Status
}
export interface Recommendation {
  order: Row
  score: number
  reasons: string[]
}
export interface Dashboard {
  today: string
  orders: Row[]
  priority: Recommendation[]
  demo: boolean
}
export interface Change {
  id: number
  fromStage: Stage
  toStage: Stage
  employee: string
  changedAt: string
  reason: string | null
}
export interface Detail { order: Row; history: Change[] }
export interface Tracking {
  reference: string
  service: Service
  dueDate: string | null
  stage: Stage
  message: string
  step: number | null
}
export type Action = 'advance' | 'hold' | 'resume'
