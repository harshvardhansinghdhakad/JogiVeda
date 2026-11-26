import {validOtp} from '../../../../lib/totp';
import { randomBytes, createHmac } from 'node:crypto';
import { db, atomic, origin, check, hash, same, password, settings, saveSetting, catalog, paymentKeys, statuses, rate, userInfo, listOrders, delivery, saveAddress, reserve, markPaid } from '../../../../lib/store';
import { identity,login,logout } from '../../../../lib/http';
const safeUser=async()=>{const id=await identity('user');check(id,'Pehle login karein.',401);return id;};
const emailOK=e=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)&&e.length<=254;
const passOK=p=>typeof p==='string'&&p.length>=8&&p.length<=128&&/\d/.test(p);
const cleanText=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n;
async function gateway(route,keys,data){
 const response=await fetch('https://api.razorpay.com/v1/'+route,{method:data?'POST':'GET',headers:{Authorization:'Basic '+Buffer.from(keys.key+':'+keys.secret).toString('base64'),'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined,cache:'no-store'});
 check(response.ok,'Razorpay se confirmation nahi mila. Dobara koshish karein.',502);return response.json();
}
async function run(action,b,req){
 const sql=db(), s=settings();
 const email=typeof b.email==='string'?b.email.trim().toLowerCase():'';
 if(['signup','login','owner','forgot','reset'].includes(action)){
   rate(action+':'+(req.headers.get('x-real-ip')||'local'),80);
   if(email)rate(action+':'+email);
 }
 switch(action){
  case 'owner':{
    check(process.env.ADMIN_EMAIL&&process.env.ADMIN_PASSWORD_HASH,'Pehle npm run setup se owner banayein.',503);
    const expected=process.env.ADMIN_PASSWORD_HASH;
    check(typeof b.pass==='string'&&b.pass.length<=256&&same(email,process.env.ADMIN_EMAIL.toLowerCase())&&same(password(b.pass,expected.split('.')[0]),expected),'Owner email ya password galat hai.',401);
    if(process.env.ADMIN_TOTP_SECRET)check(validOtp(process.env.ADMIN_TOTP_SECRET,b.otp),'Authenticator code check karein.',401);
    await login(1,'admin');return {};
  }
  case 'owner-logout':await logout('admin');return {};
  case 'logout':await logout('user');return {};
  case 'signup':{
    check(s.emailLogin&&emailOK(email)&&cleanText(b.name,120)&&passOK(b.pass),'Naam, email aur 8+ character ka password (1 number ke saath) daalein.');
    const r=sql.prepare('INSERT OR IGNORE INTO users(email,name,pass) VALUES(?,?,?)').run(email,b.name.trim(),password(b.pass));
    check(r.changes,'Is email se pehle se account hai.',409);await login(Number(r.lastInsertRowid),'user');return {user:userInfo(Number(r.lastInsertRowid))};
  }
  case 'login':{
    const u=sql.prepare('SELECT id,pass FROM users WHERE email=?').get(email);
    check(s.emailLogin&&u?.pass&&typeof b.pass==='string'&&b.pass.length<=128&&same(password(b.pass,u.pass.split('.')[0]),u.pass),'Email ya password galat hai.',401);
    await login(u.id,'user');return {user:userInfo(u.id),orders:listOrders(u.id)};
  }
  case 'forgot':{
    check(emailOK(email),'Email daalein.');check(process.env.RESEND_API_KEY&&process.env.RESET_EMAIL_FROM,'Reset email service configure karna baaki hai.',503);
    const u=sql.prepare('SELECT id FROM users WHERE email=? AND pass IS NOT NULL').get(email);
    if(u){
     const token=randomBytes(32).toString('hex');sql.prepare('INSERT INTO reset VALUES(?,?,?)').run(hash(token),u.id,Date.now()+1800000);
     const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.RESET_EMAIL_FROM,to:[email],subject:'Jogi Veda password reset',text:'Apna password reset karein: '+origin()+'/reset-password#'+token})});
     check(response.ok,'Reset email bhejne me dikkat aayi.',502);
    }return {};
  }
  case 'reset':{
    check(passOK(b.pass),'Password me 8+ characters aur ek number chahiye.');
    atomic(tx=>{const r=tx.prepare('SELECT uid FROM reset WHERE token=? AND expires>?').get(hash(b.token),Date.now());check(r,'Reset link expire ho gaya hai.');
      tx.prepare('UPDATE users SET pass=? WHERE id=?').run(password(b.pass),r.uid);tx.prepare('DELETE FROM reset WHERE uid=?').run(r.uid);tx.prepare("DELETE FROM sessions WHERE role='user' AND uid=?").run(r.uid);});return {};
  }
  case 'address':{const uid=await safeUser();atomic(()=>saveAddress(uid,delivery(b.delivery,s.mobileMandatory)));return {user:userInfo(uid)};}
  case 'remove-address':{const uid=await safeUser();sql.prepare('DELETE FROM addresses WHERE uid=? AND id=?').run(uid,Number(b.id));return {user:userInfo(uid)};}
  case 'checkout':{
   const uid=await safeUser();let row=reserve(uid,b);
   if(row.status!=='Payment pending')return {orderId:'JV'+row.id,complete:true,user:userInfo(uid),orders:listOrders(uid),products:catalog().filter(x=>x.id===1||x.status==='Live')};
   const keys=paymentKeys();check(keys,'Payment settings check karein.',503);
   if(!row.gateway){
    const g=await gateway('orders',keys,{amount:row.amount*100,currency:'INR',receipt:'JV'+row.id});
    sql.prepare('UPDATE orders SET gateway=? WHERE id=? AND gateway IS NULL').run(g.id,row.id);
    row=sql.prepare('SELECT * FROM orders WHERE id=?').get(row.id);
   }
   return {orderId:'JV'+row.id,key:keys.key,gateway:row.gateway,amount:row.amount*100};
  }
  case 'verify':{
   const uid=await safeUser();const r=sql.prepare('SELECT * FROM orders WHERE uid=? AND gateway=?').get(uid,String(b.gateway));
   const keys=paymentKeys();check(r&&keys,'Payment order nahi mila.');
   check(/^pay_\w+$/.test(b.payment)&&same(createHmac('sha256',keys.secret).update(r.gateway+'|'+b.payment).digest('hex'),b.signature),'Payment signature invalid.',403);
   const p=await gateway('payments/'+b.payment,keys);
   check(p.status==='captured'&&p.order_id===r.gateway&&p.currency==='INR','Payment confirmation pending hai.',409);markPaid(r.gateway,p.id,p.amount);return {orderId:'JV'+r.id,complete:true,user:userInfo(uid),orders:listOrders(uid),products:catalog().filter(x=>x.id===1||x.status==='Live')};
  }
 }
 check(!!(await identity('admin')),'Owner login required.',403);
 switch(action){
  case 'status':{
    check(statuses.includes(b.status),'Status check karein.');
    const r=sql.prepare("UPDATE orders SET status=? WHERE id=? AND status NOT IN ('Payment pending','Cancelled') AND (payment='COD' OR ?<>'COD Collected')").run(b.status,Number(b.id),b.status);
    check(r.changes,'Order status cannot be changed.',409);break;
  }
  case 'add-product':sql.prepare("INSERT INTO products(name,pack,img,ingredients,stock,status) VALUES('','','','',0,'Coming Soon')").run();break;
  case 'product':{
    const fields=['name','pack','price','stock','status','img','ingredients'];check(fields.includes(b.field),'Unknown product field.');
    let v=b.value;const p=sql.prepare('SELECT * FROM products WHERE id=?').get(Number(b.id));check(p,'Product nahi mila.',404);
    if(['price','stock'].includes(b.field)){v=Number(v);check(Number.isSafeInteger(v)&&v>=0&&v<=1000000,'Price ya stock check karein.');}
    else check(typeof v==='string'&&v.length<=3000,'Product details check karein.');
    if(b.field==='img')check(!v||/^https:\/\/[^\s"]+$|^\/media\/[\w.-]+$/.test(v),'HTTPS image URL daalein.');
    const next={...p,[b.field]:v};check(['Live','Coming Soon'].includes(next.status),'Status check karein.');
    if(next.status==='Live')check(next.name&&next.price>0&&(next.id===1||(next.img&&next.ingredients)),'Publish karne se pehle naam, photo, price aur ingredients bharein.');
    sql.prepare('UPDATE products SET '+b.field+'=? WHERE id=?').run(v,p.id);break;
  }
  case 'settings':{
    if(b.key==='content'){check(cleanText(b.value?.headline,260)&&cleanText(b.value?.announce,500),'Headline aur announcement bharein.');saveSetting('content',{headline:b.value.headline,announce:b.value.announce});}
    else if(b.key==='razorpay'){const v=b.value;check(['test','live'].includes(v?.mode)&&typeof v.keyId==='string'&&(!v.keyId||/^rzp_(test|live)_\w+$/.test(v.keyId)),'Razorpay Key ID check karein.');const methods={};for(const k of ['upi','card','netbanking','wallet','cod'])methods[k]=v.methods?.[k]===true;saveSetting('razorpay',{mode:v.mode,keyId:v.keyId,methods});}
    else {check(['cod','mobileMandatory','freeDelivery','emailLogin','googleLogin'].includes(b.key)&&typeof b.value==='boolean','Invalid setting.');saveSetting(b.key,b.value);}break;
  }
  default:check(false,'Not found.',404);
 }
 return {products:catalog(),settings:settings(),orders:listOrders()};
}
export async function POST(req,{params}){
 try{
  check(req.headers.get('content-type')?.startsWith('application/json'),'JSON required.',415);
  let source;try{source=new URL(req.headers.get('origin')||origin());}catch{check(false,'Request origin does not match SITE_URL.',403);}
  check(source.origin===origin(),'Request origin does not match SITE_URL.',403);
  const raw=await req.text();check(raw.length<25000,'Request too large.',413);
  let body;try{body=JSON.parse(raw);}catch{check(false,'Invalid JSON.');}
  const {action}=await params;return Response.json(await run(action,body,req),{headers:{'Cache-Control':'no-store'}});
 }catch(e){if(!e.status)console.error('Store request failed',e.name,e.code||'');return Response.json({error:e.status?e.message:'Request complete nahi hua. Dobara koshish karein.'},{status:e.status||500});}
}

