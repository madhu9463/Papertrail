import { existsSync, readFileSync } from 'node:fs'
import { db } from './db'
import { parseOrders } from './import'

async function seed() {
  const demo = !existsSync('orders.json')
  const file = demo ? 'data/demo-orders.json' : 'orders.json'
  const orders = parseOrders(JSON.parse(readFileSync(file, 'utf8')))
  const current = await db.order.findFirst()
  if (current) {
    if (current.demo !== demo) {
      throw new Error('Dataset changed. Back up or rename prisma/papertrail.db, then run npm start again.')
    }
    console.log('Using existing orders and history; seed skipped.')
    return
  }
  await db.order.createMany({ data: orders.map(order => ({ ...order, demo })) })
  console.log('Imported ' + orders.length + ' orders from ' + file)
}
seed().catch(error => {
  console.error(error.message)
  process.exitCode = 1
}).finally(() => db.$disconnect())
