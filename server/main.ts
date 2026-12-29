import express from 'express'
import { resolve } from 'node:path'
import { createApp } from './app'
import { db } from './db'

const app = createApp(db)
if (!process.argv.includes('--dev')) {
  app.use(express.static('dist'))
  app.get('/track', (_req, res) => res.sendFile(resolve('dist/index.html')))
}
const port = Number(process.env.PORT ?? 3000)
app.listen(port, '127.0.0.1', () => console.log('PaperTrail: http://127.0.0.1:' + port))
