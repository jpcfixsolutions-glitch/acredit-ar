import { randomUUID } from 'node:crypto'
import type { ErrorRequestHandler, RequestHandler } from 'express'

export type LogEntry = {
  requestId: string
  status: number
  elapsedMs: number
  route: 'health' | 'other'
}
export const requestLog =
  (write: (entry: LogEntry) => void): RequestHandler =>
  (req, res, next) => {
    const requestId = randomUUID()
    const start = performance.now()
    res.set({ 'X-Request-Id': requestId, 'Cache-Control': 'no-store' })
    res.once('finish', () =>
      write({
        requestId,
        status: res.statusCode,
        elapsedMs: Math.round(performance.now() - start),
        route: req.path === '/api/v1/health' ? 'health' : 'other',
      }),
    )
    next()
  }
export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'NOT_FOUND' })
}
export const handleError: ErrorRequestHandler = (err: unknown, _req, res, next) => {
  if (res.headersSent) return next(err)
  const type = err && typeof err === 'object' && 'type' in err ? err.type : null
  if (type === 'request.aborted' || type === 'request.size.invalid')
    return res.status(400).json({ error: 'INVALID_REQUEST' })
  if (type === 'entity.parse.failed') return res.status(400).json({ error: 'INVALID_JSON' })
  if (type === 'entity.too.large') return res.status(413).json({ error: 'BODY_TOO_LARGE' })
  if (type === 'encoding.unsupported' || type === 'charset.unsupported')
    return res.status(415).json({ error: 'UNSUPPORTED_ENCODING' })
  return res.status(500).json({ error: 'INTERNAL_ERROR' })
}
