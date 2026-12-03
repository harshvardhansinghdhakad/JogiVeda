import {origin} from '../../../lib/store';
import {publicCms} from '../../../lib/cms';
import {filterName, filterPath, filterStages, filterMedia, filterPacks} from '../../../lib/shower-filter';
import FilterShop from './shop';
import './filter.css';

export const dynamic='force-dynamic';
const headline='20-Stage Shower & Tap Filter | Jogi Veda';
const description='नहाने के पानी के लिए बदलने योग्य कार्ट्रिज वाला शावर फ़िल्टर। असली तस्वीरें, फिटिंग गाइड और ₹999 से शुरू होने वाले तीन प्रीपेड पैक देखें।';
export function generateMetadata(){
  const url=origin()+filterPath;
  return {title:headline,description,alternates:{canonical:url},openGraph:{title:headline,description,url,images:[origin()+filterMedia+'tap.webp']}};
}
const benefits=[
  ['परत-दर-परत छनाई','बारीक जाली और पीपी कॉटन पानी में तैरते रेत और जंग के कणों को रोकने के लिए हैं।'],
  ['क्लोरीन की गंध','कार्ट्रिज में नारियल के खोल का एक्टिवेटेड कार्बन, कैल्शियम सल्फाइट और KDF-55 है। असर पानी और बहाव पर निर्भर करता है।'],
  ['रोज़ की स्किन और हेयर केयर','फ़िल्टर आपके नहाने का पानी छानता है। त्वचा पर लगाने के लिए अलग से कोई उत्पाद नहीं चाहिए।'],
  ['हार्ड वॉटर वाले घरों के लिए','सफ़ेद निशान घुले खनिजों से बन सकते हैं। यह छोटा फ़िल्टर पूरे घर के वॉटर सॉफ़्टनर की जगह नहीं लेता।'],
  ['शावर या नल पर फिटिंग','मेल खाते थ्रेड और अडैप्टर के साथ मौजूदा शावर हेड या नल का इस्तेमाल जारी रखें।'],
  ['सिर्फ़ कार्ट्रिज बदलें','क्रोम हाउसिंग दोबारा इस्तेमाल करें। पानी की गुणवत्ता और इस्तेमाल के अनुसार लगभग 4–6 महीने में कार्ट्रिज जाँचें।']
];
const steps=[
 ['पानी बंद करें','शावर हेड या नल के सिरे का एरेटर खोलें। अडैप्टर और थ्रेड का आकार मिलाएँ।'],
 ['सील तैयार करें','वॉशर सही जगह रखें। ज़रूरत के अनुसार खुले पाइप थ्रेड पर टेफ़्लॉन टेप के 3–4 चक्कर लगाएँ।'],
 ['फ़िल्टर लगाएँ','हाउसिंग हाथ से कसें और शावर हेड वापस जोड़ें। पानी धीरे खोलकर जोड़ पर रिसाव जाँचें।'],
 ['पहले पानी चलाएँ','पहले इस्तेमाल से पहले 1–2 मिनट पानी बहने दें, ताकि कार्बन और मिनरल की ढीली धूल निकल जाए।']
];
const faqs=[
 ['क्या यह मेरे नल या शावर पर लगेगा?','थ्रेड वाले ओवरहेड शावर, हैंड शावर या हटने वाले एरेटर वाले नल पर फिटिंग मिलाएँ। संदेह हो तो नल के सिरे की फ़ोटो WhatsApp पर भेजें।'],
 ['क्या TDS कम होगा?','यह बाथ फ़िल्टर पीने के पानी का RO या TDS घटाने का उपकरण नहीं है। पानी में घुले खनिज रह सकते हैं।'],
 ['क्या गीज़र के साथ लगा सकते हैं?','फिटिंग से पहले अपने गीज़र और कार्ट्रिज की तापमान सीमा मिलाएँ। पानी का बहाव आपकी सप्लाई और कार्ट्रिज की स्थिति पर निर्भर करता है।'],
 ['डिलीवरी कब मिलेगी?','प्रीपेड पैक पर शिपिंग मुफ़्त है। सामान्यतः 24 घंटे में डिस्पैच और 3–5 कार्यदिवस में डिलीवरी का लक्ष्य है। ट्रैकिंग के लिए अपना ऑर्डर नंबर रखें।'],
 ['डैमेज या फिटिंग की समस्या हो तो?','डिलीवरी के 7 दिन के अंदर अपना ऑर्डर नंबर और पैकेज या फिटिंग की फ़ोटो के साथ Jogi Veda सपोर्ट से संपर्क करें।']
];
export default async function FilterPage(){
  const {site}=await publicCms(filterPath);
  const phone=site.phone.replace(/\D/g,'');
  const whatsapp='https://wa.me/'+phone+'?text='+encodeURIComponent('Hi, kya yeh 20-stage filter mere bathroom tap/shower mein fit hoga?');
  const schema={'@context':'https://schema.org','@type':'Product',name:filterName,description,image:[origin()+filterMedia+'tap.webp',origin()+filterMedia+'counter.webp'],offers:filterPacks.map(p=>({'@type':'Offer',name:p.name,price:p.price,priceCurrency:'INR',url:origin()+filterPath+'?pack='+p.id}))};
  return <div className="jv-filter">
    <div className="filter-strip">भारत भर में प्रीपेड डिलीवरी <span>·</span> फ़िटिंग किट हर पैक में शामिल</div>
    <header className="filter-nav"><a href="/" aria-label="Jogi Veda home"><img src="/media/ae93859ce990d1cf.webp" width="112" height="59" alt="Jogi Veda"/></a><nav><a href="/collections/all">दुकान</a><a href="#fit">फ़िटिंग गाइड</a><a href="#packs">पैक चुनें</a></nav></header>
    <main className="filter-wrap">
      <FilterShop pixel={process.env.META_PIXEL_ID||''} whatsapp={whatsapp}/>
      <section className="filter-story"><div><p className="filter-label">पानी और आपकी दिनचर्या</p><h2>नहाने के पानी में<br/>क्या फ़र्क पड़ता है?</h2><p>बाल धोते समय क्लोरीन जैसी गंध, नल पर सफ़ेद निशान और कभी-कभी पानी में मिट्टी के कण दिखते हैं? इनके कारण अलग हो सकते हैं। अपने पानी के हिसाब से फ़िल्टर चुनें।</p></div>
      <div className="benefit-grid">{benefits.map(([title,body])=><article key={title}><h3>{title}</h3><p>{body}</p></article>)}</div></section>
      <section className="filter-inside"><img src={filterMedia+'cutaway.webp'} loading="lazy" width="500" height="485" alt="हाउसिंग में लगी कार्ट्रिज की अलग-अलग परतों का चित्र"/><div><p className="filter-label">कार्ट्रिज के भीतर</p><h2>20 परतें, एक कार्ट्रिज</h2><p>बाहर स्टेनलेस स्टील की जाली है। उसके बीच कॉटन, कार्बन और मिनरल मीडिया की परतों से पानी गुज़रता है।</p><details><summary>सभी 20 स्टेज देखें</summary><ol>{filterStages.map((s,i)=><li key={i}>{s}</li>)}</ol></details></div></section>
      <section id="fit"><p className="filter-label">फ़िटिंग गाइड</p><h2>चार कदम में फ़िल्टर लगाएँ</h2><ol className="filter-steps">{steps.map(([t,b])=><li key={t}><h3>{t}</h3><p>{b}</p></li>)}</ol></section>
      <section className="filter-faq"><div><p className="filter-label">ऑर्डर से पहले</p><h2>अक्सर पूछे गए सवाल</h2></div><div>{faqs.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
    </main>
    <footer className="filter-footer"><div><strong>Jogi Veda</strong><p>{site.address}</p><a href={'tel:+'+phone}>{site.phone}</a> · <a href={'mailto:'+site.email}>{site.email}</a></div>
    <nav><a href="/pages/privacy-policy">Privacy</a><a href="/pages/terms-of-service">Terms</a><a href="/pages/shipping-policy">Shipping</a><a href="/pages/return-policy#filter-replacement">Replacement</a><a href="/pages/contact">Contact</a><p>Razorpay · UPI · Cards</p></nav></footer>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>
  </div>;
}
