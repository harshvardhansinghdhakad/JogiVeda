'use client';
import {useEffect,useRef,useState} from 'react';
import {filterMedia,filterName,filterPacks,filterPath} from '../../../lib/shower-filter';

const slides=[
  ['tap','Tap installation','Cutaway illustration of the filter fitted to a threaded tap'],
  ['video','Product video','Short video of the filter housing and cartridge'],
  ['cutaway','Filter layers','Cutaway view of the cartridge and filter media'],
  ['counter','Filter and cartridge','Chrome housing, white cartridge and original packaging'],
  ['kit','In the box','Filter, washer, thread tape and box'],
  ['chrome','Chrome finish','Close-up of the chrome filter body in hand'],
  ['cartridge','Replaceable cartridge','Open housing with the removable cartridge inside']
];
async function api(action,data={}){
  const r=await fetch('/api/store/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const body=await r.json();if(!r.ok)throw Error(body.error||'Please try again.');return body;
}
let loadingGateway;
function loadGateway(){
  if(window.Razorpay)return Promise.resolve();
  if(!loadingGateway)loadingGateway=new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='https://checkout.razorpay.com/v1/checkout.js';
    script.onload=resolve;script.onerror=()=>{script.remove();loadingGateway=null;reject(Error('The payment window could not load. Please try again.'));};
    document.head.appendChild(script);
  });
  return loadingGateway;
}
function enablePixel(pixel){
  if(!window.fbq){
    const f=window.fbq=function(){f.callMethod?f.callMethod.apply(f,arguments):f.queue.push(arguments);};
    f.queue=[];f.loaded=true;f.version='2.0';window._fbq=f;
    const s=document.createElement('script');s.async=true;s.src='https://connect.facebook.net/en_US/fbevents.js';document.head.appendChild(s);
  }
  window.fbq('init',pixel);
}
export default function FilterShop({pixel}){
  const [choice,setChoice]=useState('value'), [slide,setSlide]=useState(0), [error,setError]=useState(''), [busy,setBusy]=useState(false);
  const [analytics,setAnalytics]=useState(null);
  const dialog=useRef(null), track=useRef(null), intent=useRef(null), viewed=useRef(false), lock=useRef(false), lastCta=useRef(null);
  const pack=filterPacks.find(p=>p.id===choice);
  function event(name,orderId,amount){
    if(!pixel || !analytics)return;
    const id=orderId?name+'-'+orderId:crypto.randomUUID();
    window.fbq?.('track',name,{content_ids:['jv-shower-filter'],content_type:'product',...(amount?{value:amount,currency:'INR'}:{})},{eventID:id});
    if(name!=='Purchase')void api('filter-event',{event:name,id,orderId,consent:true}).catch(()=>{});
  }
  useEffect(()=>{
    const initial=new URLSearchParams(location.search).get('pack');
    if(filterPacks.some(p=>p.id===initial))setChoice(initial);
    try{const saved=localStorage.getItem('jv-filter-analytics');if(saved)setAnalytics(saved==='yes');}catch{}
  },[]);
  useEffect(()=>{
    if(!pixel||!analytics)return;
    enablePixel(pixel);event('PageView');
    function view(){if(!viewed.current){viewed.current=true;event('ViewContent');}}
    window.addEventListener('scroll',view,{once:true,passive:true});
    const gallery=track.current;gallery.addEventListener('pointerdown',view,{once:true});
    return ()=>{window.removeEventListener('scroll',view);gallery.removeEventListener('pointerdown',view);};
  },[analytics,pixel]);
  function consent(value){setAnalytics(value);try{localStorage.setItem('jv-filter-analytics',value?'yes':'no');}catch{}}
  function move(index){track.current.scrollTo({left:track.current.children[index].offsetLeft,behavior:'smooth'});}
  function openForm(e){lastCta.current=e.currentTarget;setError('');dialog.current.showModal();}
  function reopen(message){lock.current=false;setBusy(false);setError(message);if(!dialog.current.open)dialog.current.showModal();}
  function receipt(orderId){location.assign(filterPath+'/thank-you?order='+encodeURIComponent(orderId));}
  async function checkout(e){
    e.preventDefault();if(lock.current)return;
    lock.current=true;setBusy(true);setError('');
    const fields=Object.fromEntries(new FormData(e.currentTarget));
    const {name,mob,addr,city,pin}=fields, delivery={name,mob,addr,city,pin};
    const fingerprint=JSON.stringify([choice,delivery,!!fields.reminder,!!analytics]);
    if(intent.current?.fingerprint!==fingerprint)intent.current={fingerprint,nonce:crypto.randomUUID()};
    try{
      await api('start-guest');
      const lead=await api('filter-lead',{pack:choice,nonce:intent.current.nonce,delivery,reminder:!!fields.reminder,analytics:!!analytics});
      if(lead.paid){receipt(lead.orderId);return;}
      if(!intent.current.tracked){event('Lead',lead.orderId,pack.price);intent.current.tracked=true;}
      const payment=await api('filter-pay',{orderId:lead.orderId});if(payment.paid){receipt(lead.orderId);return;}
      await loadGateway();
      let verifying=false;
      const gateway=new window.Razorpay({key:payment.key,order_id:payment.gateway,amount:payment.amount,currency:'INR',name:'Jogi Veda',
        description:filterName+' · '+pack.name,prefill:{name,contact:mob},theme:{color:'#1e4d2b'},
        modal:{ondismiss:()=>{if(!verifying)reopen('Your delivery details are saved. You can retry payment for this pack.');}},
        handler:async result=>{
          verifying=true;
          try{await api('filter-verify',{orderId:lead.orderId,gateway:result.razorpay_order_id,payment:result.razorpay_payment_id,signature:result.razorpay_signature});
            event('Purchase',lead.orderId,pack.price);receipt(lead.orderId);
          }catch{receipt(lead.orderId);}
        }});
      dialog.current.close();gateway.open();event('InitiateCheckout',lead.orderId,pack.price);
    }catch(err){reopen(err.message);}
  }
  return <>
    <div className="grid2">
      <div className="filter-gallery"><div className="gallery-main filter-gallery-track" ref={track} onScroll={e=>setSlide(Math.round(e.currentTarget.scrollLeft/e.currentTarget.clientWidth))}>
        {slides.map(([key,title,alt],i)=><figure key={key}>{key==='video'&&slide===i?<video src={filterMedia+'demo.mp4'} poster={filterMedia+'video.webp'} preload="metadata" controls autoPlay muted playsInline aria-label={alt}/>:<img src={filterMedia+key+'.webp'} alt={alt} width="640" height="640" loading={i?'lazy':'eager'} fetchPriority={i?'auto':'high'}/>}</figure>)}
      </div><div className="thumbs filter-thumbs" aria-label="Product gallery">{slides.map(([key,title],i)=><button key={key} type="button" className={i===slide?'active':''} aria-label={title} aria-pressed={i===slide} onClick={()=>move(i)}><img src={filterMedia+key+'.webp'} alt="" width="52" height="52"/>{key==='video'&&<b aria-hidden="true">▶</b>}</button>)}</div><p className="small" aria-live="polite">{slides[slide]?.[1]}</p></div>
      <div className="filter-buy"><p className="small"><a href="/collections/all">Shop</a> / Bath care</p><h1>20-Stage Shower &amp; Tap Filter</h1><p>Fit the chrome housing between your shower arm and shower head, or attach it to a compatible threaded tap. The replaceable cartridge filters your bathing water as it flows.</p>
      <fieldset id="packs"><legend>Choose your prepaid pack</legend>{filterPacks.map(option=><label className="filter-option" key={option.id}><input type="radio" name="pack" checked={choice===option.id} onChange={()=>setChoice(option.id)}/><span><strong>{option.name}</strong><small>{option.contents}</small></span><span className="filter-price">₹{option.price.toLocaleString('en-IN')}<del>₹{option.mrp.toLocaleString('en-IN')}</del></span></label>)}</fieldset>
      <button className="btn btn-green btn-block" onClick={openForm}>Order Now · Pay via UPI / Card</button><p className="small">Free delivery · 7-day replacement · Secure Razorpay checkout</p></div>
    </div>
    {pixel && analytics===null && <aside className="filter-consent">Allow Meta to measure ad performance? <a href="/pages/privacy-policy">Privacy policy</a> <button onClick={()=>consent(true)}>Allow</button> <button onClick={()=>consent(false)}>Decline</button></aside>}
    <div className="sticky-cta filter-sticky"><span className="sc-price">{pack.name}<br/><strong>₹{pack.price.toLocaleString('en-IN')}</strong></span><button className="btn btn-green btn-block" onClick={openForm}>Order Now · Pay via UPI</button></div>
    <dialog className="card filter-dialog" ref={dialog} onCancel={e=>{if(busy)e.preventDefault();}} onClose={()=>lastCta.current?.focus({preventScroll:true})}>
      <div className="filter-dialog-head"><div><p className="small">Step 1 of 2</p><h2>Delivery details</h2></div><button type="button" aria-label="Close" disabled={busy} onClick={()=>dialog.current.close()}>×</button></div>
      <p><strong>{pack.name} · ₹{pack.price}</strong><br/>{pack.contents}</p>
      <form onSubmit={checkout}><label>Full name<input name="name" autoComplete="name" maxLength="120" required/></label>
      <label>WhatsApp or mobile number<input name="mob" type="tel" inputMode="numeric" autoComplete="tel-national" pattern="[6-9][0-9]{9}" maxLength="10" placeholder="10 digits" required/></label>
      <label>Street address<textarea name="addr" autoComplete="street-address" maxLength="600" required/></label>
      <div className="filter-fields"><label>City<input name="city" autoComplete="address-level2" maxLength="100" required/></label><label>PIN code<input name="pin" inputMode="numeric" autoComplete="postal-code" pattern="[0-9]{6}" maxLength="6" required/></label></div>
      <label className="filter-check"><input type="checkbox" name="reminder"/>Send me a WhatsApp reminder if I leave before paying.</label>
      <p className="small">We save your delivery details before opening the payment window. <a href="/pages/privacy-policy">Privacy policy</a></p>
      {error&&<p className="filter-error" role="alert">{error}</p>}<button className="btn btn-green btn-block" disabled={busy}>{busy?'Please wait…':'Proceed to Pay via UPI / Card'}</button></form>
    </dialog></>;
}
