import {captureFilterLead, ownedFilterOrder, markFilterPaid} from '../../../../lib/filter-orders';
import {sendMeta} from '../../../../lib/filter-meta';
import {run as executeSql} from '../../../../lib/store';
import {categories} from '../../../../lib/search-catalog';
import {validOtp} from '../../../../lib/totp';
import { randomBytes, createHmac } from 'node:crypto';
import {
 ownerCredentials, origin, check, hash, same, password, settings, saveSetting, productReviews, publishProductReview, unpublishProductReview, catalog, paymentKeys,
 statuses, rate, userInfo, listOrders, delivery, saveAddress, reserve, markPaid,
 findEmailUser, createEmailUser, addReset, resetPassword, removeAddress, orderByGateway,
 saveListingGallery, saveDiscounts, saveOrderGateway, updateOrderStatus, addProduct, productById, updateProductField
} from '../../../../lib/store';
import { identity,login,logout } from '../../../../lib/http';
import { verifyGoogleIdentity } from '../../../../lib/firebase-google';
import { findGoogleUser, createGoogleUser } from '../../../../lib/store';
const safeUser=async()=>{const id=await identity('user');check(id,'Pehle login karein.',401);return id;};
const checkoutOwner=async()=>{const id=(await identity('user'))||(await identity('guest'));check(id,'Checkout session expired. Open checkout again.',401);return id;};
const emailOK=e=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)&&e.length<=254;
const passOK=p=>typeof p==='string'&&p.length>=8&&p.length<=128&&/\d/.test(p);
const cleanText=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n;
async function gateway(route,keys,data){
 const response=await fetch('https://api.razorpay.com/v1/'+route,{method:data?'POST':'GET',headers:{Authorization:'Basic '+Buffer.from(keys.key+':'+keys.secret).toString('base64'),'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined,cache:'no-store'});
 check(response.ok,'Razorpay could not confirm the request. Please try again.',502);return response.json();
}
async function run(action,b,req){
 const s=await settings();
 const email=typeof b.email==='string'?b.email.trim().toLowerCase():'';
 if(['signup','login','owner','forgot','reset','google-login'].includes(action)){
   await rate(action+':'+(req.headers.get('cf-connecting-ip')||req.headers.get('x-real-ip')||'local'),80);
   if(email)await rate(action+':'+email);
 }
 switch(action){
  case 'filter-lead': {
    const uid=await checkoutOwner();
    await rate('filter-lead:'+uid,24);
    return captureFilterLead(uid,b,req);
  }
  case 'filter-pay': {
    const uid=await checkoutOwner();
    let row=await ownedFilterOrder(uid,b.orderId);
    if(row.state==='PAID')return {paid:true};
    const keys=await paymentKeys(s);
    check(keys,'Your details are saved. Online payment is currently unavailable.',503);
    if(!row.gateway){
      const order=await gateway('orders',keys,{amount:row.amount*100,currency:'INR',receipt:'JVF'+row.id});
      await executeSql('UPDATE filter_orders SET gateway=? WHERE id=? AND gateway IS NULL',order.id,row.id);
      row=await ownedFilterOrder(uid,b.orderId);
    }
    return {key:keys.key,gateway:row.gateway,amount:row.amount*100};
  }
  case 'filter-verify': {
    const row=await ownedFilterOrder(await checkoutOwner(),b.orderId), keys=await paymentKeys(s);
    check(keys && row.gateway && row.gateway===b.gateway && /^pay_\w+$/.test(b.payment),'Payment order invalid.');
    check(same(createHmac('sha256',keys.secret).update(row.gateway+'|'+b.payment).digest('hex'),b.signature),'Payment signature invalid.',403);
    const p=await gateway('payments/'+b.payment,keys);
    check(p.status==='captured' && p.order_id===row.gateway && p.currency==='INR' && p.id===b.payment,'Your payment is awaiting confirmation.',409);
    await markFilterPaid(row.gateway,p.id,p.amount);
    return {paid:true};
  }
  case 'filter-event': {
    check(['PageView','ViewContent','Lead','InitiateCheckout'].includes(b.event) && b.consent===true,'Invalid event.');
    await rate('filter-event:'+(req.headers.get('cf-connecting-ip')||'local'),100);
    const user={client_user_agent:req.headers.get('user-agent')||'',client_ip_address:req.headers.get('cf-connecting-ip')||undefined};
    let id=b.id, value;
    if(['Lead','InitiateCheckout'].includes(b.event)){
      const row=await ownedFilterOrder(await checkoutOwner(),b.orderId);
      check(row.analytics && (b.event==='Lead'||row.gateway),'Invalid order event.');
      id=b.event+'-JVF'+row.id; value=row.amount;
    }else check(typeof id==='string' && /^[a-zA-Z0-9-]{20,80}$/.test(id),'Invalid event ID.');
    await sendMeta(process.env,b.event,id,user,value);
    return {};
  }
  case 'start-guest':{
   if(await identity('user')||await identity('guest'))return {};
   await rate('guest:'+ (req.headers.get('cf-connecting-ip')||req.headers.get('x-real-ip')||'local'),30);
   const guest=await createEmailUser('guest:'+randomBytes(24).toString('hex'),'Guest',null);
   await login(guest.id,'guest',req.url);return {};
  }
  case 'google-login': {
    check(req.headers.get('origin') === origin(req.url), 'Request origin does not match SITE_URL.', 403);
    check(s.googleLogin, 'Google login abhi band hai.', 403);
    const account = await verifyGoogleIdentity(b.idToken);
    let user = await findGoogleUser(account.providerId);
    if (!user) {
      user = await createGoogleUser(account.email, account.name, account.providerId) || await findGoogleUser(account.providerId);
      check(user, 'Is email ka account pehle se hai. Email aur password se login karein.', 409);
    }
    await login(user.id, 'user', req.url);
    return {user: await userInfo(user.id), orders: await listOrders(user.id)};
  }
  case 'owner':{
    const {email:ownerEmail, secret, passwordHash:legacyHash, otpSecret} = ownerCredentials();
    check(ownerEmail && (secret || legacyHash), 'Owner sign-in is not configured.', 503);
    const denied = 'Incorrect owner email or password.';
    check(typeof b.pass === 'string' && b.pass.length > 0 && b.pass.length <= 256, denied, 401);
    check(same(email, ownerEmail), denied, 401);
    const matches = secret
      ? same(b.pass, secret)
      : same(password(b.pass, legacyHash.split('.')[0]), legacyHash);
    check(matches, denied, 401);
    if(otpSecret)check(validOtp(otpSecret,b.otp),'Check the authenticator code.',401);
    await login(1,'admin',req.url);return {};
  }
  case 'owner-logout':await logout('admin');return {};
  case 'logout':await logout('user');return {};
  case 'signup':{
    check(s.emailLogin&&emailOK(email)&&cleanText(b.name,120)&&passOK(b.pass),'Naam, email aur 8+ character ka password (1 number ke saath) daalein.');
    const r=await createEmailUser(email,b.name.trim(),password(b.pass));
    check(r?.id,'Is email se pehle se account hai.',409);await login(Number(r.id),'user',req.url);return {user:await userInfo(Number(r.id))};
  }
  case 'login':{
    const u=await findEmailUser(email);
    check(s.emailLogin&&u?.pass&&typeof b.pass==='string'&&b.pass.length<=128&&same(password(b.pass,u.pass.split('.')[0]),u.pass),'Email ya password galat hai.',401);
    await login(u.id,'user',req.url);return {user:await userInfo(u.id),orders:await listOrders(u.id)};
  }
  case 'forgot':{
    check(emailOK(email),'Email daalein.');check(process.env.RESEND_API_KEY&&process.env.RESET_EMAIL_FROM,'Reset email service configure karna baaki hai.',503);
    const u=await findEmailUser(email);
    if(u?.pass){
     const token=randomBytes(32).toString('hex');await addReset(hash(token),u.id,Date.now()+1800000);
     const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.RESET_EMAIL_FROM,to:[email],subject:'Jogi Veda password reset',text:'Apna password reset karein: '+origin(req.url)+'/reset-password#'+token})});
     check(response.ok,'Reset email bhejne me dikkat aayi.',502);
    }return {};
  }
  case 'reset':{
    check(passOK(b.pass),'Password me 8+ characters aur ek number chahiye.');
    await resetPassword(hash(b.token),password(b.pass));return {};
  }
  case 'address':{const uid=await safeUser();await saveAddress(uid,delivery(b.delivery,s.mobileMandatory));return {user:await userInfo(uid)};}
  case 'remove-address':{const uid=await safeUser();await removeAddress(uid,Number(b.id));return {user:await userInfo(uid)};}
  case 'checkout':{
   const uid=await checkoutOwner();let row=await reserve(uid,b);
   if(row.status!=='Payment pending')return {orderId:'JV'+row.id,complete:true,user:await userInfo(await identity('user')),orders:await listOrders(uid),products:(await catalog()).filter(x=>x.id===1||x.status==='Live')};
   const keys=await paymentKeys();check(keys,'Payment settings check karein.',503);
   if(!row.gateway){
    const g=await gateway('orders',keys,{amount:row.amount*100,currency:'INR',receipt:'JV'+row.id});
    row=await saveOrderGateway(row.id,g.id);
   }
   return {orderId:'JV'+row.id,key:keys.key,gateway:row.gateway,amount:row.amount*100};
  }
  case 'verify':{
   const uid=await checkoutOwner();const r=await orderByGateway(uid,String(b.gateway));
   const keys=await paymentKeys();check(r&&keys,'Payment order nahi mila.');
   check(/^pay_\w+$/.test(b.payment)&&same(createHmac('sha256',keys.secret).update(r.gateway+'|'+b.payment).digest('hex'),b.signature),'Payment signature invalid.',403);
   const p=await gateway('payments/'+b.payment,keys);
   check(p.status==='captured'&&p.order_id===r.gateway&&p.currency==='INR','Payment confirmation pending hai.',409);await markPaid(r.gateway,p.id,p.amount);return {orderId:'JV'+r.id,complete:true,user:await userInfo(await identity('user')),orders:await listOrders(uid),products:(await catalog()).filter(x=>x.id===1||x.status==='Live')};
  }
 }
 check(!!(await identity('admin')),'Owner login required.',403);
 switch(action){
  case 'status':{
    check(statuses.includes(b.status),'Select a valid status.');
    const r=/^JVF[1-9]\d*$/.test(b.id)
      ? await executeSql("UPDATE filter_orders SET fulfillment=? WHERE id=? AND state='PAID' AND ?<>'COD Collected'",b.status,Number(b.id.slice(3)),b.status)
      : await updateOrderStatus(Number(b.id),b.status);
    check(r.changes,'Order status cannot be changed.',409);break;
  }
  case 'list-reviews':
  case 'publish-review':
  case 'unpublish-review': {
    const id=Number(b.id);
    check(Number.isSafeInteger(id) && await productById(id),'Product not found.',404);
    if(action !== 'list-reviews'){
      check(typeof b.token==='string' && /^[0-9a-f-]{36}$/.test(b.token),'Invalid testimonial ID.');
      if(action==='publish-review'){
        check(cleanText(b.name,80) && cleanText(b.text,1200) && b.consent===true,'Enter the customer name and testimonial and confirm consent to publish.');
        await publishProductReview(id,b.token,b.name.trim(),b.text.trim());
      } else {
        await unpublishProductReview(id,b.token);
      }
    }
    return {reviews:await productReviews(id)};
  }
  case 'product-guide': {
    const id=Number(b.id);
    const existing=(await catalog()).find(p=>p.id===id);
    check(existing,'Product not found.',404);
    const limits={overview:1500, preparation:1800, directions:1800, studyTitle:180, studyUrl:600, studyNote:1500, reviewName:80, reviewText:1200, seoTitle:120, seoDescription:320};
    const category=b.guide?.category ?? existing.guide.category ?? '';
    check(category==='' || (typeof category==='string' && Object.hasOwn(categories,category)),'Select a valid shop category.');
    const guide={category};
    for (const [key, limit] of Object.entries(limits)) {
      const value=b.guide?.[key];
      check(typeof value==='string' && value.length<=limit,'A product guide field is missing or exceeds the character limit.');
      guide[key]=value.trim();
    }
    if (guide.studyUrl || guide.studyNote || guide.studyTitle) {
      check(URL.canParse(guide.studyUrl) && new URL(guide.studyUrl).protocol==='https:' && guide.studyTitle && guide.studyNote,'Enter an HTTPS link, title and summary for the study.');
    }
    if (guide.reviewName || guide.reviewText) {
      check(guide.reviewName && guide.reviewText && b.consent===true,'Enter the customer name, testimonial and consent to publish.');
    }
    await saveSetting('productGuide:'+id, guide);
    break;
  }
  case 'listing-gallery':await saveListingGallery(Number(b.id),b.version,b.photos);break;
  case 'discounts': await saveDiscounts(Number(b.id),b.defaultBps,b.overrides);break;
  case 'add-product':await addProduct();break;
  case 'product':{
    const fields=['name','pack','price','stock','status','img','ingredients'];check(fields.includes(b.field),'Unknown product field.');
    let v=b.value;const p=await productById(Number(b.id));check(p,'Product not found.',404);
    if(['price','stock'].includes(b.field)){v=Number(v);check(Number.isSafeInteger(v)&&v>=0&&v<=1000000,'Enter a whole number from 0 to 1,000,000 for price or stock.');}
    else check(typeof v==='string'&&v.length<=3000,'Enter product details within the character limit.');
    if(b.field==='img')check(!v||/^https:\/\/[^\s"]+$|^\/media\/[\w.-]+$|^\/api\/product-images\/[a-f0-9]{64}\.(jpg|png|webp)$/.test(v),'Enter an HTTPS image URL or a media library path.');
    const next={...p,[b.field]:v};check(['Live','Coming Soon'].includes(next.status),'Select a valid status.');
    if(next.status==='Live')check(next.name&&next.price>0&&(next.id===1||(next.img&&next.ingredients)),'Add the product name, image, price and ingredients before publishing.');
    await updateProductField(p.id,b.field,v);break;
  }
  case 'settings':{
    if(b.key==='content'){check(cleanText(b.value?.headline,260)&&cleanText(b.value?.announce,500),'Enter a headline and announcement.');await saveSetting('content',{headline:b.value.headline,announce:b.value.announce});}
    else if(b.key==='razorpay'){
      const v=b.value;
      check(!process.env.RAZORPAY_ENVIRONMENT || v?.mode===process.env.RAZORPAY_ENVIRONMENT,'Select the Razorpay mode configured for this Worker.');
      check(['test','live'].includes(v?.mode)&&typeof v.keyId==='string'&&(!v.keyId||/^rzp_(test|live)_\w+$/.test(v.keyId)),'Enter a valid Razorpay key ID.');
      const methods={};
      for(const k of ['upi','card','netbanking','wallet','cod'])methods[k]=v.methods?.[k]===true;
      await saveSetting('razorpay',{mode:v.mode,keyId:v.keyId,methods});
    }
    else {check(['cod','mobileMandatory','freeDelivery','emailLogin','googleLogin'].includes(b.key)&&typeof b.value==='boolean','Invalid setting.');await saveSetting(b.key,b.value);}break;
  }
  default:check(false,'Not found.',404);
 }
 const [products,storeSettings,orders]=await Promise.all([catalog(),settings(),listOrders()]);
 return {products,settings:storeSettings,orders};
}
export async function POST(req,{params}){
 const {action}=await params;
 const type=req.headers.get('content-type')?.split(';')[0].trim();
 const ownerForm=action==='owner' && type==='application/x-www-form-urlencoded';
 try{
  check(ownerForm || type==='application/json','JSON required.',415);
  const base=origin(req.url);
  if(ownerForm)check(req.headers.get('origin')===base,'Request origin does not match SITE_URL.',403);
  let source;try{source=new URL(req.headers.get('origin')||base);}catch{check(false,'Request origin does not match SITE_URL.',403);}
  check(source.origin===base,'Request origin does not match SITE_URL.',403);
  const raw=await req.text();check(raw.length<25000,'Request too large.',413);
  let body;try{body=ownerForm?Object.fromEntries(new URLSearchParams(raw)):JSON.parse(raw);}catch{check(false,'Invalid JSON.');}
  check(body && typeof body==='object' && !Array.isArray(body),'Invalid JSON.');
  const result=await run(action,body,req);
  if(ownerForm)return Response.redirect(new URL('/admin',base),303);
  return Response.json(result,{headers:{'Cache-Control':'no-store'}});
 }catch(e){
  if(ownerForm && [401,429,503].includes(e.status)){
    const reason={401:'invalid',429:'rate',503:'unavailable'}[e.status];
    return Response.redirect(new URL('/admin?login='+reason,origin(req.url)),303);
  }
  if(!e.status)console.error('Store request failed',e.name,e.code||'');return Response.json({error:e.status?e.message:action.startsWith('filter-')?'Your request could not be completed. Please try again.':'Request complete nahi hua. Dobara koshish karein.'},{status:e.status||500});}
}

