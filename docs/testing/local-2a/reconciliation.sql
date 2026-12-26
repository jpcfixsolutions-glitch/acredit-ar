-- inventory
WITH actual AS (
  SELECT event_id,type_id,stage_id,(state='HELD')::int h,(state='ALLOCATED')::int a,0 b
    FROM acredit.order_units WHERE state<>'RELEASED'
  UNION ALL
  SELECT event_id,type_id,stage_id,0,0,quantity FROM acredit.inventory_blocks WHERE released_at IS NULL
), totals AS (
  SELECT event_id,type_id,stage_id,sum(h) h,sum(a) a,sum(b) b FROM actual
  GROUP BY GROUPING SETS ((event_id),(event_id,type_id),(event_id,type_id,stage_id))
  HAVING (grouping(type_id)=1 OR type_id IS NOT NULL) AND (grouping(stage_id)=1 OR stage_id IS NOT NULL)
), counters AS (
  SELECT id event_id,NULL::uuid type_id,NULL::uuid stage_id,held,allocated,blocked FROM acredit.events
  UNION ALL SELECT event_id,id,NULL,held,allocated,blocked FROM acredit.ticket_types
  UNION ALL SELECT event_id,type_id,id,held,allocated,blocked FROM acredit.price_stages
)
SELECT c.* FROM counters c LEFT JOIN totals t ON t.event_id=c.event_id
  AND t.type_id IS NOT DISTINCT FROM c.type_id AND t.stage_id IS NOT DISTINCT FROM c.stage_id
WHERE (held,allocated,blocked)<>(coalesce(h,0),coalesce(a,0),coalesce(b,0));

-- rights
SELECT u.id FROM acredit.order_units u LEFT JOIN acredit.tickets t ON t.unit_id=u.id
LEFT JOIN acredit.ticket_credentials k ON k.ticket_id=t.id AND k.revoked_at IS NULL
WHERE (u.state='ALLOCATED')<>(t.id IS NOT NULL AND t.state<>'CANCELLED')
   OR (t.state='VALID' AND k.id IS NULL) OR (t.state='CANCELLED' AND k.id IS NOT NULL);

-- payments
SELECT o.id FROM acredit.orders o LEFT JOIN acredit.payments p ON p.order_id=o.id AND p.state='APPLIED'
LEFT JOIN acredit.payment_attempts a ON a.id=p.attempt_id
WHERE (o.reservation_state='CONVERTED' AND o.total_minor>0)<>(p.id IS NOT NULL)
   OR p.amount_minor<>o.total_minor OR p.currency<>o.currency OR a.state<>'SUCCEEDED'
UNION SELECT p.order_id FROM acredit.payments p WHERE p.state='UNAPPLIED' AND NOT EXISTS
 (SELECT FROM acredit.payment_incidents i WHERE i.payment_id=p.id AND i.state='OPEN');

-- attendees
SELECT o.id FROM acredit.orders o LEFT JOIN acredit.order_units u ON u.order_id=o.id
GROUP BY o.id HAVING count(u.id)=0 OR sum(u.total_minor)<>o.total_minor
 OR sum(u.subtotal_minor)<>o.subtotal_minor OR sum(u.discount_minor)<>o.discount_minor OR sum(u.fee_minor)<>o.fee_minor
 OR bool_or((u.state='HELD')<>(o.state='OPEN') OR (u.state<>'RELEASED' AND u.attendee_enc IS NULL))
 OR (o.reservation_state='ACTIVE' AND o.expires_at<=statement_timestamp());

-- admissions
SELECT t.id FROM acredit.tickets t LEFT JOIN acredit.checkins i ON i.ticket_id=t.id
 AND i.result='ADMITTED' AND i.reversed_at IS NULL WHERE (t.state='USED')<>(i.id IS NOT NULL);

-- cash
WITH activity AS (
  SELECT o.event_id,p.currency,a.representative_id,p.amount_minor sale,0 received,0 delta
    FROM acredit.payments p JOIN acredit.orders o ON o.id=p.order_id
    JOIN acredit.payment_attempts a ON a.id=p.attempt_id WHERE a.rail='CASH' AND p.state='APPLIED'
  UNION ALL
  SELECT event_id,currency,representative_id,0,amount_minor,difference_minor FROM acredit.cash_movements
)
SELECT event_id,currency,representative_id,sum(sale)-sum(received) outstanding,sum(delta) reported
 FROM activity GROUP BY event_id,currency,representative_id
 HAVING sum(sale)<>sum(received) OR sum(delta)<>0;

-- delivery
SELECT o.id FROM acredit.orders o LEFT JOIN acredit.notifications n ON n.order_id=o.id
 AND n.purpose='PURCHASE' AND n.generation=1 WHERE o.reservation_state='CONVERTED'
 GROUP BY o.id HAVING count(n.id)<>2 OR bool_or(n.state IN ('FAILED','UNKNOWN')
 OR (n.state IN ('QUEUED','RETRY') AND n.next_at<statement_timestamp()-interval '15 minutes')
 OR (n.state='SENDING' AND n.lease_until<statement_timestamp()));

-- refunds
SELECT p.id FROM acredit.payments p JOIN acredit.payment_adjustments a ON a.payment_id=p.id
 WHERE a.state<>'FAILED' GROUP BY p.id HAVING
 sum(CASE WHEN a.kind<>'REVERSAL' THEN a.amount_minor WHEN a.state='POSTED' THEN -a.amount_minor ELSE 0 END)>p.amount_minor
 OR bool_or(a.state='UNKNOWN' OR (p.state='APPLIED' AND a.kind='REFUND' AND a.refund_id IS NULL))
 OR sum(CASE WHEN a.kind='CHARGEBACK' THEN a.amount_minor WHEN a.kind='REVERSAL' AND a.state='POSTED' THEN -a.amount_minor ELSE 0 END)<0;

-- cancellations
SELECT f.unit_id FROM acredit.refund_units f JOIN acredit.payment_adjustments a ON a.refund_id=f.refund_id
 JOIN acredit.tickets t ON t.unit_id=f.unit_id
 WHERE a.state='POSTED' AND f.cancel_ticket AND t.state<>'CANCELLED';
