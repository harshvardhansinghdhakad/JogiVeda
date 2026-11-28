import {formatPrices} from '../../lib/pricing';
import { notFound, permanentRedirect } from 'next/navigation';
import { catalog,settings,userInfo,listOrders,origin,paymentKeys,adminUsers } from '../../lib/store';
import {identity} from '../../lib/http';
import {pageFor,routes,fragment,licenceDetails,renderShop,itemBody,applyContent} from '../../lib/pages';
import brand from '../../content/brand.json';
import faq from '../../content/faq.json';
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
 const p=await resolve(params);const base=origin(),privatePage=['account','admin'].includes(p.id)||p.id.startsWith('landing-');
 const title=p.id==='home'?brand.title:p.title.includes('Jogi Veda')?p.title:p.title+' | Jogi Veda';
 const primary=(await catalog())[0];
 const description=formatPrices(p.id==='home'?brand.description:p.description, primary);
 const image=new URL(p.product?.img||brand.image,base).href;
 return {metadataBase:new URL(base),title,description,alternates:{canonical:base+p.url},robots:privatePage?{index:false,follow:false}:{index:true,follow:true},openGraph:{title,description,url:base+p.url,images:[image],siteName:'Jogi Veda'},twitter:{card:'summary_large_image',title,description,images:[image]}};
}
const Raw=({html})=><div style={{display:'contents'}} dangerouslySetInnerHTML={{__html:html}}/>;
export default async function Store({params}){
 const p=await resolve(params),landing=p.id.startsWith('landing-'),admin=p.id==='admin'&&!!(await identity('admin'));
 const uid=await identity('user'),s=await settings(),all=await catalog(),primary=all[0];
 const products=all.filter(x=>admin||x.id===1||x.status==='Live');
 const state={view:p.id,routes,settings:s,products,user:await userInfo(uid),orders:admin?await listOrders():uid?await listOrders(uid):[],users:admin?await adminUsers():[],admin,online:!!(await paymentKeys(s)),google:s.googleLogin};
 if(admin) state.imageUploads = Boolean(productImages());
 let body=p.product?itemBody(p):fragment(p.id==='admin'&&!admin?'admin-gate':'pages/'+p.id);
 if(p.id==='admin'&&!admin&&process.env.ADMIN_TOTP_SECRET)body=body.replace('<button class="btn btn-green btn-block"','<div class="auth-field"><label for="admOtp">Authenticator code</label><input id="admOtp" required inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6"></div><button class="btn btn-green btn-block"');
 if(p.id==='shop')body=renderShop(body,all);
 let header=fragment('header').replace('data-nav="'+p.id+'">'+({home:'Home',shop:'Shop',about:'About Us',faq:'FAQ',ingredients:'Ingredients',howto:'How to Use'}[p.id]??'')+'</a>','class="active" data-nav="'+p.id+'" aria-current="page">'+({home:'Home',shop:'Shop',about:'About Us',faq:'FAQ',ingredients:'Ingredients',howto:'How to Use'}[p.id]??'')+'</a>');
 const schema=[];
 if(p.id==='home'||p.id==='about')schema.push({...brand.org,url:origin(),logo:origin()+brand.org.logo});
 if(p.id==='product'||p.id==='item'){const product=p.product||primary;schema.push({...brand.product,name:product.name,description:p.product?.ingredients||brand.product.description,image:new URL(product.img||brand.image,origin()).href,offers:product.offers.map(o=>({...brand.product.offers,name:'Pack of '+o.pack,url:origin()+p.url,price:o.price,availability:'https://schema.org/'+(product.stock>=o.pack&&product.status==='Live'?'InStock':'OutOfStock')}))});}
 if(p.id==='faq')schema.push({'@context':'https://schema.org','@type':'FAQPage',mainEntity:faq.filter(([,a])=>!a.includes('[FILL')).map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text:formatPrices(text,primary)}}))});
 return <><div className={landing?'landing-mode':undefined}>{!landing&&<Raw html={applyContent(header,s,primary)}/>}<main id="app"><Raw html={applyContent(body,s,primary)}/></main>{landing?<footer className="wrap small"><p>{licenceDetails}</p></footer>:<Raw html={applyContent(fragment('footer'),s,primary)}/>}<Raw html={applyContent(fragment('dialogs'),s,primary)}/></div>{schema.map((v,i)=><script key={i} type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJSON(v)}}/>)}<script type="application/json" id="store-state" dangerouslySetInnerHTML={{__html:safeJSON(state)}}/><Client admin={admin}/></>;
}

