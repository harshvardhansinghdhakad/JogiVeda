/* The server supplies only the data available to this session. */
const state=JSON.parse(document.getElementById('store-state').textContent);
const byId=id=>document.getElementById(id);
const value=id=>byId(id)?.value.trim()||'';
const getSettings=()=>state.settings, getProducts=()=>state.products, getUser=()=>state.user;
const getOrders=()=>state.orders, getUsers=()=>state.users;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
var currentView=state.view,qty=1,pendingAfterLogin=null,pendingDelivery=null,cart=[];
try{const saved=JSON.parse(localStorage.getItem('jv_cart')||'[]');if(Array.isArray(saved))cart=saved.filter(x=>typeof x==='string').slice(0,99);}catch{}
let busy=false,pendingIntent=null;
function queueAdd(label,n){addToCart(label,n);}
function navigate(view){window.location.assign(state.routes[view]||'/');}
function copyUrl(path){const url=location.origin+path;navigator.clipboard?.writeText(url).then(()=>showToast((state.admin?'URL copied: ':'URL copy ho gaya: ')+url)).catch(()=>showToast(url))||showToast(url);}
async function api(action,body={}){
 const r=await fetch('/api/store/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const data=await r.json();if(!r.ok)throw Error((state.admin&&r.status===500?'The request could not be completed. Try again.':data.error)||(state.admin?'Please try again.':'Dobara koshish karein.'));return data;
}
function bind(id,type,fn,errorId){
 byId(id)?.addEventListener(type, async e=>{
  if(type==='submit')e.preventDefault();if(errorId)hideErr(errorId);
  const btn=type==='submit'?e.submitter:e.currentTarget;
  if(btn)btn.disabled=true;
  try{await fn(e);}catch(err){if(errorId)showErr(errorId,err.message);else showToast(err.message);}
  finally{if(btn?.isConnected)btn.disabled=false;}
 });
}
function packSize(label){
 const match=label.match(/:pack-(\d+)$|^Pack of (\d+)\b/);
 return match ? Number(match[1]||match[2]) : 1;
}
function cartUnits(){ return cart.reduce((total,label)=>total+packSize(label),0); }
function cartRows(){
 const rows=new Map();
 for(const label of cart){
  const item=label.match(/^item-(\d+)/);
  const id=item?Number(item[1]):1, pack=packSize(label), key=id+'-'+pack;
  const existing=rows.get(key);
  if(existing){existing.qty++;continue;}
  const product=state.products.find(p=>p.id===id);
  const offer=product?.offers.find(o=>o.pack===pack);
  const price=product?.status==='Live' ? offer?.price : null;
  rows.set(key,{id,pack,qty:1,price,offer,label:(product?.name||'Product')+' — Pack of '+pack,cartLabel:label});
 }
 return [...rows.values()];
}
function cartTotal(){return cartRows().reduce((sum,row)=>sum+row.price*row.qty,0);}
function cartSummaryHtml(){
 return '<strong>Aapka Order</strong><br>'+cartRows().map(r=>esc(r.label)+' × '+r.qty+' — '+(r.price?window.jogiPriceLabel(r.offer,true)+' × '+r.qty+' = ₹'+r.price*r.qty:'Abhi uplabdh nahi hai')).join('<br>')+'<br><strong>Total: ₹'+cartTotal()+'</strong> • Free Delivery • 7 din me delivery';
}
function renderCart(){
 localStorage.setItem('jv_cart',JSON.stringify(cart));
 const count=byId('cartCount');if(count){count.textContent=cart.length;count.style.display=cart.length?'flex':'none';}
 byId('cartEmpty').style.display=cart.length?'none':'block';byId('cartFoot').style.display=cart.length?'block':'none';
 byId('cartItems').innerHTML=cartRows().map(r=>'<div class="card" style="padding:14px 16px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center"><span><strong>'+esc(state.products.find(p=>p.id===r.id)?.name||r.label)+'</strong><br>'+esc(r.label)+'<br><span class="small">'+(r.price?window.jogiPriceLabel(r.offer,true)+' × '+r.qty+' = ₹'+r.price*r.qty:'Abhi uplabdh nahi hai')+'</span></span><button type="button" class="btn btn-ghost btn-sm" data-remove-pack="'+esc(r.cartLabel)+'" aria-label="Remove one pack">−1</button></div>').join('');
 const unavailable=cartRows().some(row=>!row.price);
 byId('checkoutBtn').disabled=unavailable||cartUnits()>10;
 byId('cartTotal').textContent=!cart.length?'':cartUnits()>10?'Ek order mein adhiktam 10 units. Cart se kuch packs hataayein.':unavailable?'Cart mein ek product abhi uplabdh nahi hai.':'Total: ₹'+cartTotal()+' • Free Delivery • Delivery 7 din me';
}
function addToCart(label,n=1){
 if(cartUnits()+packSize(label)*n>10){showToast('Ek order mein adhiktam 10 units le sakte hain.');return false;}
 for(let i=0;i<n;i++)cart.push(label);renderCart();showToast('Pack of '+packSize(label)+' cart mein joda gaya.');return true;
}
async function doLogout(){await api('logout');navigate('home');}
async function authenticate(signup){
 const data=await api(signup?'signup':'login',signup?{name:value('suName'),email:value('suEmail'),pass:byId('suPass').value}:{email:value('liEmail'),pass:byId('liPass').value});
 finishLogin(data);
}
function finishLogin(data){
 state.user=data.user;state.orders=data.orders||[];updateAuthUI();renderAccount();closeAuth();
 const next=pendingAfterLogin;pendingAfterLogin=null;if(next)next();else showToast('Namaste, '+state.user.name);
}
async function loadRazorpay(){
 if(window.Razorpay)return;
 await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://checkout.razorpay.com/v1/checkout.js';script.onload=resolve;script.onerror=()=>reject(Error('Razorpay load nahi hua.'));document.head.append(script);});
}
function checkoutKey(payload){
 const fingerprint=JSON.stringify(payload);let saved;
 try{saved=JSON.parse(sessionStorage.getItem('jv_checkout'));}catch{}
 if(saved?.fingerprint===fingerprint)return saved.key;
 const key=crypto.randomUUID();sessionStorage.setItem('jv_checkout',JSON.stringify({fingerprint,key}));return key;
}
async function confirmOrder(){
 if(busy)return;busy=true;byId('payConfirmBtn').disabled=true;hideErr('payErr');
 try{
  if(cartUnits()>10)throw Error('Ek order mein adhiktam 10 units le sakte hain.');
  const selected=document.querySelector('[name=paymethod]:checked')?.value||'';
  if(!selected)throw Error('Payment method chunein.');
  const method=selected==='COD'?'COD':selected.replace(/^Razorpay \((.+)\)$/,'$1').toLowerCase();
  const items=cartRows().map(({id,qty,price,pack})=>({id,qty,price,pack}));
  if(items.some(i=>!i.price))throw Error('Cart mein ek product abhi uplabdh nahi hai.');
  const payload={items,method,delivery:pendingDelivery};
  if(method!=='COD')await loadRazorpay();
  if(!state.user)await api('start-guest');
  const data=await api('checkout',{...payload,nonce:checkoutKey({...payload,user:state.user?.id||'guest'})});
  let doneData=data;
  if(!data.complete)doneData=await new Promise((resolve,reject)=>{
    const checkout=new window.Razorpay({key:data.key,amount:data.amount,currency:'INR',name:'Jogi Veda',order_id:data.gateway,prefill:{name:pendingDelivery.name,email:state.user?.email,contact:pendingDelivery.mob},
    config:{display:{blocks:{chosen:{name:'Payment method',instruments:[{method}]}},sequence:['block.chosen'],preferences:{show_default_blocks:false}}},
    handler:async r=>{try{resolve(await api('verify',{gateway:data.gateway,payment:r.razorpay_payment_id,signature:r.razorpay_signature}));}catch(e){reject(e);}},modal:{ondismiss:()=>reject(Error('Payment pending hai. Isi order ke liye dobara koshish karein.'))}});checkout.open();
  });
  if(doneData?.user)state.user=doneData.user;
  if(doneData?.orders)state.orders=doneData.orders;
  if(doneData?.products)state.products=doneData.products;
  byId('checkoutDoneSummary').innerHTML='<strong>✓ Order Confirm Ho Gaya</strong><br>Order ID: '+esc(doneData.orderId)+'<br>'+cartSummaryHtml()+'<br>'+esc(pendingDelivery.name)+' • '+esc(pendingDelivery.city);
  byId('checkoutPayWrap').style.display='none';byId('checkoutDone').style.display='block';
  cart=[];renderCart();renderAccount();sessionStorage.removeItem('jv_checkout');
 }catch(e){showErr('payErr',e.message);}finally{busy=false;byId('payConfirmBtn').disabled=false;}
}
function startStore(){
 document.body.classList.toggle('landing-mode',currentView.startsWith('landing-'));
 renderCart();updateSticky();updateAuthUI();renderAccount();
 if(byId('shopSearch')){
  const grid=document.querySelector('#view-shop .shop-grid');
  function filterShop(){
   const query=byId('shopSearch').value.trim().toLowerCase(),pack=Number(byId('shopPack').value),limit=byId('shopMax').value;
   let count=0;
   for(const card of grid.querySelectorAll('article.pcard')){
    if(card.hasAttribute('data-filter-card')){
      const match=(card.textContent+' shower tap filter bathroom skin water hard water cartridge शावर फिल्टर').toLowerCase().includes(query) &&
        state.filterPacks.some((offer,index)=>(!pack||pack===index+1)&&(!limit||offer.price<=Number(limit)));
      card.hidden=!match;if(match)count++;continue;
    }
    const link=card.querySelector('a[href^="/products/"]');
    const id=Number(card.dataset.shopId||link?.getAttribute('href').match(/item-(\d+)/)?.[1]||1);
    const p=link&&state.products.find(p=>p.id===id&&p.status==='Live');
    const match=p&&[p.name,p.ingredients,p.pack].join(' ').toLowerCase().includes(query)&&p.offers.some(o=>(!pack||o.pack===pack)&&(!limit||o.price<=Number(limit)));
    card.hidden=p?!match:Boolean(query||pack||limit);if(match)count++;
   }
   byId('shopMatches').textContent=query||pack||limit?(count?count+' उत्पाद मिले।':'कोई उत्पाद नहीं मिला।'):'';
  }
  for(const id of ['shopSearch','shopPack','shopMax'])byId(id).addEventListener('input',filterShop);
 }
 const legacy=location.hash.slice(1).replace(/^\//,'');
 const old=Object.hasOwn(state.routes,legacy)?state.routes[legacy]:Object.values(state.routes).find(v=>v==='/'+legacy);
 if(currentView==='home'&&old&&old!=='/')location.replace(old+location.search);
 const q=new URLSearchParams(location.search);
 if(q.get('open')==='login')handleAuthHeaderClick();
 if(q.get('open')==='checkout'){if(cart.length)openDeliveryCheckout();else openCart();}
 if(q.has('message')){sessionStorage.removeItem('jv_pending_intent');sessionStorage.removeItem('jv_google_return');showToast(q.get('message'));}
 bind('emailSignupForm','submit',()=>authenticate(true),'emailSignupErr');bind('emailLoginForm','submit',()=>authenticate(false),'emailLoginErr');
 bind('googleBtn','click',async()=>{
  if(!state.google)throw Error('Google login abhi band hai.');
  const idToken=await window.jogiGoogleIdToken();
  finishLogin(await api('google-login',{idToken}));
 });
 if(q.get('google')!=='success'&&state.user&&sessionStorage.getItem('jv_pending_intent')){const intent=JSON.parse(sessionStorage.getItem('jv_pending_intent'));sessionStorage.removeItem('jv_pending_intent');if(intent?.label)addToCart(intent.label,intent.n||1);if(intent?.checkout)openDeliveryCheckout();}
 if(q.get('google')==='success'){const path=sessionStorage.getItem('jv_google_return');sessionStorage.removeItem('jv_google_return');if(path&&path.startsWith('/')&&!path.startsWith('//'))location.replace(path);}
 bind('forgotBtn','click',async()=>{await api('forgot',{email:value('liEmail')});const m=byId('forgotMsg');m.style.display='block';m.textContent='Agar account hai to reset link email par milega.';},'emailLoginErr');
 bind('addressForm','submit',async()=>{const r=await api('address',{delivery:{name:state.user.name,mob:cleanMobile(value('addrMobile')),addr:value('addrText'),city:value('addrCity'),pin:value('addrPin')}});state.user=r.user;renderAccount();byId('addressForm').reset();showToast('Address save ho gaya.');},'addrErr');
 document.addEventListener('click',async e=>{const el=e.target.closest('[data-deladdr]');if(!el)return;try{const a=state.user.addresses[Number(el.dataset.deladdr)];const r=await api('remove-address',{id:a.id});state.user=r.user;renderAccount();}catch(err){showToast(err.message);}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){pendingAfterLogin=null;closeAuth();closeCart();closeDeliveryCheckout();byId('mobileMenu')?.classList.remove('open');}});
 if(currentView==='shop')enableCatalogTools();
 if(state.admin)startAdmin();
}


function enableCatalogTools(){
 const search=document.querySelector('.shop-tools input:not(:disabled)');
 if(!search)return;
 const [category,sort]=document.querySelectorAll('.shop-tools select');
 const grid=document.querySelector('.shop-grid');
 const cards=[...grid.children];
 category.add(new Option('Available products','live'));category.add(new Option('Coming Soon','soon'));
 sort.add(new Option('Price — Low to High','asc'));sort.add(new Option('Price — High to Low','desc'));
 function apply(){
  const matching=cards.map((el,i)=>{const id=Number(el.querySelector('[data-addcart]')?.dataset.addcart?.replace('item-',''))||1;
   const live=!!el.querySelector('[data-addcart]');const price=state.products.find(p=>p.id===id)?.offers[0].price||0;
   el.hidden=!el.innerText.toLowerCase().includes(search.value.trim().toLowerCase())||(category.value==='live'&&!live)||(category.value==='soon'&&live);
   return {el,i,price:live?price:Infinity};
  });
  matching.sort((a,b)=>sort.value==='asc'?a.price-b.price:sort.value==='desc'?b.price-a.price:a.i-b.i);
  matching.forEach(x=>grid.append(x.el));
 }
 search.addEventListener('input',apply);sort.addEventListener('change',apply);category.addEventListener('change',apply);
}
