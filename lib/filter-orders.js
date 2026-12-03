import {check, delivery, first, run} from './store.js';
import {filterPacks} from './shower-filter.js';

export async function captureFilterLead(uid, input, request) {
  const pack = filterPacks.find(option=>option.id===input.pack);
  check(pack && /^[a-zA-Z0-9-]{20,80}$/.test(input.nonce || ''),'Choose a pack and reopen checkout.');
  const address = JSON.stringify(delivery(input.delivery));
  await run(`INSERT INTO filter_orders(uid,nonce,pack,amount,delivery,created,reminder,analytics,user_agent)
    VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(uid,nonce) DO NOTHING`,
    uid,input.nonce,pack.id,pack.price,address,Date.now(),Number(input.reminder===true),
    Number(input.analytics===true),input.analytics===true?(request.headers.get('user-agent')||'').slice(0,500):'');
  const row = await first('SELECT * FROM filter_orders WHERE uid=? AND nonce=?',uid,input.nonce);
  check(row.pack===pack.id && row.delivery===address,'Your order details have changed. Please reopen checkout.',409);
  return {orderId:'JVF'+row.id, amount:row.amount, paid:row.state==='PAID'};
}

export async function ownedFilterOrder(uid, orderId) {
  check(/^JVF[1-9]\d*$/.test(orderId),'Order not found.',404);
  const row = await first('SELECT * FROM filter_orders WHERE id=? AND uid=?',Number(orderId.slice(3)),uid);
  check(row,'Order not found.',404);
  return row;
}

export async function markFilterPaid(gateway,payment,paise) {
  const row=await first('SELECT id,amount FROM filter_orders WHERE gateway=?',gateway);
  if (!row) return false;
  check(row.amount*100===paise,'Payment amount mismatch.',409);
  await run("UPDATE filter_orders SET state='PAID',paid_at=?,payment_id=? WHERE id=? AND state='PENDING_PAYMENT'",Date.now(),payment,row.id);
  const saved=await first('SELECT payment_id FROM filter_orders WHERE id=?',row.id);
  check(saved.payment_id===payment,'Payment needs review.',409);
  return true;
}
