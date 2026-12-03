import FilterDetails from '../products/20-stage-shower-tap-filter/details';
import FilterReceipt from '../products/20-stage-shower-tap-filter/receipt';
import {filterPacks,filterPath,filterName,filterFitMessage,filterMedia} from '../../lib/shower-filter';
import {cache} from 'react';
import {publicCms,contentBlocks,siteMarkup} from '../../lib/cms';
import {formatPrices} from '../../lib/pricing';
import { notFound, permanentRedirect } from 'next/navigation';
import { ownerCredentials,catalog,settings,userInfo,listOrders,origin,paymentKeys,adminUsers,productReviews } from '../../lib/store';
import {identity} from '../../lib/http';
import {pageFor,routes,fragment,licenceFooter,renderShop,glossaryProducts,categoryBody,itemBody,oilBody,applyContent} from '../../lib/pages';
import {productPath} from '../../lib/search-catalog';
import brand from '../../content/brand.json';
import oilSteps from '../../content/oil-steps.json';
import {herbs} from '../../lib/oil-herbs';
import Client from '../store-client';
import { productImages } from '../../lib/product-images';
export const dynamic='force-dynamic';
const safeJSON=x=>JSON.stringify(x).replace(/</g,'\\u003c');
async function resolve(params){
 const url='/'+((await params).slug||[]).join('/');
 const p=await pageFor(url);
 const alias={'/pages/faq':routes.faq,'/pages/18-jadi-bootiyan':routes.ingredients,'/pages/admin':'/admin','/admin.html':'/admin','/pages/account':'/account'};
 if(!p){const key=url.slice(1);if(Object.hasOwn(alias,url))permanentRedirect(alias[url]);if(Object.hasOwn(routes,key))permanentRedirect(routes[key]);notFound();}
 return {...p,url};
}
const pageContent=cache(async(path,preview)=>{
 if(preview && (!([path,'site','gallery'].includes(preview)) || !await identity('admin')))notFound();
 return publicCms(path,preview);
});
export async function generateMetadata({params,searchParams}){
 const p=await resolve(params);
 const preview=(await searchParams)?.cmsPreview;
 const cms=await pageContent(p.url,preview);
 const base=origin(), primary=(await catalog())[0];
 const product=p.product || (p.id==='product'?primary:null);
 const detail=['item','product'].includes(p.id);
 const privatePage=!!preview||['account','admin','filter-receipt'].includes(p.id)||p.id.startsWith('landing-')||(['product','hair-oil','hair-oil-en'].includes(p.id)&&primary.status!=='Live');
 const rawTitle=cms.page.title||(detail && product.guide.seoTitle)||p.title;
 const title=p.product && !/Jogi Veda|जोगी वेदा/i.test(rawTitle)?rawTitle+' | Jogi Veda':rawTitle;
 const description=formatPrices(cms.page.description||(detail && product.guide.seoDescription)||p.description,product||primary);
 const image=new URL(cms.page.shareImage||p.image||product?.img || (['home','shop','hair-oil','hair-oil-en'].includes(p.id)?primary.img:null) || brand.image,base).href;
 const url=base+p.url;
 return {metadataBase:new URL(base),title,description,
   ...(p.id==='home'?{verification:{google:process.env.GOOGLE_SITE_VERIFICATION,other:process.env.BING_SITE_VERIFICATION?{'msvalidate.01':process.env.BING_SITE_VERIFICATION}:undefined}}:{}),alternates:{canonical:url,...(['hair-oil','hair-oil-en'].includes(p.id)?{languages:{'hi-IN':base+routes['hair-oil'],'en-IN':base+routes['hair-oil-en']}}:{})},
   robots:privatePage?{index:false,follow:false}:{index:true,follow:true,googleBot:{index:true,follow:true,'max-image-preview':'large','max-snippet':-1}},
   openGraph:{type:p.id.endsWith('-guide')?'article':'website',locale:p.lang==='en-IN'||['hair-oil-en','admin'].includes(p.id)?'en_IN':'hi_IN',title,description,url,images:[image],siteName:'Jogi Veda'},
   twitter:{card:'summary_large_image',title,description,images:[image]}};

}
const Raw=({html})=><div style={{display:'contents'}} dangerouslySetInnerHTML={{__html:html}}/>;
export default async function Store({params,searchParams}){
 const p=await resolve(params),landing=p.id.startsWith('landing-'),admin=p.id==='admin'&&!!(await identity('admin'));
 const uid=await identity('user'),s=await settings(),all=await catalog(),primary=all[0];
 const query=await searchParams;
 const cms=await pageContent(p.url,query.cmsPreview);
 const requestedPack=query.pack;
 if(cms.page.title)p.title=cms.page.title;
 if(cms.page.description)p.description=cms.page.description;
 p.pack=['product','item'].includes(p.id) && typeof requestedPack==='string' && /^(?:[1-9]|10)$/.test(requestedPack) ? Number(requestedPack) : (p.id==='product'&&requestedPack===undefined?3:1);
 const products=all.filter(x=>admin||x.id===1||x.status==='Live');
 const isFilter=['shower-filter','filter-receipt'].includes(p.id);
 const announcement=isFilter||p.id==='shop'?'New Launch — '+filterName+' | From ₹'+filterPacks[0].price+' | Free Delivery':undefined;
 const state={...(isFilter?{supportMessage:filterFitMessage}:{}),...(p.id==='shop'?{filterPacks}:{}),contactPhone:cms.site.phone.replace(/\D/g,''),view:p.id,routes,settings:s,products,user:await userInfo(uid),orders:admin?await listOrders():uid?await listOrders(uid):[],users:admin?await adminUsers():[],admin,online:!!(await paymentKeys(s)),google:s.googleLogin};
 if(admin) state.imageUploads = Boolean(productImages());
 if(p.id==='item') p.product.reviews=await productReviews(p.product.id);
 let body=p.id==='category'?categoryBody(p):p.product?itemBody(p):fragment(p.id==='admin'&&!admin?'admin-gate':'pages/'+p.id,cms);
 if(p.id==='admin'&&!admin){
   const messages={invalid:'The email, password or authenticator code is incorrect.',rate:'Too many attempts. Try signing in again later.',unavailable:'Owner sign-in is currently unavailable.'};
   const message=Object.hasOwn(messages,query.login)?messages[query.login]:'';
   body=body.replace('{{ownerError}}',message?'<p role="alert">'+message+'</p>':'');
 }
 if(p.id==='admin'&&!admin&&ownerCredentials().otpSecret)body=body.replace('<button class="btn btn-green btn-block"','<div class="auth-field"><label for="admOtp">Authenticator code</label><input id="admOtp" name="otp" required inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6"></div><button class="btn btn-green btn-block"');
 if(p.id==='admin')return <main id="app" className="cms-admin" lang="en"><Raw html={applyContent(body,s,primary)}/>{admin&&<><div id="toast" className="toast" role="status"/><script type="application/json" id="store-state" dangerouslySetInnerHTML={{__html:safeJSON(state)}}/><Client admin/></>}</main>;
 if(p.id==='ingredients')body=glossaryProducts(body,all);
 if(p.id==='shop')body=renderShop(body,all);
 if(p.id==='product')body=oilBody(body,{...primary,reviews:await productReviews(primary.id)});
 let header=fragment('header',cms,{filter:isFilter,shop:p.id==='shop'}).replace('data-nav="'+p.id+'">'+({home:'Home',shop:'Shop','hair-oil':'Hair Oil',about:'About Us',faq:'FAQ',ingredients:'Ingredients',howto:'How to Use'}[p.id]??'')+'</a>','class="active" data-nav="'+p.id+'" aria-current="page">'+({home:'Home',shop:'Shop','hair-oil':'Hair Oil',about:'About Us',faq:'FAQ',ingredients:'Ingredients',howto:'How to Use'}[p.id]??'')+'</a>');
 const schema=[];
 const base=origin(), url=base+p.url;
 const entity=(type,fields)=>({'@context':'https://schema.org','@type':type,...fields});
 if(p.id==='shower-filter')schema.push(entity('Product',{name:filterName,description:p.description,image:[base+filterMedia+'tap.webp',base+filterMedia+'counter.webp'],offers:filterPacks.map(offer=>({'@type':'Offer',name:offer.name,price:offer.price,priceCurrency:'INR',url:url+'?pack='+offer.id}))}));
 const organization=base+'/#organization';
 if(['home','about','contact'].includes(p.id))schema.push({...brand.org,email:cms.site.email,telephone:cms.site.phone,contactPoint:{...brand.org.contactPoint,email:cms.site.email,telephone:cms.site.phone},address:cms.site.address===brand.location?brand.org.address:{'@type':'PostalAddress',name:cms.site.address,addressCountry:'IN'},sameAs:[cms.site.instagram,cms.site.youtube,cms.site.facebook],'@id':organization,url:base+'/',logo:base+brand.org.logo});
 if(p.id==='home')schema.push(entity('WebSite',{'@id':base+'/#website',url:base+'/',name:'Jogi Veda',alternateName:'जोगी वेदा',inLanguage:'hi-IN',publisher:{'@id':organization}}));
 if(['category','shop','hair-oil','hair-oil-en'].includes(p.id)){
   const listed=p.members||all.filter(x=>x.status==='Live'&&(p.id==='shop'||x.id===1));
   schema.push(entity('CollectionPage',{name:p.title,url,mainEntity:{'@type':'ItemList',itemListElement:listed.map((x,i)=>({'@type':'ListItem',position:i+1,name:x.name,url:base+productPath(x)})).concat(p.id==='shop'?[{'@type':'ListItem',position:listed.length+1,name:filterName,url:base+filterPath}]:[])}}));
 }
 if(['product','item'].includes(p.id)){
   const product=p.product||primary;
   const group = String(product.id);
   const description = product.guide.overview || (product.id===1 ? brand.product.description : product.ingredients);
   const image = new URL(product.img||brand.image,base).href;
   schema.push(entity('ProductGroup',{'@id':url+'#product',url,name:product.name,description,image,
     brand:brand.product.brand,productGroupID:group,variesBy:['https://schema.org/size'],
     hasVariant:product.offers.map(offer=>{
       const variantUrl=url+'?pack='+offer.pack;
       const size='Pack of '+offer.pack;
       return {'@type':'Product','@id':variantUrl+'#variant',url:variantUrl,name:product.name+' · '+size,
         size,sku:group+'-pack-'+offer.pack,brand:brand.product.brand,image,description,
         offers:{...brand.product.offers,url:variantUrl,price:offer.price,...(offer.original>offer.price?{priceSpecification:{'@type':'UnitPriceSpecification',priceType:'https://schema.org/StrikethroughPrice',price:offer.original,priceCurrency:'INR'}}:{}),availability:'https://schema.org/'+(product.stock>=offer.pack&&product.status==='Live'?'InStock':'OutOfStock')}};
     })}));
 }
 if(p.id.endsWith('-guide'))schema.push(entity('BlogPosting',{headline:p.title,description:p.description,mainEntityOfPage:url,inLanguage:'hi-IN',publisher:{'@type':'Organization',name:'Jogi Veda','@id':organization}}));
 if(['category','shop','hair-oil','product','item','item-herbs'].includes(p.id)){
   const crumbs=[['होम','/'],['दुकान',routes.shop]];
   if(p.id==='category')crumbs.push([p.label,p.url]);
   if(p.id==='hair-oil')crumbs.push(['हेयर ऑयल',routes['hair-oil']]);
   if(p.product || p.id==='product'){
     const current=p.product||primary;
     crumbs.push([current.name,productPath(current)]);
     if(p.id==='item-herbs')crumbs.push(['सामग्री',p.url]);
   }
   schema.push(entity('BreadcrumbList',{itemListElement:crumbs.map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:base+path}))}));
 }
 if(['product','ingredients'].includes(p.id))schema.push(entity('ItemList',{name:'जोगी वेदा हेयर ऑयल की सामग्री',numberOfItems:herbs.length,itemListElement:herbs.map(({hi,en,description},i)=>({'@type':'ListItem',position:i+1,name:hi+' · '+en,description}))}));
 if(p.id==='howto'||(p.id==='product'&&!primary.guide.directions))schema.push(entity('HowTo',{name:'जोगी वेदा हेयर ऑयल लगाने की विधि',inLanguage:'hi-IN',step:oilSteps.map(({name,text})=>({'@type':'HowToStep',name,text}))}));
 if(['product','faq'].includes(p.id))schema.push({'@context':'https://schema.org','@type':'FAQPage',mainEntity:cms.faq.filter(row=>(p.id==='faq'||row.product)&&!row.answer.includes('[FILL')).map(({question:name,answer:text})=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text:formatPrices(text,primary)}}))});
 const markup=(html,values={})=>siteMarkup(contentBlocks(applyContent(html,s,primary,p.pack,announcement),Object.fromEntries(Object.entries(values).filter(([,v])=>typeof v==='string').map(([k,v])=>[k,formatPrices(v,primary)]))),cms.site);
 return <><div className={landing?'landing-mode':undefined}>{!landing&&<Raw html={markup(header)}/>}<main id="app" lang={p.lang||(p.id==='hair-oil-en'?'en-IN':undefined)}>{p.id==='shower-filter'?<FilterDetails/>:p.id==='filter-receipt'?<FilterReceipt order={query.order}/>:<Raw html={markup(body,cms.page)}/>}</main>{landing?<footer className="wrap small"><p dangerouslySetInnerHTML={{__html:licenceFooter}}/></footer>:<Raw html={markup(fragment('footer'))}/>}<Raw html={markup(fragment('dialogs',cms,{filter:isFilter}))}/></div>{schema.map((v,i)=><script key={i} type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJSON(v)}}/>)}<script type="application/json" id="store-state" dangerouslySetInnerHTML={{__html:safeJSON(state)}}/><Client admin={admin}/></>;
}

