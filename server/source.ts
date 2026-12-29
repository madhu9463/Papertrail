import { existsSync, readFileSync } from 'node:fs'
import { parseOrders } from './import'

// Keep the previous demo database separate, including its history.
export const demo = !existsSync('orders.json')
export const source = demo ? 'data/demo-orders.json' : 'orders.json'
export const databaseUrl = demo ? 'file:./papertrail.db' : 'file:./orders.db'

export function loadOrders() {
  const json = readFileSync(source, 'utf8').replace(/^\uFEFF/, '')
  return parseOrders(JSON.parse(json))
}
