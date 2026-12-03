import { createHmac } from 'node:crypto';
import { markFilterPaid } from '../../../lib/filter-orders';
import { same, markPaid, razorpayWebhookSecret } from '../../../lib/store';
export async function POST(req){
 const raw=Buffer.from(await req.arrayBuffer()),secret=razorpayWebhookSecret();
 if(!secret||!same(createHmac('sha256',secret).update(raw).digest('hex'),req.headers.get('x-razorpay-signature')))return new Response('Invalid signature',{status:403});
 try{const event=JSON.parse(raw.toString('utf8'));if(event.event==='payment.captured'||event.event==='order.paid'){const p=event.payload?.payment?.entity;if(p?.status!=='captured'||p.currency!=='INR'||!Number.isSafeInteger(p.amount)||p.amount<=0||!/^pay_\w+$/.test(p.id)||!/^order_\w+$/.test(p.order_id))return new Response('Invalid payment',{status:400});if(!await markFilterPaid(p.order_id,p.id,p.amount))await markPaid(p.order_id,p.id,p.amount);}
 return Response.json({ok:true});}catch{return new Response('Payment needs reconciliation',{status:409});}
}

