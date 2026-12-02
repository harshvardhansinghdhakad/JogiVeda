import brand from '../content/brand.json';
import {oilFaq,productFaq} from './oil-herbs';
import {routes,meta,pageFor,fragment,esc} from './pages';
import {searchPaths} from './search-catalog';
import {catalog,settings,cmsRecords,writeCmsRecord,check} from './store';

export const defaultGallery=[
 {url:'/media/hair-oil-18-herbs-bottle-hi.webp',alt:'बीच में जोगी वेदा की 100 ml बोतल और उसके चारों ओर सभी 18 जड़ी-बूटियों के चित्र और हिंदी नाम'},
 {url:'/media/hair-oil-18-herbs-hi.webp',alt:'18 जड़ी-बूटियों की चित्र सूची, हिंदी और अंग्रेज़ी नामों के साथ'}
];
export const siteDefaults={address:brand.location,email:brand.org.email,phone:brand.org.telephone,instagram:brand.org.sameAs[0],youtube:brand.org.sameAs[1],facebook:brand.org.sameAs[2]};
const editable=/<(h[123]|p|span|a)([^>]* data-cms="(text\d+)"[^>]*)>([^<>]*)<\/\1>/g;
export function contentBlocks(html,values) {
 return html.replace(editable,(original,tag,attrs,key)=>Object.hasOwn(values,key)?'<'+tag+attrs+'>'+esc(values[key])+'</'+tag+'>':original);
}
export function siteMarkup(html,site){
 const phone=site.phone.replace(/\D/g,'');
 const replacements=new Map([[brand.location,site.address],[brand.org.email,site.email],['919893658240',phone],['9893658240',phone.slice(-10)],['+91-9893658240',site.phone],...brand.org.sameAs.map((v,i)=>[v,[site.instagram,site.youtube,site.facebook][i]])]);
 const pattern=[...replacements.keys()].sort((a,b)=>b.length-a.length).map(v=>v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
 return html.replace(new RegExp(pattern,'g'),v=>esc(replacements.get(v)));
}
export const faqDefaults=oilFaq.map(([question,answer])=>({question,answer,product:productFaq.some(([q])=>q===question)}));
export function docValue(record,preview){return (preview?record?.draft:null)??record?.published??{};}
export async function publicCms(path,previewKey){
 const keys=[...new Set([path,'site','gallery',routes.faq])];
 const records=await cmsRecords(keys);
 const value=k=>docValue(records[k],previewKey===k);
 return {page:value(path),site:{...siteDefaults,...value('site')},gallery:value('gallery').images,faq:value(routes.faq).questions||faqDefaults};
}
export async function editorIndex(products){
 const fixed=Object.entries(routes).filter(([k])=>meta[k]&&!['admin','account'].includes(k)&&!k.startsWith('file-')).map(([,path])=>path);
 const paths=[...new Set([...fixed,...searchPaths(products)])];
 const docs=await cmsRecords(paths);
 return {pages:[{key:'site',label:'ब्रांड और संपर्क'},{key:'gallery',label:'जड़ी-बूटियों की गैलरी'},...await Promise.all(paths.map(async path=>{const page=await pageFor(path);return {key:path,label:docs[path]?.published?.title||page.title};}))]};
}
export async function editorDefinition(key){
 if(key==='site')return {defaults:siteDefaults,url:routes.contact};
 if(key==='gallery')return {defaults:{images:defaultGallery},url:routes.product+'#ingredients'};
 check(typeof key==='string'&&key.startsWith('/')&&key.length<250,'पेज चुनें।');
 const p=await pageFor(key);
 check(p&&!['admin','account'].includes(p.id)&&!p.id.startsWith('file-'),'पेज उपलब्ध नहीं है।',404);
 const product=p.product||(p.id==='product'?(await catalog())[0]:null);
 const isProduct=p.id==='item'||p.id==='product';
 const defaults={title:(isProduct&&product?.guide.seoTitle)||p.title,description:(isProduct&&product?.guide.seoDescription)||p.description,shareImage:''};
 const html=fragment('pages/'+p.id)||'';
 const labels={};
 for(const match of html.matchAll(editable)){defaults[match[3]]=match[4];labels[match[3]]=({p:'अनुच्छेद',a:'लिंक का नाम',span:'पाठ'}[match[1]]||'शीर्षक');if(match[2].includes('homeHeadline'))defaults[match[3]]=(await settings()).content.headline||match[4];}
 if(p.id==='faq')defaults.questions=faqDefaults;
 return {defaults,labels,url:key};
}
export async function editorRead(key){
 const [definition,records]=await Promise.all([editorDefinition(key),cmsRecords([key])]);
 const record=records[key]||{version:0,published:{}};
 return {...definition,version:record.version,values:{...definition.defaults,...docValue(record,true)},hasDraft:record.draft!=null,canRestore:record.previous!=null};
}
export const mediaUrl=url=>typeof url==='string'&&(/^\/media\/[a-zA-Z0-9_-]+\.(?:webp|png|jpe?g)$/i.test(url)||/^\/api\/product-images\/[a-f0-9]{64}\.(jpg|png|webp)$/.test(url));
function validate(values,defaults){
 check(values&&typeof values==='object'&&!Array.isArray(values),'सामग्री सही नहीं है।');
 const changes={};
 for(const [field,original] of Object.entries(defaults)){
  const v=values[field];
  if(field==='images'){
   check(Array.isArray(v)&&v.length>=1&&v.length<=16&&v.every(x=>mediaUrl(x?.url)&&typeof x.alt==='string'&&x.alt.trim()&&x.alt.length<=300),'हर तस्वीर और उसका विवरण भरें।');
  }else if(field==='questions'){
   check(Array.isArray(v)&&v.length>=1&&v.length<=40&&v.every(x=>typeof x?.question==='string'&&x.question.trim()&&x.question.length<=250&&typeof x.answer==='string'&&x.answer.trim()&&x.answer.length<=2500&&typeof x.product==='boolean'),'हर सवाल और उसका जवाब भरें।');
  }else{
   check(typeof v==='string'&&v.length<=({title:120,description:320,shareImage:500}[field]||4000)&&(field==='shareImage'||v.trim()),'खाली या बहुत लंबा फ़ील्ड है।');
   if(field==='shareImage'&&v)check(mediaUrl(v),'मीडिया लाइब्रेरी से तस्वीर चुनें।');
   if(field==='email')check(/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(v),'सही ईमेल भरें।');
   if(field==='phone')check(/^\+91[- ]?\d{10}$/.test(v),'फ़ोन +91 और 10 अंकों में भरें।');
   if(['instagram','youtube','facebook'].includes(field))check(URL.canParse(v)&&new URL(v).protocol==='https:','HTTPS लिंक भरें।');
  }
  if(JSON.stringify(v)!==JSON.stringify(original))changes[field]=v;
 }
 return changes;
}
export async function editorWrite({key,version,operation,values}){
 const def=await editorDefinition(key),record=(await cmsRecords([key]))[key]||{version:0,published:{}};
 check(version===record.version,'पेज बदल गया है। उसे फिर खोलें।',409);
 if(operation==='draft')record.draft=validate(values,def.defaults);
 else if(operation==='publish'){check(record.draft!=null,'पहले ड्राफ्ट सहेजें।');record.previous=record.published;record.published=record.draft;delete record.draft;}
 else if(operation==='restore'){check(record.previous!=null,'पिछला संस्करण उपलब्ध नहीं है।');[record.published,record.previous]=[record.previous,record.published];delete record.draft;}
 else check(false,'अमान्य संपादन।');
 record.version++;
 await writeCmsRecord(key,version,record);
 return editorRead(key);
}
