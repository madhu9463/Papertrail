import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { PrismaClient } from '@prisma/client'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import request from 'supertest'
import demo from '../data/demo-orders.json'
import { parseOrders } from '../server/import'
import { createApp } from '../server/app'

const directory = mkdtempSync(join(tmpdir(), 'papertrail-'))
const db = new PrismaClient({ datasourceUrl: 'file:' + join(directory, 'test.db') })
const api = request(createApp(db))
const sample = parseOrders(demo)
const ref = 'DEMO-103'
const post = (data: object, reference = ref) => api.post('/api/orders/' + reference + '/actions').send(data)
const update = { action: 'advance', employee: 'Taylor', version: 0 }
const hold = { ...update, action: 'hold', reason: 'Confidential review' }
const lookup = { reference: ref, email: 'meera@example.com' }

beforeAll(async () => {
  const sql = readFileSync('prisma/migrations/20270101_initial/migration.sql', 'utf8')
  for (const statement of sql.split(';')) if (statement.trim()) await db.$executeRawUnsafe(statement)
})
beforeEach(async () => {
  await db.change.deleteMany()
  await db.order.deleteMany()
  await db.order.createMany({ data: sample })
})
afterAll(async () => {
  await db.$disconnect()
  rmSync(directory, { recursive: true, force: true })
})

describe('API validation with real SQLite writes', () => {
  it('rejects invalid requests without making changes or adding history', async () => {
    for (const invalid of [
      { ...update, stage: 'DELIVERED' }, { ...update, action: 'skip' }, { ...update, employee: ' ' },
      { ...hold, reason: '  ' }, { ...hold, reason: undefined }, { ...update, version: undefined }
    ]) await post(invalid).expect(400)
    await post({ ...update, action: 'resume' }).expect(409)
    await post(hold, 'DEMO-111').expect(409)
    await post(update, 'DEMO-111').expect(409)
    await post(update, 'DEMO-105').expect(409)
    await post(hold, 'DEMO-105').expect(409)
    await post(update, 'missing').expect(404)
    expect(await db.change.count()).toBe(0)
    expect(await db.order.findUnique({ where: { reference: ref } })).toMatchObject({ stage: 'RECEIVED', version: 0 })
  })
  it('records the hold and resume exactly once and rejects stale requests', async () => {
    await post(hold).expect(204)
    await post(update).expect(409)
    await post({ ...update, action: 'resume', version: 1 }).expect(204)
    const { body } = await api.get('/api/orders/' + ref).expect(200)
    expect(body.order).toMatchObject({ stage: 'RECEIVED', version: 2, holdReason: null })
    expect(body.history).toHaveLength(2)
    expect(body.history[1]).toMatchObject({ employee: 'Taylor', fromStage: 'RECEIVED', toStage: 'ON_HOLD', reason: hold.reason })
    expect(Date.parse(body.history[1].changedAt)).toBeGreaterThan(0)
  })
  it('does not allow two clients to advance the same version', async () => {
    const results = await Promise.all([post(update), post(update)])
    expect(results.map(r => r.status).sort()).toEqual([204, 409])
    expect(await db.change.count()).toBe(1)
  })
  it('rejects a stale tab even when hold and resume restore the original stage', async () => {
    const { body: before } = await api.get('/api/orders/' + ref).expect(200)
    const stale = { ...update, version: before.order.version, employee: 'Second operator' }
    await post(hold).expect(204)
    await post({ ...update, action: 'resume', version: stale.version + 1 }).expect(204)

    // The stage looks unchanged to the second operator, but two edits have intervened.
    await post(stale).expect(409)
    const { body: after } = await api.get('/api/orders/' + ref).expect(200)
    expect(after.order).toMatchObject({ stage: before.order.stage, version: stale.version + 2 })
    expect(after.history.map((entry: { toStage: string }) => entry.toStage)).toEqual(['RECEIVED', 'ON_HOLD'])
    await post({ ...stale, version: after.order.version }).expect(204)
  })
  it('rolls back the stage if writing the history fails', async () => {
    await db.$executeRawUnsafe('CREATE TRIGGER reject_change BEFORE INSERT ON "Change" BEGIN SELECT RAISE(ABORT, "test"); END')
    try {
      const logger = vi.spyOn(console, 'error').mockImplementation(() => {})
      const result = await post(update)
      logger.mockRestore()
      expect(result.status).toBe(500)
      expect(await db.change.count()).toBe(0)
      expect(await db.order.findUnique({ where: { reference: ref } })).toMatchObject({ stage: 'RECEIVED', version: 0 })
    } finally {
      await db.$executeRawUnsafe('DROP TRIGGER reject_change')
    }
  })
})

describe('Customer tracking', () => {
  it('returns only the public fields even on hold', async () => {
    await post(hold).expect(204)
    const { body } = await api.post('/api/track').send({ reference: ' demo-103 ', email: ' MEERA@example.COM ' }).expect(200)
    expect(Object.keys(body).sort()).toEqual(['dueDate', 'message', 'reference', 'service', 'stage', 'step'])
    expect(body).toMatchObject({ stage: 'ON_HOLD', step: 1, dueDate: null })
    expect(JSON.stringify(body)).not.toMatch(/Taylor|Confidential/)
  })
  it('does not disclose whether a reference exists on a failed lookup', async () => {
    const wrong = await api.post('/api/track').send({ ...lookup, email: 'anika@example.com' }).expect(404)
    const absent = await api.post('/api/track').send({ ...lookup, reference: 'invalid' }).expect(404)
    expect(wrong.body).toEqual(absent.body)
    await api.post('/api/track').send({ reference: ref }).expect(404)
  })
  it('keeps orders for the same customer distinct', async () => {
    const { body } = await api.post('/api/track').send({ reference: 'DEMO-108', email: 'nisha@example.com' }).expect(200)
    expect(body).toMatchObject({ reference: 'DEMO-108', service: 'APOSTILLE' })
  })
})
