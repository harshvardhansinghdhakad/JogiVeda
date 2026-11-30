import {formatPrices} from '../../lib/pricing';
import { notFound, permanentRedirect } from 'next/navigation';
import { catalog,settings,userInfo,listOrders,origin,paymentKeys,adminUsers,productReviews } from '../../lib/store';
import {identity} from '../../lib/http';
import {pageFor,routes,fragment,licenceDetails,renderShop,itemBody,oilBody,applyContent} from '../../lib/pages';
import {productPath} from '../../lib/search-catalog';
import brand from '../../content/brand.json';
import {oilFaq as faq} from '../../lib/oil-herbs';
import Client from '../store-client';
import { productImages } from '../../lib/product-images';
export const dynamic='force-dynamic';
const safeJSON=x=>JSON.stringify(x).replace(/</g,'\\u003c');
async function resolve(params){
 const url='/'+((await params).slug||[]).join('/');
 const p=await pageFor(url);
 const alias={'/pages/admin':'/admin','/admin.html':'/admin','/pages/account':'/account'};
 if(!p){const key=url.slice(1);if(Object.hasOwn(alias,url))permanentRedirect(alias[url]);if(Object.hasOwn(routes,key))permanentRedirect(routes[key]);notFound();}
 return {...p,url};
}
export async function generateMetadata({params}){
 const p=await resolve(params);
 const base=origin(), primary=(await catalog())[0];
 const product=p.product || (p.id==='product'?primary:null);
 const detail=['item','product'].includes(p.id);
 const privatePage=['account','admin'].includes(p.id)||p.id.startsWith('landing-')||(['product','hair-oil'].includes(p.id)&&primary.status!=='Live');
 const rawTitle=(detail && product.guide.seoTitle)||p.title;
 const title=p.product && !/Jogi Veda|जोगी वेदा/i.test(rawTitle)?rawTitle+' | Jogi Veda':rawTitle;
 const description=formatPrices((detail && product.guide.seoDescription)||p.description,product||primary);
 const image=new URL(product?.img || (['home','shop','hair-oil'].includes(p.id)?primary.img:null) || brand.image,base).href;
 const url=base+p.url;
 return {metadataBase:new URL(base),title,description,alternates:{canonical:url},
   robots:privatePage?{index:false,follow:false}:{index:true,follow:true,googleBot:{index:true,follow:true,'max-image-preview':'large','max-snippet':-1}},
   openGraph:{type:p.id.endsWith('-guide')?'article':'website',locale:'hi_IN',title,description,url,images:[image],siteName:'Jogi Veda'},
   twitter:{card:'summary_large_image',title,description,images:[image]}};

}
const Raw=({html})=><div style={{display:'contents'}} dangerouslySetInnerHTML={{__html:html}}/>;
export default async function Store({params}){
 const p=await resolve(params),landing=p.id.startsWith('landing-'),admin=p.id==='admin'&&!!(await identity('admin'));
 const uid=await identity('user'),s=await settings(),all=await catalog(),primary=all[0];
 const products=all.filter(x=>admin||x.id===1||x.status==='Live');
 const state={view:p.id,routes,settings:s,products,user:await userInfo(uid),orders:admin?await listOrders():uid?await listOrders(uid):[],users:admin?await adminUsers():[],admin,online:!!(await paymentKeys(s)),google:s.googleLogin};
 if(admin) state.imageUploads = Boolean(productImages());
 if(p.id==='item') p.product.reviews=await productReviews(p.product.id);
 let body=p.product?itemBody(p):fragment(p.id==='admin'&&!admin?'admin-gate':'pages/'+p.id);
 if(p.id==='admin'&&!admin&&process.env.ADMIN_TOTP_SECRET)body=body.replace('<button class="btn btn-green btn-block"','<div class="auth-field"><label for="admOtp">Authenticator code</label><input id="admOtp" required inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6"></div><button class="btn btn-green btn-block"');
 if(p.id==='shop')body=renderShop(body,all);
 if(p.id==='product')body=oilBody(body,{...primary,reviews:await productReviews(primary.id)});
 let header=fragment('header').replace('data-nav="'+p.id+'">'+({home:'Home',shop:'Shop','hair-oil':'Hair Oil',about:'About Us',faq:'FAQ',ingredients:'Ingredients',howto:'How to Use'}[p.id]??'')+'</a>','class="active" data-nav="'+p.id+'" aria-current="page">'+({home:'Home',shop:'Shop','hair-oil':'Hair Oil',about:'About Us',faq:'FAQ',ingredients:'Ingredients',howto:'How to Use'}[p.id]??'')+'</a>');
 const schema=[];
 const base=origin(), url=base+p.url;
 const entity=(type,fields)=>({'@context':'https://schema.org','@type':type,...fields});
 const organization=base+'/#organization';
 if(['home','about','contact'].includes(p.id))schema.push({...brand.org,'@id':organization,url:base+'/',logo:base+brand.org.logo});
 if(p.id==='home')schema.push(entity('WebSite',{'@id':base+'/#website',url:base+'/',name:'Jogi Veda',alternateName:'जोगी वेदा',inLanguage:'hi-IN',publisher:{'@id':organization}}));
 if(['shop','hair-oil'].includes(p.id)){
   const listed=all.filter(x=>x.status==='Live'&&(p.id==='shop'||x.id===1));
   schema.push(entity('CollectionPage',{name:p.title,url,mainEntity:{'@type':'ItemList',itemListElement:listed.map((x,i)=>({'@type':'ListItem',position:i+1,name:x.name,url:base+productPath(x)}))}}));
 }
 if(['product','item'].includes(p.id)){
   const product=p.product||primary;
   schema.push({...brand.product,'@id':url+'#product',url,name:product.name,sku:String(product.id),
     description:product.guide.overview || (product.id===1?brand.product.description:product.ingredients),
     image:new URL(product.img||brand.image,base).href,
     offers:product.offers.map(o=>({...brand.product.offers,name:'Pack of '+o.pack,url,price:o.price,availability:'https://schema.org/'+(product.stock>=o.pack&&product.status==='Live'?'InStock':'OutOfStock')}))});
 }
 if(p.id.endsWith('-guide'))schema.push(entity('BlogPosting',{headline:p.title,description:p.description,mainEntityOfPage:url,inLanguage:'hi-IN',publisher:{'@type':'Organization',name:'Jogi Veda','@id':organization}}));
 if(['shop','hair-oil','product','item','item-herbs'].includes(p.id)){
   const crumbs=[['होम','/'],['दुकान',routes.shop]];
   if(p.id==='hair-oil')crumbs.push(['हेयर ऑयल',routes['hair-oil']]);
   if(p.product || p.id==='product'){
     const current=p.product||primary;
     crumbs.push([current.name,productPath(current)]);
     if(p.id==='item-herbs')crumbs.push(['सामग्री',p.url]);
   }
   schema.push(entity('BreadcrumbList',{itemListElement:crumbs.map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:base+path}))}));
 }
 if(p.id==='faq')schema.push({'@context':'https://schema.org','@type':'FAQPage',mainEntity:faq.filter(([,a])=>!a.includes('[FILL')).map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text:formatPrices(text,primary)}}))});
 return <><div className={landing?'landing-mode':undefined}>{!landing&&<Raw html={applyContent(header,s,primary)}/>}<main id="app"><Raw html={applyContent(body,s,primary)}/></main>{landing?<footer className="wrap small"><p>{licenceDetails}</p></footer>:<Raw html={applyContent(fragment('footer'),s,primary)}/>}<Raw html={applyContent(fragment('dialogs'),s,primary)}/></div>{schema.map((v,i)=><script key={i} type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJSON(v)}}/>)}<script type="application/json" id="store-state" dangerouslySetInnerHTML={{__html:safeJSON(state)}}/><Client admin={admin}/></>;
}

