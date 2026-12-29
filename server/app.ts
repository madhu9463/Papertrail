import express, { type ErrorRequestHandler } from 'express'
import { Prisma, type PrismaClient } from '@prisma/client'
import { dashboard, details, updateOrder, asOrder } from './orders'
import { RuleError } from './transitions'
import { publicStatus } from './tracking'

export function createApp(db: PrismaClient) {
  const app = express()
  app.disable('x-powered-by')
  app.use('/api', express.json({ limit: '8kb' }), (_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  app.get('/api/orders', async (_req, res) => {
    res.json(await dashboard(db))
  })
  app.get('/api/orders/:reference', async (req, res) => {
    res.json(await details(db, req.params.reference))
  })
  app.post('/api/orders/:reference/actions', async (req, res) => {
    await updateOrder(db, req.params.reference, req.body)
    res.status(204).end()
  })
  app.post('/api/track', async (req, res) => {
    const { reference, email } = req.body ?? {}
    const noMatch = () => new RuleError('No matching order. Check the reference and email.', 404)
    if (typeof reference !== 'string' || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.\S+$/.test(email.trim())) {
      throw noMatch()
    }
    const row = await db.order.findFirst({
      where: { reference: reference.trim().toUpperCase(), email: email.trim().toLowerCase() }
    })
    if (!row) throw noMatch()
    res.json(publicStatus(asOrder(row)))
  })
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Unknown endpoint.' }))

  const errors: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof RuleError) res.status(err.status).json({ error: err.message })
    else if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      res.status(409).json({ error: 'The order was updated elsewhere. Reopen it and retry.' })
    } else if (err.status === 400 || err.status === 413) {
      res.status(err.status).json({ error: 'Invalid or oversized JSON request.' })
    } else {
      console.error(err)
      res.status(500).json({ error: 'Unable to process the request.' })
    }
  }
  app.use(errors)
  return app
}
