import {formatPrices,priceLabel} from './pricing';
import brand from '../content/brand.json';
import routes from '../content/routes.json';
import meta from '../content/meta.json';
import {productGuide, productPath} from './search-catalog';
import pagesHairOil from '../content/pages/hair-oil.html?raw';
import { catalog } from './store';
export {routes,meta};
export const esc = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
import adminGate from '../content/admin-gate.html?raw';
import dialogs from '../content/dialogs.html?raw';
import footer from '../content/footer.html?raw';
import header from '../content/header.html?raw';
import pagesAbout from '../content/pages/about.html?raw';
import pagesAccount from '../content/pages/account.html?raw';
import pagesAdmin from '../content/pages/admin.html?raw';
import pagesBlog from '../content/pages/blog.html?raw';
import pagesContact from '../content/pages/contact.html?raw';
import pagesFaq from '../content/pages/faq.html?raw';
import pagesHairFallGuide from '../content/pages/hair-fall-guide.html?raw';
import pagesHerbGuide from '../content/pages/herb-guide.html?raw';
import pagesHome from '../content/pages/home.html?raw';
import oilRoutine from '../content/oil-routine.html?raw';
import pagesHowto from '../content/pages/howto.html?raw';
import { herbs, ingredientAnswer } from './oil-herbs';
import herbProfiles from '../content/herb-profiles.html?raw';
import pagesIngredients from '../content/pages/ingredients.html?raw';
import pagesLanding18Herbs from '../content/pages/landing-18-herbs.html?raw';
import pagesLandingDandruff from '../content/pages/landing-dandruff.html?raw';
import pagesLandingFounder from '../content/pages/landing-founder.html?raw';
import pagesLandingHairFall from '../content/pages/landing-hair-fall.html?raw';
import pagesLandingHairGrowth from '../content/pages/landing-hair-growth.html?raw';
import pagesOilGuide from '../content/pages/oil-guide.html?raw';
import pagesProduct from '../content/pages/product.html?raw';
import pagesShop from '../content/pages/shop.html?raw';
const templates = {
 'admin-gate': adminGate,
 'dialogs': dialogs,
 'footer': footer,
 'header': header,
 'pages/about': pagesAbout,
 'pages/account': pagesAccount,
 'pages/admin': pagesAdmin,
 'pages/blog': pagesBlog,
 'pages/contact': pagesContact,
 'pages/faq': pagesFaq,
 'pages/hair-fall-guide': pagesHairFallGuide,
 'pages/herb-guide': pagesHerbGuide,
 'pages/home': pagesHome,
 'pages/howto': pagesHowto,
 'pages/ingredients': pagesIngredients,
 'pages/landing-18-herbs': pagesLanding18Herbs,
 'pages/landing-dandruff': pagesLandingDandruff,
 'pages/landing-founder': pagesLandingFounder,
 'pages/landing-hair-fall': pagesLandingHairFall,
 'pages/landing-hair-growth': pagesLandingHairGrowth,
 'pages/oil-guide': pagesOilGuide,
 'pages/product': pagesProduct,
 'pages/shop': pagesShop,
 'pages/hair-oil': pagesHairOil,
};
export const licenceDetails = 'AYUSH Lic. No.: MP-203-A | FSSAI Lic. No.: 27483956184974 | GMP Certified: NO';
export function fragment(name){
 const html = templates[name];
 if (!html) return;
 return html.replaceAll('{{licenceDetails}}', licenceDetails).replaceAll('{{businessAddress}}',()=>esc(brand.location))
   .replace('{{oilRoutine}}',()=>oilRoutine)
   .replaceAll('{{oilIngredients}}', () => ingredientAnswer)
   .replace(/{{herbChips(Dark|Light)}}/g, (_, theme) => herbs.map(({hi}) =>
     '<span class="chip '+(theme==='Light'?'light ':'')+'hi">'+esc(hi)+'</span>').join(''))
   .replace('{{herbProfiles}}', () => herbProfiles.replace('{{profileCards}}', () => herbs.map((herb, i) =>
     '<div class="herb"><span class="en">'+(i+1)+'. '+esc(herb.en)+'</span><h3 class="hi">'+esc(herb.hi)+'</h3><p>'+esc(herb.description)+'</p></div>').join('')));
}
export async function pageFor(url){
 const found=Object.keys(routes).find(k=>routes[k]===url&&!k.startsWith('file-'));
 if(found)return {id:found,...meta[found]};
 const match=/^\/products\/item-(\d+)(\/ingredients)?$/.exec(url);
 if(match){const p=(await catalog()).find(x=>x.id===Number(match[1])&&x.id>1&&x.status==='Live');if(p && String(p.id)===match[1])return {id:match[2]?'item-herbs':'item',title:match[2]?p.name+' की सामग्री':(p.guide.seoTitle||p.name),description:match[2]?p.name+' की सामग्री और विवरण। '+p.ingredients:(p.guide.seoDescription||p.guide.overview||[p.name,p.pack,p.ingredients].filter(Boolean).join(' · ')),product:p};}
 return null;
}
function packPicker(product, addButton) {
 const options=product.offers.map(o=>'<option value="'+o.pack+'">Pack of '+o.pack+' — '+priceLabel(o)+'</option>').join('');
 return '<div class="pack-picker" data-pack-product="'+product.id+'"><label>Pack chunein <select data-pack-select>'+options+'</select></label> <output data-pack-output>'+priceLabel(product.offers[0],true)+'</output>'+
   (addButton?' <button class="btn btn-primary" data-add-pack>Add to Cart</button>':'')+'</div>';
}

function packTable(product) {
 const rows=product.offers.map(o=>'<tr><td>Pack of '+o.pack+'</td><td>'+priceLabel(o,true)+'</td><td><button class="btn btn-primary btn-sm" data-addcart="item-'+product.id+':pack-'+o.pack+'">Add</button></td></tr>').join('');
 return '<table class="compare"><tr><th>Pack</th><th>Price</th><th></th></tr>'+rows+'</table>';
}
export function itemBody(page){
 const p=page.product,url=productPath(p);
 return '<section><div class="wrap"><h1>'+esc(page.id==='item'?p.name:page.title)+'</h1><div class="card">'+(page.id==='item-herbs'?'<p>'+esc(p.ingredients)+'</p><a class="btn btn-ghost" href="'+url+'">Product Page</a>':'<div class="grid2"><div class="img-frame"><img class="bottle-img" loading="lazy" style="width:100%" src="'+esc(p.img)+'" alt="'+esc(p.name)+'"/></div><div><p>'+esc(p.pack)+'</p>'+packPicker(p,true)+'</div></div>')+'</div>'+(page.id==='item'?guideBody(p):'')+'</div></section>';
}
export function oilBody(markup, product) {
 const sections = guideSections(product);
 return markup.replace('{{guideStart}}',()=>sections.before.join('')).replace('{{guideEnd}}',()=>sections.after.join(''));
}
function guideBody(product) {
 const sections = guideSections(product);
 return sections.before.concat(sections.after).join('');
}
function guideSections(product) {
 const guide = productGuide(product);
 const card = (id, title, html) => '<section class="guide-card" id="'+id+'"><h2>'+title+'</h2>'+html+'</section>';
 const paragraph = text => '<p>'+esc(text)+'</p>';
 const oil = product.id === 1;
 const before = [], after = [];
 if (guide.overview) before.push(card('overview','उत्पाद परिचय',paragraph(guide.overview)));
 if (guide.preparation) before.push(card('preparation','बनाने की विधि',paragraph(guide.preparation)));
 else if (oil) before.push(card('preparation','तेल कैसे तैयार होता है?', '<p>यह तेल परिवार के वैद्यों से मिले 18 जड़ी-बूटियों के नुस्खे से बनाया जाता है। अपनी बोतल का बैच नंबर देकर अधिक जानकारी माँग सकते हैं।</p><a href="/pages/contact">बैच के बारे में पूछें →</a>'));
 if (product.ingredients) before.push(card(oil?'label-ingredients':'ingredients','सामग्री',paragraph(product.ingredients)));
 if (guide.studyUrl) after.push(card('research','सामग्री पर शोध',paragraph(guide.studyNote)+'<a href="'+esc(guide.studyUrl)+'">'+esc(guide.studyTitle)+' ↗</a>'));
 if (guide.directions) {
   const directions = oil && !product.guide.directions ? oilRoutine : paragraph(guide.directions);
   after.push(card('directions','इस्तेमाल की विधि',directions));
 }
 const reviews = [...(product.reviews || [])];
 if (guide.reviewText) reviews.unshift({name:guide.reviewName,text:guide.reviewText});
 const review = reviews.length ? reviews.map(r=>'<blockquote>'+paragraph(r.text)+'<cite>'+esc(r.name)+'</cite></blockquote>').join('') : '<p>इस उत्पाद के लिए अभी कोई ग्राहक अनुभव प्रकाशित नहीं हुआ है।</p>';
 const subject = encodeURIComponent(product.name+' — मेरा अनुभव');
 after.push(card('experiences','ग्राहकों के अनुभव',review+'<a href="mailto:help@jogiveda.in?subject='+esc(subject)+'">अपना अनुभव भेजें →</a>'));
 return {before, after};
}
export function renderShop(markup,products){
 let index=0;
 const card=p=>'<article class="pcard"><div class="pcard-media"><a href="/products/item-'+p.id+'"><img class="bottle-img" style="width:100%" src="'+esc(p.img)+'" alt="'+esc(p.name)+'"></a></div><div class="pcard-body"><h3><a href="'+productPath(p)+'">'+esc(p.name)+'</a></h3><p class="p-detail">'+esc(p.pack)+'</p><p class="pcard-price">'+priceLabel(p.offers[0],true)+' <span class="fd-badge">Free Delivery</span></p><div class="pcard-actions"><a class="btn btn-ghost" href="/products/item-'+p.id+'">प्रोडक्ट देखें</a><button class="btn btn-primary" data-addcart="item-'+p.id+'">Add to Cart</button></div></div></article>';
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
 let out=formatPrices(text,primary,true)
   .replace('{{productPacks}}',()=>packPicker(primary,false))
   .replace('{{buyPacks}}',()=>packPicker(primary,true))
   .replace('{{shopPacks}}',()=>packTable(primary));
 if(primary.img)out=out.replaceAll('/media/988ac77651637a75.webp',()=>esc(primary.img));
 if(s.content.headline)out=out.replace(/(id="(?:homeHeadline|dashHeadline)">)[^<]*/g,(_,a)=>a+esc(s.content.headline));
 if(s.content.announce)out=out.replace(/(id="announceBar">)[\s\S]*?<\/div>/,(_,a)=>a+esc(s.content.announce)+'</div>');
 if(primary.name!=='Jogi Veda Natural Hair Oil — 100 ml')out=out.replaceAll('Jogi Veda Natural Hair Oil — 100 ml',()=>esc(primary.name));
 return out;
}

