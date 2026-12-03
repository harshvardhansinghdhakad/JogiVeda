import {first} from '../../../lib/store';
import {identity} from '../../../lib/http';
import {filterPath} from '../../../lib/shower-filter';

export default async function FilterReceipt({order}){
  const uid=await identity('user')||await identity('guest');
  const row=uid && /^JVF[1-9]\d*$/.test(order) ? await first('SELECT amount,state FROM filter_orders WHERE id=? AND uid=?',Number(order.slice(3)),uid):null;
  return <section className="wrap"><h1>{row?.state==='PAID'?'Thank you. Your payment is confirmed.':'Awaiting payment confirmation'}</h1>
    {row && <p>Order <strong>{order}</strong> · ₹{row.amount.toLocaleString('en-IN')}</p>}
    {row?.state!=='PAID' && <p>If your bank has debited the amount, refresh this page in a few minutes to check the payment status.</p>}
    <a href={filterPath}>View filter details</a> · <a href="/pages/contact">Contact support</a></section>;
}
