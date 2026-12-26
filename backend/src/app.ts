import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import type { HealthResponse } from '@acredit/shared/health'
import { handleError, notFound, requestLog, type LogEntry } from './middlewares/http.ts'
export function createApp(
  origins: string[],
  write: (entry: LogEntry) => void = (entry) => console.info(JSON.stringify(entry)),
) {
  const app = express()
  app.disable('x-powered-by')
  app.use(
    requestLog(write),
    helmet(),
    cors({
      origin: origins,
      methods: ['GET'],
      allowedHeaders: ['Content-Type'],
      preflightContinue: true,
    }),
    rateLimit({
      windowMs: 60_000,
      limit: 120,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'RATE_LIMITED' },
    }),
  )
  app.options('/api/v1/health', (_req, res) => res.sendStatus(204))
  app.use(express.json({ limit: '32kb', inflate: false }))
  app.get('/api/v1/health', (_req, res) => {
    res.json({ status: 'ok' } satisfies HealthResponse)
  })
  app.use(notFound, handleError)
  return app
}
