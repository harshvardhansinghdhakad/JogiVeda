import {identity} from '../../../../lib/http';
import {first} from '../../../../lib/store';
import {filterPath} from '../../../../lib/shower-filter';
import '../filter.css';
export const metadata={title:'आपका फ़िल्टर ऑर्डर | Jogi Veda',robots:{index:false,follow:false}};
export default async function Receipt({searchParams}){
  const {order}=await searchParams, uid=await identity('user')||await identity('guest');
  const row=uid && /^JVF[1-9]\d*$/.test(order) ? await first('SELECT amount,state FROM filter_orders WHERE id=? AND uid=?',Number(order.slice(3)),uid):null;
  return <main className="filter-receipt"><img src="/media/ae93859ce990d1cf.webp" width="136" alt="Jogi Veda"/><h1>{row?.state==='PAID'?'धन्यवाद! आपका भुगतान मिल गया।':'भुगतान की पुष्टि बाकी है'}</h1>{row && <p>ऑर्डर <strong>{order}</strong> · ₹{row.amount}</p>}{row?.state!=='PAID' && <p>यदि पैसे कट गए हैं, कुछ देर बाद इसी पेज को रिफ़्रेश करें।</p>}<a href={filterPath}>फ़िल्टर की जानकारी</a> · <a href="/pages/contact">सपोर्ट</a></main>;
}
