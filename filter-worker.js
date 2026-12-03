// Preserve the OpenNext fetch handler and add delivery of checkout notifications.
import worker from './.open-next/worker.js';
export * from './.open-next/worker.js';
import {sendMeta} from './lib/filter-meta.js';

async function sendJob(env,job,order) {
  const number='91'+JSON.parse(order.delivery).mob, orderId='JVF'+order.id;
  if(job.kind==='purchase'){
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(number));
    const phone=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
    return sendMeta(env,'Purchase','Purchase-'+orderId,{ph:[phone],client_user_agent:order.user_agent},order.amount,order.paid_at);
  }
  const template=job.kind==='reminder'?env.WHATSAPP_REMINDER_TEMPLATE:env.WHATSAPP_CONFIRMATION_TEMPLATE;
  if(!template || !env.WHATSAPP_PHONE_ID || !env.WHATSAPP_TOKEN || !env.META_GRAPH_VERSION)return false;
  if(job.kind==='reminder' && (order.state!=='PENDING_PAYMENT'||!order.reminder))return true;
  const response=await fetch('https://graph.facebook.com/'+env.META_GRAPH_VERSION+'/'+env.WHATSAPP_PHONE_ID+'/messages',{
    method:'POST',headers:{Authorization:'Bearer '+env.WHATSAPP_TOKEN,'Content-Type':'application/json'},
    body:JSON.stringify({messaging_product:'whatsapp',to:number,type:'template',template:{
      name:template,language:{code:env.WHATSAPP_TEMPLATE_LANGUAGE||'en'},
      components:[{type:'body',parameters:[orderId,String(order.amount)].map(text=>({type:'text',text}))}]
    }})
  });
  return response.ok;
}
export async function processFilterJobs(env) {
  const now=Date.now();
  const kinds=[];
  if(env.META_PIXEL_ID && env.META_CAPI_TOKEN && env.META_GRAPH_VERSION)kinds.push('purchase');
  if(env.WHATSAPP_PHONE_ID && env.WHATSAPP_TOKEN && env.META_GRAPH_VERSION){
    if(env.WHATSAPP_CONFIRMATION_TEMPLATE)kinds.push('confirmation');
    if(env.WHATSAPP_REMINDER_TEMPLATE)kinds.push('reminder');
  }
  if(!kinds.length)return;
  const db=env.DB;
  const rows=await db.prepare('SELECT * FROM filter_jobs WHERE delivered IS NULL AND due<=? AND kind IN ('+kinds.map(()=>'?').join(',')+') ORDER BY due LIMIT 24').bind(now,...kinds).all();
  for(const job of rows.results){
    const claim=await db.prepare('UPDATE filter_jobs SET due=? WHERE order_id=? AND kind=? AND due=? AND delivered IS NULL')
      .bind(now+600000,job.order_id,job.kind,job.due).run();
    if(!claim.meta.changes)continue;
    const order=await db.prepare('SELECT * FROM filter_orders WHERE id=?').bind(job.order_id).first();
    if(await sendJob(env,job,order))await db.prepare('UPDATE filter_jobs SET delivered=? WHERE order_id=? AND kind=?').bind(Date.now(),job.order_id,job.kind).run();
  }
}
export default {...worker,scheduled(event,env,ctx){ctx.waitUntil(processFilterJobs(env));}};
