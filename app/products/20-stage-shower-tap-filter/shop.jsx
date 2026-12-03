'use client';
import {useEffect,useRef,useState} from 'react';
import {filterMedia,filterName,filterPacks,filterPath} from '../../../lib/shower-filter';

const slides=[
  ['tap','नल पर फ़िटिंग','थ्रेड वाले नल पर फ़िल्टर की फ़िटिंग का चित्र'],
  ['video','असली वीडियो','कार्ट्रिज और हाउसिंग का असली वीडियो'],
  ['cutaway','अंदर की परतें','हाउसिंग के भीतर फ़िल्टर मीडिया का चित्र'],
  ['counter','असली फ़िल्टर','क्रोम फ़िल्टर, सफ़ेद कार्ट्रिज और उसका पैकेज'],
  ['kit','बॉक्स में','फ़िल्टर, वॉशर, टेफ़्लॉन टेप और पैकेज की असली फ़ोटो'],
  ['chrome','क्रोम फ़िनिश','हाथ में फ़िल्टर बॉडी का असली क्लोज़-अप'],
  ['cartridge','कार्ट्रिज','खुली हाउसिंग में बदली जा सकने वाली कार्ट्रिज']
];
async function api(action,data={}){
  const r=await fetch('/api/store/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const body=await r.json();if(!r.ok)throw Error(body.error||'कृपया दोबारा कोशिश करें।');return body;
}
let loadingGateway;
function loadGateway(){
  if(window.Razorpay)return Promise.resolve();
  if(!loadingGateway)loadingGateway=new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='https://checkout.razorpay.com/v1/checkout.js';
    script.onload=resolve;script.onerror=()=>{script.remove();loadingGateway=null;reject(Error('पेमेंट विंडो लोड नहीं हुई। दोबारा कोशिश करें।'));};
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
export default function FilterShop({pixel,whatsapp}){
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
        modal:{ondismiss:()=>{if(!verifying)reopen('आपकी जानकारी सेव है। इसी पैक का भुगतान फिर शुरू कर सकते हैं।');}},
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
    <section className="filter-hero">
      <div className="filter-gallery"><div className="filter-gallery-track" ref={track} onScroll={e=>setSlide(Math.round(e.currentTarget.scrollLeft/e.currentTarget.clientWidth))}>
        {slides.map(([key,title,alt],i)=><figure key={key}>{key==='video'&&slide===i?<video src={filterMedia+'demo.mp4'} poster={filterMedia+'video.webp'} preload="metadata" controls autoPlay muted playsInline aria-label={alt}/>:<img src={filterMedia+key+'.webp'} alt={alt} width="640" height="640" loading={i?'lazy':'eager'} fetchPriority={i?'auto':'high'}/>}</figure>)}
      </div><div className="filter-thumbs" aria-label="उत्पाद की तस्वीरें">{slides.map(([key,title],i)=><button key={key} type="button" aria-label={title} aria-pressed={i===slide} onClick={()=>move(i)}><img src={filterMedia+key+'.webp'} alt="" width="52" height="52"/>{key==='video'&&<b aria-hidden="true">▶</b>}</button>)}</div><p className="gallery-caption" aria-live="polite">{slides[slide]?.[1]}</p></div>
      <div className="filter-buy"><a className="filter-crumb" href="/collections/all">दुकान</a> <span className="filter-crumb"> / बाथ केयर</span><h1>20-Stage Shower<br/>&amp; Tap Filter</h1><p className="filter-intro">नहाने का पानी पहले छानें। क्रोम फ़िल्टर आपके शावर या थ्रेड वाले नल पर लगता है और रोज़ की स्किन व हेयर केयर का हिस्सा बन जाता है।</p>
      <fieldset id="packs"><legend>अपना प्रीपेड पैक चुनें</legend>{filterPacks.map(option=><label className="filter-option" key={option.id}><input type="radio" name="pack" checked={choice===option.id} onChange={()=>setChoice(option.id)}/><span><strong>{option.name}</strong><small>{option.contents}</small></span><span className="filter-price">₹{option.price.toLocaleString('en-IN')}<del>₹{option.mrp.toLocaleString('en-IN')}</del></span></label>)}</fieldset>
      <button className="filter-cta" onClick={openForm}>Order Now · Pay via UPI / Card</button><p className="filter-assurance">Razorpay checkout · मुफ़्त डिलीवरी · 7 दिन रिप्लेसमेंट</p></div>
    </section>
    {pixel && analytics===null && <aside className="filter-consent">क्या Meta के साथ विज्ञापन मापन की अनुमति है? <a href="/pages/privacy-policy">पूरी जानकारी</a> <button onClick={()=>consent(true)}>अनुमति दें</button> <button onClick={()=>consent(false)}>अभी नहीं</button></aside>}
    <a className="filter-whatsapp" href={whatsapp} target="_blank" rel="noreferrer">Tap Fit Check? <strong>WhatsApp</strong></a>
    <div className="filter-sticky"><span>{pack.name}<strong>₹{pack.price.toLocaleString('en-IN')}</strong></span><button className="filter-cta" onClick={openForm}>Order Now · Pay via UPI</button></div>
    <dialog className="filter-dialog" ref={dialog} onCancel={e=>{if(busy)e.preventDefault();}} onClose={()=>lastCta.current?.focus({preventScroll:true})}>
      <div className="filter-dialog-head"><div><p className="filter-label">चरण 1 / 2</p><h2>डिलीवरी का पता</h2></div><button type="button" aria-label="बंद करें" disabled={busy} onClick={()=>dialog.current.close()}>×</button></div>
      <p><strong>{pack.name} · ₹{pack.price}</strong><br/>{pack.contents}</p>
      <form onSubmit={checkout}><label>पूरा नाम<input name="name" autoComplete="name" maxLength="120" required/></label>
      <label>WhatsApp / मोबाइल नंबर<input name="mob" type="tel" inputMode="numeric" autoComplete="tel-national" pattern="[6-9][0-9]{9}" maxLength="10" placeholder="10 अंक" required/></label>
      <label>पूरा पता<textarea name="addr" autoComplete="street-address" maxLength="600" required/></label>
      <div className="filter-fields"><label>शहर<input name="city" autoComplete="address-level2" maxLength="100" required/></label><label>पिनकोड<input name="pin" inputMode="numeric" autoComplete="postal-code" pattern="[0-9]{6}" maxLength="6" required/></label></div>
      <label className="filter-check"><input type="checkbox" name="reminder"/>अधूरा भुगतान होने पर WhatsApp रिमाइंडर भेजें।</label>
      <p className="filter-assurance">अगले चरण से पहले ऑर्डर विवरण सेव होंगे। <a href="/pages/privacy-policy">Privacy policy</a></p>
      {error&&<p className="filter-error" role="alert">{error}</p>}<button className="filter-cta" disabled={busy}>{busy?'कृपया प्रतीक्षा करें…':'Proceed to Pay via UPI / Card'}</button></form>
    </dialog></>;
}
