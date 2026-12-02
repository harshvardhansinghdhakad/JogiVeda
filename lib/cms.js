import brand from '../content/brand.json';
import {oilFaq,productFaq} from './oil-herbs';
import {routes,meta,pageFor,fragment,esc} from './pages';
import {productPath,searchPaths} from './search-catalog';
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
const editorPageNames={
 'return-policy':'Return and replacement policy','shipping-policy':'Shipping policy','privacy-policy':'Privacy policy','terms-of-service':'Terms of service',
 home:'Home',shop:'Shop',product:'Hair oil product page',about:'About us',ingredients:'Ingredients',
 howto:'How to use',faq:'Frequently asked questions',contact:'Contact',blog:'Hair care blog',
 'hair-fall-guide':'Guide to hair loss claims','herb-guide':'Guide to bhringraj and amla','oil-guide':'Guide to applying hair oil',
 'hair-oil':'Hair oil collection (Hindi)','hair-oil-en':'Hair oil collection (English)',
 'landing-hair-fall':'Campaign: Hair loss','landing-dandruff':'Campaign: Dandruff','landing-hair-growth':'Campaign: Hair growth',
 'landing-18-herbs':'Campaign: 18 herbs','landing-founder':'Campaign: Founder'
};
export async function editorIndex(products){
 const fixed=Object.entries(routes).filter(([k])=>meta[k]&&!['admin','account'].includes(k)&&!k.startsWith('file-')).map(([,path])=>path);
 const paths=[...new Set([...fixed,...searchPaths(products)])];
 const docs=await cmsRecords(paths);
 return {pages:[{key:'site',label:'Brand and contact details'},{key:'gallery',label:'Herb gallery'},...await Promise.all(paths.map(async path=>{const page=await pageFor(path);const label=editorPageNames[page.id]||(page.product?page.product.name+(page.id==='item-herbs'?' — Ingredients':''):path.split('/').pop().replaceAll('-',' '));return {key:path,label,title:docs[path]?.published?.title||page.title};}))]};
}
export async function editorDefinition(key){
 if(key==='site')return {defaults:siteDefaults,url:routes.contact};
 if(key==='gallery')return {defaults:{images:defaultGallery},url:routes.product+'#ingredients'};
 check(typeof key==='string'&&key.startsWith('/')&&key.length<250,'Select a page.');
 const p=await pageFor(key);
 check(p&&!['admin','account'].includes(p.id)&&!p.id.startsWith('file-'),'Page unavailable.',404);
 const product=p.product||(p.id==='product'?(await catalog())[0]:null);
 const isProduct=p.id==='item'||p.id==='product';
 const defaults={title:(isProduct&&product?.guide.seoTitle)||p.title,description:(isProduct&&product?.guide.seoDescription)||p.description,shareImage:''};
 const html=fragment('pages/'+p.id)||'';
 const labels={};
 for(const match of html.matchAll(editable)){defaults[match[3]]=match[4];labels[match[3]]=({p:'Paragraph',a:'Link text',span:'Text'}[match[1]]||'Heading');if(match[2].includes('homeHeadline'))defaults[match[3]]=(await settings()).content.headline||match[4];}
 if(p.id==='faq')defaults.questions=faqDefaults;
 return {defaults,labels,url:key};
}
function compareDraft(defaults,published,draft){
 const changes=[];
 for(const [field,fallback] of Object.entries(defaults)){
  const before=published?.[field]??fallback;
  const after=draft[field]??fallback;
  if(Array.isArray(fallback)){
   for(let i=0;i<Math.max(before.length,after.length);i++){
    const live=before[i]??null,next=after[i]??null;
    const properties=field==='images'?['url','alt']:['question','answer','product'];
    if(properties.some(k=>live?.[k]!==next?.[k]))changes.push({field,position:i+1,before:live,after:next});
   }
  }else if(before!==after)changes.push({field,before,after});
 }
 return changes;
}
export async function editorRead(key){
 const [definition,records]=await Promise.all([editorDefinition(key),cmsRecords([key])]);
 const record=records[key]||{version:0,published:{}};
 const changes=record.draft==null?[]:compareDraft(definition.defaults,record.published,record.draft);
 let priceReference=null;
 if(changes.length && (key.startsWith('/products/') || /\{\{(?:salePrice1|price[123])\}\}/.test(JSON.stringify(changes)))){
  const products=await catalog();
  const product=products.find(p=>productPath(p)===key||productPath(p)+'/ingredients'===key)||products[0];
  if(product)priceReference={name:product.name,offers:product.offers.map(({pack,price})=>({pack,price}))};
 }
 return {...definition,changes,priceReference,version:record.version,values:{...definition.defaults,...docValue(record,true)},hasDraft:record.draft!=null,canRestore:record.previous!=null};
}
export const mediaUrl=url=>typeof url==='string'&&(/^\/media\/[a-zA-Z0-9_-]+\.(?:webp|png|jpe?g)$/i.test(url)||/^\/api\/product-images\/[a-f0-9]{64}\.(jpg|png|webp)$/.test(url));
function validate(values,defaults){
 check(values&&typeof values==='object'&&!Array.isArray(values),'Invalid content.');
 const changes={};
 for(const [field,original] of Object.entries(defaults)){
  const v=values[field];
  if(field==='images'){
   check(Array.isArray(v)&&v.length>=1&&v.length<=16&&v.every(x=>mediaUrl(x?.url)&&typeof x.alt==='string'&&x.alt.trim()&&x.alt.length<=300),'Provide an image and alternative text for every gallery item.');
  }else if(field==='questions'){
   check(Array.isArray(v)&&v.length>=1&&v.length<=40&&v.every(x=>typeof x?.question==='string'&&x.question.trim()&&x.question.length<=250&&typeof x.answer==='string'&&x.answer.trim()&&x.answer.length<=2500&&typeof x.product==='boolean'),'Enter a question and answer for every FAQ.');
  }else{
   check(typeof v==='string'&&v.length<=({title:120,description:320,shareImage:500}[field]||4000)&&(field==='shareImage'||v.trim()),'A required field is empty or exceeds the character limit.');
   if(field==='shareImage'&&v)check(mediaUrl(v),'Select an image from the media library.');
   if(field==='email')check(/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(v),'Enter a valid email address.');
   if(field==='phone')check(/^\+91[- ]?\d{10}$/.test(v),'Enter +91 followed by a 10-digit phone number.');
   if(['instagram','youtube','facebook'].includes(field))check(URL.canParse(v)&&new URL(v).protocol==='https:','Enter an HTTPS URL.');
  }
  if(JSON.stringify(v)!==JSON.stringify(original))changes[field]=v;
 }
 return changes;
}
export async function editorWrite({key,version,operation,values}){
 const def=await editorDefinition(key),record=(await cmsRecords([key]))[key]||{version:0,published:{}};
 check(version===record.version,'This page has changed. Reopen it to load the latest version.',409);
 if(operation==='draft'){
  const draft=validate(values,def.defaults);
  if(compareDraft(def.defaults,record.published,draft).length)record.draft=draft;
  else delete record.draft;
 }
 else if(operation==='publish'){check(record.draft!=null,'Save a draft first.');record.previous=record.published;record.published=record.draft;delete record.draft;}
 else if(operation==='restore'){check(record.previous!=null,'No previous version is available.');[record.published,record.previous]=[record.previous,record.published];delete record.draft;}
 else check(false,'Invalid editing operation.');
 if(operation==='publish'||operation==='restore')record.publishedAt=new Date().toISOString();
 record.version++;
 await writeCmsRecord(key,version,record);
 return editorRead(key);
}
