import {fragment} from '../lib/pages';
export default function NotFound(){
 return <><header className="site"><div className="wrap header-in"><a className="wordmark" href="/"><img className="logo-img" src="/media/ae93859ce990d1cf.webp" alt="Jogi Veda"/></a><nav aria-label="मुख्य मेन्यू"><a href="/">होम</a> · <a href="/collections/all">दुकान</a> · <a href="/pages/contact">संपर्क</a></nav></div></header><main className="wrap"><section><h1>पेज नहीं मिला</h1><a className="btn btn-primary" href="/collections/all">दुकान देखें</a></section></main><div dangerouslySetInnerHTML={{__html:fragment('footer')}}/></>;
}
