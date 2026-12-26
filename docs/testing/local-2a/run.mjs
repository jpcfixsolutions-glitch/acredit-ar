import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { writeFileSync, unlinkSync, readFileSync, realpathSync, mkdtempSync } from 'node:fs'
import { join, dirname, resolve, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { createServer } from 'node:net'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import process from 'node:process'
import { runChecks } from './checks.mjs'
const root = realpathSync(process.argv[2])
assert.equal(process.platform, 'win32')
assert.equal(dirname(root).toLowerCase(), realpathSync(tmpdir()).toLowerCase())
assert.match(basename(root), /^acreditar-audit-[a-f0-9]{32}$/)
const here = dirname(fileURLToPath(import.meta.url)),
  base = resolve(here, '../../..')
const bin = join(root, 'node_modules/@embedded-postgres/windows-x64/native/bin')
const env = Object.fromEntries(
  ['SystemRoot', 'WINDIR', 'TEMP', 'TMP', 'COMSPEC', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA'].map(
    (k) => [k, process.env[k]],
  ),
)
env.PATH = bin + ';' + join(process.env.SystemRoot, 'System32')
for (const k of Object.keys(process.env))
  if (/^(?:PG|DATABASE_URL|DIRECT_URL|SUPABASE)/i.test(k)) delete process.env[k]
const { Pool } = createRequire(join(root, 'runner.cjs'))('pg')
const target = mkdtempSync(join(root, 'pg-'))
const host = '127.0.0.1',
  user = 'audit_' + randomBytes(6).toString('hex'),
  password = randomBytes(32).toString('hex')
const probe = createServer()
probe.listen(0, host)
await once(probe, 'listening')
const port = probe.address().port
await new Promise((r) => probe.close(r))
function exec(binary, args) {
  const r = spawnSync(join(bin, binary + '.exe'), args, {
    cwd: root,
    env,
    windowsHide: true,
    stdio: binary === 'pg_ctl' ? 'ignore' : 'pipe',
    timeout: 45000,
    encoding: 'utf8',
  })
  if (r.status !== 0)
    throw Error(
      binary +
        ' ' +
        r.status +
        ' ' +
        String(r.stderr || r.error)
          .replaceAll(password, '***')
          .slice(-400),
    )
}
let started = false,
  pool
const prior = process.argv[3] === 'prior'
const source = prior ? join(root, 'prior') : join(base, 'docs')
const sql = readFileSync(join(source, 'database/schema-proposal.sql'), 'utf8')
const stats = {
  prior,
  sha256: createHash('sha256')
    .update(readFileSync(join(source, 'database/schema-proposal.sql')))
    .digest('hex'),
}
try {
  const secret = join(root, user + '.tmp')
  writeFileSync(secret, password + '\n', { flag: 'wx', mode: 0o600 })
  try {
    exec('initdb', [
      '-D',
      target,
      '-U',
      user,
      '--auth=scram-sha-256',
      '--pwfile=' + secret,
      '--encoding=UTF8',
      '--locale=C',
      '--no-instructions',
    ])
  } finally {
    unlinkSync(secret)
  }
  exec('pg_ctl', [
    '-D',
    target,
    '-l',
    join(target, 'audit.log'),
    '-o',
    '-h 127.0.0.1 -p ' +
      port +
      ' -c max_connections=20 -c log_min_error_statement=panic -c log_statement=none',
    '-w',
    'start',
  ])
  started = true
  const params = {
    host,
    port,
    user,
    password,
    database: 'postgres',
    max: 10,
    connectionTimeoutMillis: 30000,
    application_name: '2a_disposable',
    ssl: false,
    statement_timeout: 15000,
  }
  pool = new Pool(params)
  const identity = (
    await pool.query(
      "SELECT current_setting('data_directory') dir, current_setting('listen_addresses') addr,host(inet_server_addr()) ip,inet_server_port() port,current_user AS actor,current_database() db,current_setting('server_version') version",
    )
  ).rows[0]
  assert.equal(realpathSync(identity.dir), realpathSync(target))
  assert.deepEqual(
    [identity.addr, identity.ip, identity.port, identity.actor, identity.db],
    [host, host, port, user, 'postgres'],
  )
  stats.engine = identity.version
  await pool.query(
    'CREATE EXTENSION btree_gist; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY)',
  )
  await pool.query(sql)
  stats.catalogue = (
    await pool.query(
      `SELECT (SELECT count(*)::int FROM information_schema.tables WHERE table_schema='acredit') AS tables,(SELECT count(*)::int FROM information_schema.columns WHERE table_schema='acredit') AS columns,(SELECT count(*)::int FROM pg_indexes WHERE schemaname='acredit') AS indexes,(SELECT count(*)::int FROM pg_class WHERE relnamespace='acredit'::regnamespace AND relforcerowsecurity AND relrowsecurity) AS forced_rls`,
    )
  ).rows[0]
  stats.constraints = (
    await pool.query(
      "SELECT contype,count(*)::int n FROM pg_constraint WHERE connamespace='acredit'::regnamespace GROUP BY contype ORDER BY contype",
    )
  ).rows
  await runChecks({ pool, prior, stats, here, base, user, uuid: randomUUID })
} catch (err) {
  process.stderr.write(
    JSON.stringify({
      err: err.message.replaceAll(password, '***').slice(0, 290),
      code: err.code,
      position: err.position,
      constraint: err.constraint,
      where: err.stack
        .split('\n')
        .filter((l) => l.includes('.mjs:'))
        .slice(0, 4),
    }) + '\n',
  )
  process.exitCode = 1
} finally {
  if (pool) await pool.end()
  if (started) {
    exec('pg_ctl', ['-D', target, '-m', 'fast', '-w', 'stop'])
    stats.stopped = true
  }
  process.stdout.write(JSON.stringify(stats, null, 2) + '\n')
}
