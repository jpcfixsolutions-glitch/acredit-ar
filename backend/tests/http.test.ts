import { once } from 'node:events'
import { it, expect, vi } from 'vitest'
import request from 'supertest'
import express from 'express'
import { createApp } from '../src/app.ts'
import { environment } from '../src/config/environment.ts'
import { handleError } from '../src/middlewares/http.ts'
const write = vi.fn()
const app = createApp(['http://localhost:5173'], write)
it('reports liveness without runtime information', async () => {
  const res = await request(app)
    .get('/api/v1/health')
    .set('Origin', 'http://localhost:5173')
    .expect(200, { status: 'ok' })
  expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173')
  expect(res.headers['x-content-type-options']).toBe('nosniff')
  expect(res.headers['x-powered-by']).toBeUndefined()
  expect(res.headers['x-request-id']).toBeTruthy()
  expect(res.headers.ratelimit).toBeTruthy()
})
it('denies unlisted origins and masks private URLs and headers', async () => {
  const res = await request(app)
    .get('/sensitive?token=sensitive')
    .set('Authorization', 'Bearer sensitive')
    .set('Origin', 'https://example.invalid')
    .expect(404, { error: 'NOT_FOUND' })
  expect(res.headers['access-control-allow-origin']).toBeUndefined()
  expect(JSON.stringify(write.mock.calls)).not.toContain('sensitive')
})
it('rejects malformed and oversized payloads', async () => {
  await request(app)
    .post('/')
    .type('json')
    .send('{"sensitive":')
    .expect(400, { error: 'INVALID_JSON' })
  await request(app)
    .post('/')
    .send({ text: 'a'.repeat(33000) })
    .expect(413, { error: 'BODY_TOO_LARGE' })
  await request(app)
    .post('/')
    .type('json')
    .set('Content-Encoding', 'gzip')
    .send('{}')
    .expect(415, { error: 'UNSUPPORTED_ENCODING' })
  expect(JSON.stringify(write.mock.calls)).not.toContain('sensitive')
})
it('counts preflight requests against the same limit without exposing cookies', async () => {
  const origin = 'http://localhost:5173'
  const server = createApp([origin], vi.fn()).listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const agent = request(server)
    const path = '/api/v1/health'
    const first = await agent
      .options(path)
      .set('Origin', origin)
      .set('Access-Control-Request-Method', 'GET')
      .expect(204)
    expect(first.headers['access-control-allow-methods']).toBe('GET')
    expect(first.headers['access-control-allow-credentials']).toBeUndefined()
    // Un solo servidor para las 119 consultas restantes antes de agotar la ventana.
    for (let batch = 0; batch < 7; batch++)
      await Promise.all(Array.from({ length: 17 }, () => agent.get(path).expect(200)))
    const res = await agent
      .options(path)
      .set('Origin', origin)
      .expect(429, { error: 'RATE_LIMITED' })
    expect(res.headers['access-control-allow-origin']).toBe(origin)
    expect(res.headers['cache-control']).toBe('no-store')
    expect(Number(res.headers['retry-after'])).toBeGreaterThan(0)
  } finally {
    await server[Symbol.asyncDispose]()
  }
})
it('conceals internal errors', async () => {
  const broken = express()
    .get('/', () => {
      throw Error('sensitive')
    })
    .use(handleError)
  await request(broken).get('/').expect(500, { error: 'INTERNAL_ERROR' })
})
it('validates ports and exact origins without echoing input', () => {
  expect(environment({}).PORT).toBe(3000)
  for (const value of [
    { PORT: '0' },
    { FRONTEND_URL: 'null' },
    { FRONTEND_URL: 'https://user@example.invalid' },
    { FRONTEND_URL: 'ftp://example.invalid' },
    { FRONTEND_URL: 'https://example.org/private' },
    { NODE_ENV: 'production' },
  ])
    expect(() => environment(value)).toThrow(/^Configuración inválida/)
})
