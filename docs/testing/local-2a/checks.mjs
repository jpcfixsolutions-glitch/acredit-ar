import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'

export async function runChecks({ pool, stats, prior, uuid, base }) {
  const tx = async (fn, discard = false) => {
    const c = await pool.connect()
    try {
      await c.query(
        "BEGIN ISOLATION LEVEL READ COMMITTED; SET LOCAL search_path=acredit,public; SET LOCAL lock_timeout='4s'",
      )
      const result = await fn(c)
      await c.query(discard ? 'SET CONSTRAINTS ALL IMMEDIATE; ROLLBACK' : 'COMMIT')
      return result
    } catch (e) {
      await c.query('ROLLBACK')
      throw e
    } finally {
      c.release()
    }
  }
  async function one(c, sql, args = []) {
    const res = await c.query(sql, args)
    assert.equal(res.rowCount, 1)
    return res.rows[0]
  }
  const [owner, other, staff] = [uuid(), uuid(), uuid()]
  const ev = () => ({ e: uuid(), org: uuid(), tier: uuid(), p: uuid() })
  const a = ev(),
    b = ev(),
    race = ev(),
    sale = ev(),
    gate = ev(),
    mix = ev()
  const event = async (c, v, qty = 10) => {
    await c.query(
      "INSERT INTO organizations(id,trade_name,country,contact_enc) VALUES($1,'Sintética','AR','x')",
      [v.org],
    )
    await c.query(
      `INSERT INTO events(id,organization_id,slug,title,description,category,content,media,mode,time_zone,starts_at,ends_at,sales_open,sales_close,entry_open,entry_close,currency,purchase_limit,payment_config,entry_config,communication_config,state,capacity,created_by)
 VALUES($1,$2,$3,'Prueba','Prueba','Local','{}','{}','ONLINE','UTC',now(),now()+interval '3 days',now()-interval '1 day',now()+interval '2 days',now()-interval '1 hour',now()+interval '3 days','ARS',6,'{}','{}','{}','PUBLISHED',$4,$5)`,
      [v.e, v.org, 'test-' + v.e, qty, owner],
    )
    await c.query(
      "INSERT INTO form_versions(event_id,revision,definition,created_by,published_at) VALUES($1,1,'{}',$2,now())",
      [v.e, owner],
    )
    await c.query(
      "INSERT INTO ticket_types(id,event_id,name,rules,base_minor,capacity) VALUES($1,$2,'G','{}',100,$4),($3,$2,'P','{}',100,$4)",
      [v.tier, v.e, v.p, qty],
    )
  }
  async function header(c, v, n = 1, currency = 'ARS', buyer = owner) {
    const id = uuid()
    await c.query(
      `INSERT INTO orders(id,event_id,buyer_id,buyer_enc,form_revision,origin,expires_at,currency,subtotal_minor,total_minor,event_snapshot)
VALUES ($1,$2,$3,'x',1,'WEB',clock_timestamp()+interval '15 minutes',$4,$5,$5,'{}')`,
      [id, v.e, buyer, currency, 100 * n],
    )
    return id
  }
  async function unit(c, v, order, tier = v.tier, tag = null) {
    const id = uuid()
    await c.query(
      `INSERT INTO order_units(id,event_id,order_id,type_id,client_unit_id,type_label,attendee_enc,subtotal_minor,total_minor,issuer,document_kind,document_tag)
 VALUES ($1,$2,$3,$4,gen_random_uuid(),'G','x',100,100,'AR','DOC',$5)`,
      [id, v.e, order, tier, tag],
    )
    return id
  }
  async function reserve(c, v, n = 1, buyer = owner) {
    const order = await header(c, v, n, 'ARS', buyer),
      units = []
    for (let i = 0; i < n; i++) units.push(await unit(c, v, order))
    return { order, units }
  }
  async function attempt(c, order, rep = null) {
    return (
      await one(
        c,
        "INSERT INTO payment_attempts(order_id,rail,provider,account_ref,state,representative_id) VALUES($1,$2,'test','local','SUCCEEDED',$3) RETURNING id",
        [order, rep ? 'CASH' : 'DIGITAL', rep],
      )
    ).id
  }
  async function charge(c, s, amount = 100, currency = 'ARS', rep = null, apply = true) {
    const att = await attempt(c, s.order, rep)
    return (
      await one(
        c,
        `INSERT INTO payments(order_id,attempt_id,provider,account_ref,operation_ref,amount_minor,currency,effective_at,applied_at,state)
 VALUES($1,$2,'test','local',$3,$4,$5,clock_timestamp(),CASE WHEN $6 THEN clock_timestamp() END,CASE WHEN $6 THEN 'APPLIED' ELSE 'UNAPPLIED' END) RETURNING id`,
        [s.order, att, uuid(), amount, currency, apply],
      )
    ).id
  }
  async function fulfill(c, v, s, amount = 100 * s.units.length, currency = 'ARS', rep = null) {
    await one(
      c,
      "UPDATE orders SET state='FULFILLED',reservation_state='CONVERTED',reservation_closed_at=clock_timestamp() WHERE id=$1 AND reservation_state='ACTIVE' AND expires_at>clock_timestamp() RETURNING id",
      [s.order],
    )
    await c.query("UPDATE order_units SET state='ALLOCATED' WHERE order_id=$1 AND state='HELD'", [
      s.order,
    ])
    const payment = await charge(c, s, amount, currency, rep)
    const tickets = []
    for (const id of s.units) {
      let t = await one(c, 'INSERT INTO tickets(event_id,unit_id) VALUES($1,$2) RETURNING id', [
        v.e,
        id,
      ])
      await c.query(
        "INSERT INTO ticket_credentials(ticket_id,generation,qr_digest,manual_digest,material_enc) VALUES($1,1,decode(replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-',''),'hex'),decode(replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-',''),'hex'),'x')",
        [t.id],
      )
      tickets.push(t.id)
    }
    await c.query(
      "INSERT INTO notifications(order_id,channel,purpose) VALUES($1,'EMAIL','PURCHASE'),($1,'WHATSAPP','PURCHASE')",
      [s.order],
    )
    return { ...s, payment, tickets }
  }
  await tx(async (c) => {
    await c.query('INSERT INTO auth.users SELECT gen_random_uuid() FROM generate_series(1,3);')
    await c.query(
      'INSERT INTO profiles(id,auth_id) SELECT p.id,a.id FROM unnest($1::uuid[]) WITH ORDINALITY p(id,n) JOIN (SELECT id,row_number() OVER () n FROM auth.users) a USING(n)',
      [[owner, other, staff]],
    )
    for (const v of [a, b, race, sale, gate, mix])
      await event(c, v, [race, mix].includes(v) ? 1 : 10)
    for (const v of [sale, gate, mix])
      await c.query(
        "INSERT INTO event_access(event_id,profile_id,role_code,capabilities,assigned_by) VALUES ($1,$2,'REPRESENTATIVE','{}',$3),($1,$2,'ACCREDITATION_STAFF','{}',$3)",
        [v.e, staff, owner],
      )
  })
  stats.cases = {}
  async function probe(name, expected, fn, oldGap = false) {
    let result = 'ACCEPTED'
    try {
      await tx(fn, true)
    } catch (e) {
      if (!e.code?.startsWith('23') && e.code !== '42501') throw e
      result = e.code
    }
    stats.cases[name] = result
    if (!prior || !oldGap)
      assert([expected].flat().includes(result), name + ' ' + result + ' expected ' + expected)
  }
  await probe('negativeCapacity', '23514', (c) =>
    c.query('UPDATE events SET capacity=-1 WHERE id=$1', [a.e]),
  )
  await probe('foreignCategory', '23503', async (c) => unit(c, a, await header(c, a), b.tier))
  await probe('foreignOrder', '23503', async (c) => unit(c, a, await header(c, b)))
  await probe('foreignOrganization', '23503', (c) =>
    c.query(
      "INSERT INTO audit_entries(organization_id,event_id,service,action,resource_type,resource_id,request_id,result) VALUES ($1,$2,'test','test','test',$2,gen_random_uuid(),'OK')",
      [b.org, a.e],
    ),
  )
  await probe('deleteClient', '23503', (c) =>
    c.query('DELETE FROM organizations WHERE id=$1', [a.org]),
  )
  await probe('overlappingStages', '23P01', (c) =>
    c.query(
      "INSERT INTO price_stages(event_id,type_id,name,starts_at,ends_at,price_minor) SELECT $1,$2,'Prueba',now(),now()+interval '1 day',100 FROM generate_series(1,2)",
      [a.e, a.tier],
    ),
  )
  await probe('orphan', '23514', (c) => header(c, a), true)
  await probe('currencyOrder', '23503', async (c) => unit(c, a, await header(c, a, 1, 'USD')), true)
  await probe(
    'missingTag',
    '23514',
    async (c) => {
      await c.query('UPDATE events SET unique_document=true WHERE id=$1', [a.e])
      await reserve(c, a)
    },
    true,
  )
  await probe(
    'cashWithoutGrant',
    '23514',
    async (c) => fulfill(c, b, await reserve(c, b), 100, 'ARS', staff),
    true,
  )
  await probe('wrongPaidAmount', '23514', async (c) => fulfill(c, a, await reserve(c, a), 99), true)
  await probe(
    'wrongPaidCurrency',
    '23514',
    async (c) => fulfill(c, a, await reserve(c, a), 100, 'USD'),
    true,
  )
  await probe(
    'unpaidTicket',
    '23514',
    async (c) => {
      const s = await reserve(c, a)
      await c.query('INSERT INTO tickets(event_id,unit_id) VALUES($1,$2)', [a.e, s.units[0]])
    },
    true,
  )
  await probe(
    'excessReservations',
    '23514',
    async (c) => {
      await reserve(c, race)
      await reserve(c, race)
    },
    true,
  )
  await probe(
    'excessRefunds',
    '23514',
    async (c) => {
      const s = await fulfill(c, a, await reserve(c, a))
      await c.query(
        "INSERT INTO payment_adjustments(payment_id,kind,amount_minor,reason) VALUES($1,'REFUND',60,'test'),($1,'REFUND',60,'test')",
        [s.payment],
      )
    },
    true,
  )
  await probe(
    'changeSnapshot',
    '23514',
    async (c) => {
      const s = await reserve(c, a)
      await c.query("UPDATE orders SET expires_at=expires_at+interval '1 day' WHERE id=$1", [
        s.order,
      ])
    },
    true,
  )
  await probe('duplicateTag', '23505', async (c) => {
    await c.query('UPDATE events SET unique_document=true WHERE id=$1', [a.e])
    const v = await header(c, a, 2)
    for (let i = 0; i < 2; i++) await unit(c, a, v, a.tier, 't'.repeat(32))
  })
  await probe('unlinkAuth', 'ACCEPTED', async (c) => {
    await c.query('DELETE FROM auth.users WHERE id=(SELECT auth_id FROM profiles WHERE id=$1)', [
      owner,
    ])
    await one(c, 'SELECT id FROM profiles WHERE id=$1 AND auth_id IS NULL', [owner])
  })
  if (prior) return

  await tx(async (c) => {
    await c.query(
      "INSERT INTO global_roles(profile_id,role_code,capabilities,assigned_by) VALUES($1,'ADMIN','{}',$2)",
      [other, owner],
    )
  })
  const purchase = await tx(async (c) => fulfill(c, sale, await reserve(c, sale, 5)))
  const entrance = await tx(async (c) => fulfill(c, gate, await reserve(c, gate)))
  const decision = async (c, s, ids, amount, cancel, admin = other) => {
    const id = (
      await one(
        c,
        'INSERT INTO refund_requests(order_id,payment_id,requested_by,request_key,amount_minor) VALUES($1,$2,$3,gen_random_uuid(),$4) RETURNING id',
        [s.order, s.payment, owner, amount],
      )
    ).id
    for (const unit of ids)
      await c.query(
        'INSERT INTO refund_units(refund_id,order_id,unit_id,amount_minor,cancel_ticket) VALUES($1,$2,$3,$4,$5)',
        [id, s.order, unit, amount / ids.length, cancel],
      )
    await c.query(
      "UPDATE refund_requests SET state='APPROVED',decided_by=$2,decided_at=clock_timestamp(),decision_reason='review' WHERE id=$1",
      [id, admin],
    )
    return id
  }
  const refund = (c, s, id, amount) =>
    one(
      c,
      "INSERT INTO payment_adjustments(payment_id,refund_id,kind,amount_minor,reason) VALUES($1,$2,'REFUND',$3,'test') RETURNING id",
      [s.payment, id, amount],
    )
  await probe('wrongUnit', '23503', (c) => decision(c, purchase, entrance.units, 100, true))
  await probe('unauthorizedDecision', '23514', (c) =>
    decision(c, purchase, purchase.units, 500, true, staff),
  )
  await probe('secondApplied', '23505', (c) => charge(c, purchase, 500))
  await probe('deletePayment', '23514', (c) =>
    c.query('DELETE FROM payments WHERE id=$1', [purchase.payment]),
  )
  await probe('wrongEventTicket', '23503', async (c) => {
    const s = await reserve(c, a)
    await c.query('INSERT INTO tickets(event_id,unit_id) VALUES($1,$2)', [b.e, s.units[0]])
  })
  await probe('revokedCashier', '23514', async (c) => {
    await c.query(
      "UPDATE event_access SET revoked_at=clock_timestamp(),revoked_by=$1 WHERE event_id=$2 AND role_code='REPRESENTATIVE'",
      [owner, gate.e],
    )
    await fulfill(c, gate, await reserve(c, gate), 100, 'ARS', staff)
  })
  await probe('typeLimit', '23514', async (c) => {
    await c.query('UPDATE ticket_types SET capacity=1 WHERE id=$1', [a.tier])
    await reserve(c, a, 2)
  })
  await probe('reduceBelowSold', '23514', (c) =>
    c.query('UPDATE events SET capacity=4 WHERE id=$1', [sale.e]),
  )
  await probe('blocked', '23514', async (c) => {
    await c.query(
      "INSERT INTO inventory_blocks(event_id,quantity,reason,actor_id) VALUES($1,10,'test',$2)",
      [a.e, owner],
    )
    await reserve(c, a)
  })
  await probe('expired', '23514', async (c) => {
    const s = await reserve(c, a)
    await c.query(
      "UPDATE orders SET state='CANCELLED',reservation_state='EXPIRED',reservation_closed_at=clock_timestamp() WHERE id=$1",
      [s.order],
    )
  })
  await probe('wrongOperator', '23514', (c) =>
    c.query(
      "INSERT INTO checkins(event_id,ticket_id,operator_id,method,result,request_id) VALUES($1,$2,$3,'QR','ADMITTED',gen_random_uuid())",
      [gate.e, entrance.tickets[0], owner],
    ),
  )
  await probe('missingScan', '23514', (c) =>
    c.query("UPDATE tickets SET state='USED',used_at=clock_timestamp() WHERE id=$1", [
      entrance.tickets[0],
    ]),
  )
  await probe('reversalWithoutPostedDebit', '23514', (c) =>
    c.query(
      "INSERT INTO payment_adjustments(payment_id,kind,amount_minor,reason) VALUES($1,'CHARGEBACK',60,'test'),($1,'REVERSAL',60,'test')",
      [purchase.payment],
    ),
  )
  await probe('lateChargeReturnWithoutProof', '23514', async (c) => {
    const id = await charge(c, purchase, 100, 'ARS', null, false)
    await c.query("UPDATE payments SET state='RETURNED' WHERE id=$1", [id])
  })
  await probe('lateChargeReviewed', 'ACCEPTED', async (c) => {
    const id = await charge(c, purchase, 100, 'ARS', null, false)
    await c.query(
      "INSERT INTO payment_adjustments(payment_id,kind,amount_minor,reason,actor_id,state,effective_at) VALUES($1,'REFUND',100,'test',$2,'POSTED',clock_timestamp())",
      [id, other],
    )
    await c.query("UPDATE payments SET state='RETURNED' WHERE id=$1", [id])
  })
  const visible = await tx(async (c) => {
    await c.query(
      'CREATE ROLE lab_reader NOLOGIN NOBYPASSRLS; GRANT USAGE ON SCHEMA acredit TO lab_reader; GRANT SELECT ON events TO lab_reader; SET LOCAL ROLE lab_reader',
    )
    const denied = (await one(c, 'SELECT count(*)::int n FROM events')).n
    await c.query(
      "RESET ROLE; CREATE POLICY scoped ON events FOR SELECT TO lab_reader USING (id=current_setting('lab.scope')::uuid); SET LOCAL ROLE lab_reader",
    )
    await c.query("SELECT set_config('lab.scope',$1,true)", [sale.e])
    const seen = (await one(c, 'SELECT count(*)::int n FROM events WHERE id=$1', [sale.e])).n
    const cross = (
      await one(c, 'SELECT count(*)::int n FROM events WHERE organization_id=$1', [gate.org])
    ).n
    return { denied, seen, cross }
  }, true)
  assert.deepEqual(visible, { denied: 0, seen: 1, cross: 0 })
  stats.rls = visible

  const lock = (c, v) =>
    one(c, 'SELECT capacity-held-allocated-blocked free FROM events WHERE id=$1 FOR UPDATE', [v.e])
  const contenders = await tx(
    async (c) =>
      (
        await c.query(
          "INSERT INTO profiles(state) SELECT 'ACTIVE' FROM generate_series(1,500) RETURNING id",
        )
      ).rows,
  )
  const pids = new Set()
  const start = performance.now()
  const outcomes = await Promise.allSettled(
    contenders.map(({ id }) =>
      tx(async (c) => {
        pids.add(c.processID)
        if ((await lock(c, race)).free < 1) return false
        await reserve(c, race, 1, id)
        return true
      }),
    ),
  )
  const ms = performance.now() - start
  const snapshot = await tx((c) =>
    one(
      c,
      `SELECT e.capacity,e.held,e.allocated,e.blocked,t.held AS type_held,
 (SELECT count(*)::int FROM orders WHERE event_id=e.id AND reservation_state='ACTIVE' AND expires_at>clock_timestamp()) reservations,
 (SELECT count(*)::int FROM order_units WHERE event_id=e.id AND state='HELD') units
 FROM events e JOIN ticket_types t ON t.event_id=e.id WHERE e.id=$1 AND t.id=$2`,
      [race.e, race.tier],
    ),
  )
  const count = (f) => outcomes.filter(f).length
  stats.race = {
    requests: outcomes.length,
    poolLimit: pool.options.max,
    connections: pids.size,
    success: count((r) => r.value === true),
    unavailable: count((r) => r.value === false),
    unexpected: count((r) => r.status === 'rejected'),
    elapsedMs: +ms.toFixed(2),
    deadlocks: count((r) => r.reason?.code === '40P01'),
    retries: 0,
    snapshot,
  }
  assert.deepEqual([stats.race.success, stats.race.unavailable, stats.race.unexpected], [1, 499, 0])
  assert(pids.size > 1 && pids.size <= 10)
  assert.deepEqual(snapshot, {
    capacity: 1,
    held: 1,
    allocated: 0,
    blocked: 0,
    type_held: 1,
    reservations: 1,
    units: 1,
  })
  stats.race.consistent = true

  const compete = async (jobs) => {
    const r = await Promise.allSettled(jobs.map((fn) => tx(fn)))
    return r
      .map((x) => {
        if (x.status === 'fulfilled') return x.value
        if (x.reason.code !== '23514') throw x.reason
        return '23514'
      })
      .sort()
  }
  stats.channels = await compete(
    [null, staff].map((rep, i) => async (c) => {
      await lock(c, mix)
      const order = await header(c, mix)
      const id = await unit(c, mix, order, i ? mix.p : mix.tier)
      await fulfill(c, mix, { order, units: [id] }, 100, 'ARS', rep)
      return 'sold'
    }),
  )
  assert.deepEqual(stats.channels, ['23514', 'sold'])
  const requests = await tx(async (c) => [
    await decision(c, entrance, entrance.units, 60, false),
    await decision(c, entrance, entrance.units, 60, false),
  ])
  stats.twoRefunds = await compete(
    requests.map((id) => async (c) => {
      await refund(c, entrance, id, 60)
      return 'reserved'
    }),
  )
  assert.deepEqual(stats.twoRefunds, ['23514', 'reserved'])
  stats.scans = await compete(
    ['QR', 'MANUAL'].map((method) => async (c) => {
      const used = await c.query(
        "UPDATE tickets SET state='USED',used_at=clock_timestamp() WHERE id=$1 AND event_id=$2 AND state='VALID' RETURNING id",
        [entrance.tickets[0], gate.e],
      )
      const result = used.rowCount ? 'ADMITTED' : 'USED'
      await c.query(
        'INSERT INTO checkins(event_id,ticket_id,operator_id,method,result,request_id) VALUES($1,$2,$3,$4,$5,gen_random_uuid())',
        [gate.e, entrance.tickets[0], staff, method, result],
      )
      return result
    }),
  )
  assert.deepEqual(stats.scans, ['ADMITTED', 'USED'])

  stats.partial = await tx(async (c) => {
    await lock(c, sale)
    const s = purchase,
      ids = s.units.slice(0, 2)
    const r = await decision(c, s, ids, 200, true)
    const adj = await refund(c, s, r, 200)
    await c.query(
      "UPDATE payment_adjustments SET state='POSTED',effective_at=clock_timestamp(),external_ref='test' WHERE id=$1",
      [adj.id],
    )
    await c.query(
      'UPDATE ticket_credentials SET revoked_at=clock_timestamp() WHERE ticket_id=ANY($1::uuid[])',
      [s.tickets.slice(0, 2)],
    )
    await c.query(
      "UPDATE tickets SET state='CANCELLED',cancelled_at=clock_timestamp(),cancellation_reason='test' WHERE unit_id=ANY($1::uuid[]) AND state='VALID'",
      [ids],
    )
    await c.query(
      "UPDATE order_units SET state='RELEASED',released_at=clock_timestamp() WHERE id=ANY($1::uuid[]) AND state='ALLOCATED'",
      [ids],
    )
    return one(
      c,
      `SELECT count(*)::int total,count(*) FILTER (WHERE t.state='VALID' AND k.revoked_at IS NULL AND t.id=ANY($2::uuid[]) AND u.attendee_enc IS NOT NULL)::int retained,
 count(*) FILTER (WHERE t.state='CANCELLED' AND k.revoked_at IS NOT NULL)::int cancelled,e.allocated
 FROM tickets t JOIN events e ON e.id=t.event_id JOIN ticket_credentials k ON k.ticket_id=t.id JOIN order_units u ON u.id=t.unit_id WHERE e.id=$1 GROUP BY e.allocated`,
      [sale.e, s.tickets.slice(2)],
    )
  })
  assert.deepEqual(stats.partial, { total: 5, retained: 3, cancelled: 2, allocated: 3 })

  const cash = await tx(async (c) => fulfill(c, sale, await reserve(c, sale), 100, 'ARS', staff))
  const deposit = (c, n, key, correct = null, v = sale) =>
    one(
      c,
      `INSERT INTO cash_movements(event_id,currency,representative_id,receiver_id,delivered_by,kind,amount_minor,difference_minor,reference,correction_of,received_at,note)
VALUES ($1,'ARS',$2,$3,$2,$4,$5,0,$6,$7,clock_timestamp(),'test') RETURNING id`,
      [v.e, staff, other, correct ? 'CORRECTION' : 'HANDOVER', n, key, correct],
    )
  const receipt = uuid()
  const first = await tx((c) => deposit(c, 40, receipt))
  await probe('duplicateReceipt', '23505', (c) => deposit(c, 40, receipt))
  await probe('foreignCorrection', '23503', (c) => deposit(c, -10, uuid(), first.id, gate))
  await probe('editReceipt', '23514', (c) =>
    c.query('UPDATE cash_movements SET amount_minor=39 WHERE id=$1', [first.id]),
  )
  await tx(async (c) => {
    await deposit(c, -10, uuid(), first.id)
    await deposit(c, 70, uuid())
  })
  stats.cash = await tx((c) =>
    one(
      c,
      `SELECT count(*)::int movements,sum(amount_minor)::int received,
 (SELECT amount_minor::int FROM payments WHERE id=$2) sale FROM cash_movements WHERE event_id=$1`,
      [sale.e, cash.payment],
    ),
  )
  assert.deepEqual(stats.cash, { movements: 3, received: 100, sale: 100 })
  await probe('duplicateEventFee', '23505', async (c) => {
    await c.query(
      "INSERT INTO commercial_terms(event_id,revision,rate_ppm,unit_minor,event_minor,fee_payer,basis,policy,effective_at,created_by) VALUES($1,1,0,0,10,'ORGANIZER','NOMINAL','{}',now(),$2)",
      [sale.e, other],
    )
    await c.query(
      "INSERT INTO settlement_entries(event_id,currency,terms_revision,kind,amount_minor,source_key,posted_at,posted_by,reason) SELECT $1,'ARS',1,'EVENT_FEE',10,i::text,now(),$2,'test' FROM generate_series(1,2) i",
      [sale.e, other],
    )
  })
  await tx(async (c) => {
    if (
      (
        await one(
          c,
          'SELECT rail FROM payment_attempts a JOIN orders o ON a.order_id=o.id WHERE o.event_id=$1',
          [mix.e],
        )
      ).rail === 'CASH'
    )
      await deposit(c, 100, uuid(), null, mix)
  })
  const rec = readFileSync(join(base, 'docs/testing/local-2a/reconciliation.sql'), 'utf8')
    .trim()
    .split(/;\s*(?:\r?\n|$)/)
    .filter((s) => s.trim())
  assert.equal(rec.length, 9)
  stats.reconciliation = await tx(async (c) => {
    await c.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY')
    const data = {}
    for (const query of rec) {
      const key = query.trim().split(/\s+/).at(1)
      data[key] = (await c.query(query)).rowCount
      assert.equal(data[key], 0, key)
    }
    return data
  })
  await tx(async (c) => {
    await c.query('UPDATE events SET allocated=allocated-1 WHERE id=$1', [sale.e])
    assert.equal((await c.query(rec[0])).rowCount, 1)
  }, true)
  stats.driftDetected = true
  const many = ev()
  await tx(async (c) => {
    await event(c, many, 5000)
    await c.query(
      `INSERT INTO events(organization_id,slug,title,description,category,content,media,mode,time_zone,starts_at,ends_at,sales_open,sales_close,entry_open,entry_close,currency,purchase_limit,payment_config,entry_config,communication_config,state,capacity,created_by)
 SELECT organization_id,'bulk-'||i,title,description,category,content,media,mode,time_zone,starts_at+i*interval '1 hour',ends_at+i*interval '1 hour',sales_open,sales_close,entry_open,entry_close,currency,purchase_limit,payment_config,entry_config,communication_config,state,capacity,created_by FROM events CROSS JOIN generate_series(1,1000) i WHERE id=$1`,
      [many.e],
    )
    for (let batch = 0; batch < 6; batch++) {
      await c.query(
        `WITH buyers AS (SELECT id FROM profiles WHERE auth_id IS NULL LIMIT 500),ins AS (
 INSERT INTO orders(event_id,buyer_id,buyer_enc,form_revision,origin,expires_at,currency,subtotal_minor,total_minor,event_snapshot)
 SELECT $1,id,'x',1,'WEB',clock_timestamp()+interval '15 minutes','ARS',100,100,'{}' FROM buyers RETURNING id)
 INSERT INTO order_units(event_id,order_id,type_id,client_unit_id,type_label,attendee_enc,subtotal_minor,total_minor)
 SELECT $1,id,$2,gen_random_uuid(),'G','x',100,100 FROM ins`,
        [many.e, many.tier],
      )
    }
  })
  await pool.query('ANALYZE')
  const plans = {
    catalogue: [
      "SELECT id,starts_at,title FROM events WHERE state='PUBLISHED' AND starts_at>now() ORDER BY starts_at,id LIMIT 20",
    ],
    detail: [
      "SELECT e.title,t.name,t.base_minor FROM events e JOIN ticket_types t ON e.id=t.event_id WHERE e.slug=$1 AND e.state='PUBLISHED' AND t.enabled",
      ['test-' + sale.e],
    ],
    availability: [
      'SELECT e.capacity-e.held-e.allocated-e.blocked,t.capacity-t.held-t.allocated-t.blocked FROM events e JOIN ticket_types t ON t.event_id=e.id WHERE e.id=$1 AND t.id=$2',
      [many.e, many.tier],
    ],
    history: [
      'SELECT id,state,total_minor FROM orders WHERE buyer_id=$1 ORDER BY created_at DESC,id DESC LIMIT 20',
      [contenders[0].id],
    ],
    stats: [
      'SELECT type_id,state,count(*) FROM order_units WHERE event_id=$1 GROUP BY type_id,state',
      [many.e],
    ],
    attendees: [
      'SELECT u.id,u.attendee_enc FROM order_units u WHERE u.event_id=$1 AND u.id>$2 ORDER BY u.id LIMIT 100',
      [many.e, '00000000-0000-0000-0000-000000000000'],
    ],
    admission: [
      'SELECT t.state FROM ticket_credentials k JOIN tickets t ON t.id=k.ticket_id WHERE t.event_id=$1 AND k.revoked_at IS NULL AND k.qr_digest=$2',
      [
        gate.e,
        (
          await one(
            pool,
            'SELECT qr_digest FROM acredit.ticket_credentials WHERE ticket_id=$1',
            entrance.tickets,
          )
        ).qr_digest,
      ],
    ],
    expiry: [
      "SELECT id FROM orders WHERE reservation_state='ACTIVE' AND expires_at<=now() ORDER BY expires_at,id LIMIT 50",
    ],
  }
  stats.plans = {}
  await tx(async (c) => {
    await c.query('SET TRANSACTION READ ONLY')
    stats.scale = await one(
      c,
      'SELECT (SELECT count(*)::int FROM events) events,(SELECT count(*)::int FROM orders) orders,(SELECT count(*)::int FROM order_units) units,(SELECT count(*)::int FROM tickets) tickets',
    )
    for (const [name, [query, args]] of Object.entries(plans)) {
      const plan = (await c.query('EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) ' + query, args)).rows[0][
        'QUERY PLAN'
      ][0]
      const tree = (n) => [
        n['Node Type'] + ' ' + (n['Index Name'] || n['Relation Name'] || ''),
        ...(n.Plans ?? []).flatMap(tree),
      ]
      const p = plan.Plan
      stats.plans[name] = {
        ms: plan['Execution Time'],
        rows: p['Actual Rows'],
        hits: p['Shared Hit Blocks'],
        reads: p['Shared Read Blocks'],
        nodes: tree(p).map((s) => s.trim()),
      }
    }
  })
  stats.deadlocks = (
    await one(
      pool,
      'SELECT deadlocks::int n FROM pg_stat_database WHERE datname=current_database()',
    )
  ).n
  assert.equal(stats.deadlocks, 0)
}
