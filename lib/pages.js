import { readFileSync } from 'node:fs';
import path from 'node:path';
import routes from '../content/routes.json';
import meta from '../content/meta.json';
import { catalog,origin } from './store';
export {routes,meta};
export const esc = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cache=new Map();
export function fragment(name){
 if(!cache.has(name))cache.set(name,readFileSync(path.join(process.cwd(),'content',name+'.html'),'utf8'));
 return cache.get(name);
}
export function pageFor(url){
 const found=Object.keys(routes).find(k=>routes[k]===url&&!k.startsWith('file-'));
 if(found)return {id:found,...meta[found]};
 const match=/^\/products\/item-(\d+)(\/ingredients)?$/.exec(url);
 if(match){const p=catalog().find(x=>x.id===Number(match[1])&&x.id>1&&x.status==='Live');if(p)return {id:match[2]?'item-herbs':'item',title:p.name+(match[2]?' — Ingredients':''),description:p.ingredients,product:p};}
 return null;
}
export function publicUrls(){
 return [...Object.entries(routes).filter(([k])=>!['admin','account'].includes(k)&&!k.startsWith('file-')&&!k.startsWith('landing-')).map(([,p])=>p),...catalog().filter(p=>p.id>1&&p.status==='Live').flatMap(p=>['/products/item-'+p.id,'/products/item-'+p.id+'/ingredients'])];
}
export function itemBody(page){
 const p=page.product,url='/products/item-'+p.id;
 return '<section><div class="wrap"><h1>'+esc(page.title)+'</h1><div class="card">'+(page.id==='item-herbs'?'<p>'+esc(p.ingredients)+'</p><a class="btn btn-ghost" href="'+url+'">Product Page</a>':'<div class="grid2"><div class="img-frame"><img class="bottle-img" loading="lazy" style="width:100%" src="'+esc(p.img)+'" alt="'+esc(p.name)+'"/></div><div><p>'+esc(p.pack)+'</p><p class="pcard-price">₹'+p.price+' <span class="fd-badge">Free Delivery</span></p><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-primary" data-addcart="item-'+p.id+'">Add to Cart</button><a class="btn btn-ghost" href="'+url+'/ingredients">Ingredients Dekho</a></div></div></div>')+'</div></div></section>';
}
export function renderShop(markup,products){
 let index=0;
 const card=p=>'<article class="pcard"><div class="pcard-media"><a href="/products/item-'+p.id+'"><img class="bottle-img" style="width:100%" src="'+esc(p.img)+'" alt="'+esc(p.name)+'"></a></div><div class="pcard-body"><h3>'+esc(p.name)+'</h3><p class="p-detail">'+esc(p.pack)+'</p><p class="pcard-price">₹'+p.price+' <span class="fd-badge">Free Delivery</span></p><div class="pcard-actions"><a class="btn btn-ghost" href="/products/item-'+p.id+'">View Product</a><button class="btn btn-primary" data-addcart="item-'+p.id+'">Add to Cart</button></div></div></article>';
 const out=markup.replace(/<article class="pcard">[\s\S]*?<\/article>/g,original=>{
  const p=products[index++];if(index===1)return p.status==='Live'?original:'';
  return p?.status==='Live'?card(p):original;
 });
 const extra=products.slice(4).filter(p=>p.status==='Live').map(card).join('');
 const list=extra?out.replace(/(<\/article>)(\s*<\/div>\s*<h2)/,'$1'+extra+'$2'):out;
 if(products.filter(p=>p.status==='Live').length<2)return list;
 return list.replace(/(<div class="shop-tools"[\s\S]*?<\/div>)\s*<p class="small">[\s\S]*?<\/p>/,(_,tools)=>tools.replaceAll(' disabled','').replaceAll('class="disabled"','').replaceAll(' (abhi band hai)',''));
}
export function applyContent(text,s,primary){
 let out=text.replaceAll('₹499','₹'+primary.price);
 if(s.content.headline)out=out.replace(/(id="(?:homeHeadline|dashHeadline)">)[^<]*/g,(_,a)=>a+esc(s.content.headline));
 if(s.content.announce)out=out.replace(/(id="announceBar">)[\s\S]*?<\/div>/,(_,a)=>a+esc(s.content.announce)+'</div>');
 if(primary.name!=='Jogi Veda Natural Hair Oil — 100 ml')out=out.replaceAll('Jogi Veda Natural Hair Oil — 100 ml',()=>esc(primary.name));
 return out;
}

