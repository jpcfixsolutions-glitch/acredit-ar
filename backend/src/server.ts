import { existsSync } from 'node:fs'
import { environment } from './config/environment.ts'
import { createApp } from './app.ts'
if (import.meta.filename.endsWith('.ts') && existsSync('.env')) process.loadEnvFile('.env')
const { PORT, FRONTEND_URL } = environment(process.env)
const server = createApp(FRONTEND_URL).listen(PORT, '127.0.0.1', (err?: Error) => {
  if (err) {
    const occupied = 'code' in err && err.code === 'EADDRINUSE'
    console.error(JSON.stringify({ event: occupied ? 'port_in_use' : 'listen_failed', port: PORT }))
    process.exitCode = 1
    return
  }
  console.info(JSON.stringify({ event: 'listening', port: PORT }))
})
server.requestTimeout = 15_000
server.headersTimeout = 10_000
function shutdown() {
  const timer = setTimeout(() => server.closeAllConnections(), 10_000)
  timer.unref()
  server.close((err) => {
    clearTimeout(timer)
    process.exitCode = err ? 1 : 0
  })
}
process.once('SIGTERM', shutdown)
process.once('SIGINT', shutdown)
