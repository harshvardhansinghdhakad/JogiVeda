import { createHmac } from 'node:crypto';
import { same, markPaid } from '../../../lib/store';
export async function POST(req){
 const raw=await req.text(),secret=process.env.RAZORPAY_WEBHOOK_SECRET;
 if(!secret||!same(createHmac('sha256',secret).update(raw).digest('hex'),req.headers.get('x-razorpay-signature')))return new Response('Invalid signature',{status:403});
 try{const event=JSON.parse(raw);if(event.event==='payment.captured'||event.event==='order.paid'){const p=event.payload.payment.entity;if(p.status!=='captured'||p.currency!=='INR')return new Response('Invalid payment',{status:400});await markPaid(p.order_id,p.id,p.amount);}
 return Response.json({ok:true});}catch{return new Response('Payment needs reconciliation',{status:409});}
}

