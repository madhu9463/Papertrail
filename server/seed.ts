import { execFileSync } from 'node:child_process'
import { db } from './db'
import { databaseUrl, demo, loadOrders, source } from './source'

async function seed() {
  // Validate the entire input before opening or changing a database.
  const orders = loadOrders()
  execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], {
    env: { ...process.env, PAPERTRAIL_DB: databaseUrl }, stdio: 'inherit'
  })
  const current = await db.order.findMany({
    select: { reference: true, demo: true, receivedAt: true, service: true, email: true }
  })
  if (current.length) {
    // Never reset stages on restart, or silently use an unrelated dataset.
    const original = new Map(orders.map(order => [order.reference, order]))
    const matches = current.length === orders.length && current.every(row => {
      const input = original.get(row.reference)
      return input && row.demo === demo && row.receivedAt === input.receivedAt &&
        row.service === input.service && row.email === input.email
    })
    if (!matches) throw new Error('Different dataset. Back up the database before importing a new file.')
    console.log('Using existing orders and history; seed skipped.')
    return
  }
  await db.order.createMany({ data: orders.map(order => ({ ...order, demo })) })
  console.log('Imported ' + orders.length + ' orders from ' + source)
}
seed().catch(error => {
  console.error(source + ': ' + error.message)
  process.exitCode = 1
}).finally(() => db.$disconnect())
