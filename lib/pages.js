import {filterPath,filterName,filterMedia,filterDescription,filterSlides,filterPacks} from './shower-filter';
import {formatPrices,priceLabel,packDetail} from './pricing';
import brand from '../content/brand.json';
import oilListingPhotos from '../content/oil-listing-photos.json';
import routes from '../content/routes.json';
import meta from '../content/meta.json';
import {categories, categoryKey, liveCategories, productGuide, productPath} from './search-catalog';
import pagesHairOilEn from '../content/pages/hair-oil-en.html?raw';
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
import { herbs, herbId, listedHerbs, ingredientAnswer, oilFaq, productFaq } from './oil-herbs';
import oilSteps from '../content/oil-steps.json';
import herbGallery from '../content/herb-gallery.html?raw';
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
import policy0 from '../content/pages/return-policy.html?raw';
import policy1 from '../content/pages/shipping-policy.html?raw';
import policy2 from '../content/pages/privacy-policy.html?raw';
import policy3 from '../content/pages/terms-of-service.html?raw';
const templates = {
 'pages/terms-of-service':policy3,
 'pages/privacy-policy':policy2,
 'pages/shipping-policy':policy1,
 'pages/return-policy':policy0,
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
 'pages/hair-oil-en': pagesHairOilEn,
};
export const licenceDetails = 'AYUSH Lic. No.: MP-203-A | FSSAI Lic. No.: 27483956184974';
const stepsHtml = oilSteps.map(({name,text}) => '<li><div><h3>'+esc(name)+'</h3><p>'+esc(text)+'</p></div></li>').join('');
const routineHtml = oilRoutine.replace('{{oilSteps}}', () => stepsHtml);
function faqHtml(questions) {
 return questions.map(([question,answer]) => '<details class="faq"><summary>'+esc(question)+'</summary><div class="faq-body">'+esc(answer)+'</div></details>').join('');
}
export const licenceFooter = 'AYUSH Lic. No. MP-203-A · FSSAI Lic. No. 27483956184974 · <a href="/pages/about-us">ब्रांड और लाइसेंस की जानकारी</a>';
export function fragment(name,cms,options={}){
 const html = templates[name];
 if (!html) return;
 return html.replace('{{trustProduct}}',options.filter?'20-stage filtration':options.shop?'Fitting & product support':'100% Ayurvedic')
   .replace('{{trustPayment}}',options.filter?'Prepaid checkout':options.shop?'Secure checkout':'COD Available')
   .replace('{{trustDelivery}}',options.filter||options.shop?'Free delivery':'7 din&nbsp;me Delivery')
   .replace('{{waLabel}}',options.filter?'Check your fitting':'Founder/Support se baat karo')
   .replaceAll('{{licenceDetails}}', licenceDetails).replaceAll('{{licenceFooter}}', licenceFooter).replaceAll('{{businessAddress}}',()=>esc(brand.location))
   .replace('{{oilRoutine}}',()=>routineHtml)
   .replaceAll('{{oilSteps}}',()=>stepsHtml)
   .replaceAll('{{categoryChoices}}',()=>Object.keys(categories).map(key=>'<option value="'+key+'">'+esc(key[0].toUpperCase()+key.slice(1).replaceAll('-',' '))+'</option>').join(''))
   .replace('{{pageFaq}}',()=>faqHtml(cms?cms.faq.map(x=>[x.question,x.answer]):oilFaq))
   .replace('{{productFaq}}',()=>faqHtml(cms?cms.faq.filter(x=>x.product).map(x=>[x.question,x.answer]):productFaq))
   .replaceAll('{{oilIngredients}}', () => ingredientAnswer)
   .replace(/{{herbChips(Dark|Light)}}/g, (_, theme) => herbs.map(herb =>
     '<a class="chip '+(theme==='Light'?'light ':'')+'hi" href="'+routes.ingredients+'#'+herbId(herb)+'">'+esc(herb.hi)+'</a>').join(''))
   .replaceAll('{{herbGallery}}',()=>cms?.gallery?herbGallery.replace(/(<div class="herb-slides">)[\s\S]*?(<\/div><\/div>)/,(_,a,b)=>a+cms.gallery.map(x=>'<a href="'+esc(x.url)+'" aria-label="'+esc(x.alt)+'"><img src="'+esc(x.url)+'" loading="lazy" draggable="false" alt="'+esc(x.alt)+'"></a>').join('')+b):herbGallery)
   .replace('{{herbProfiles}}', () => herbProfiles.replace('{{profileCards}}', () => herbs.map((herb, i) =>
     '<div class="herb" id="'+herbId(herb)+'"><span class="en">'+(i+1)+'. '+esc(herb.en)+'</span><h3 class="hi">'+esc(herb.hi)+'</h3><p>'+esc(herb.description)+'</p></div>').join('')));
}
export async function pageFor(url){
 if(url===filterPath)return {id:'shower-filter',lang:'en-IN',title:filterName+' | Jogi Veda',description:filterDescription,image:filterMedia+'tap.webp'};
 if(url===filterPath+'/thank-you')return {id:'filter-receipt',lang:'en-IN',title:'Your filter order | Jogi Veda',description:'Check your filter payment status and order reference.'};
 const found=Object.keys(routes).find(k=>routes[k]===url&&!k.startsWith('file-'));
 if(found)return {id:found,...meta[found]};
 const category=url.startsWith('/collections/') ? url.slice('/collections/'.length) : '';
 if(Object.hasOwn(categories,category)){
   const members=(await catalog()).filter(p=>p.status==='Live' && categoryKey(p)===category);
   if(members.length){
     const [label,description]=categories[category];
     return {id:'category',category,members,label,title:label+' | Jogi Veda',description};
   }
 }
 const match=/^\/products\/item-(\d+)(\/ingredients)?$/.exec(url);
 if(match){const p=(await catalog()).find(x=>x.id===Number(match[1])&&x.id>1&&x.status==='Live');if(p && String(p.id)===match[1])return {id:match[2]?'item-herbs':'item',title:match[2]?p.name+' की सामग्री':(p.guide.seoTitle||p.name),description:match[2]?p.name+' की सामग्री और विवरण। '+p.ingredients:(p.guide.seoDescription||p.guide.overview||[p.name,p.pack,p.ingredients].filter(Boolean).join(' · ')),product:p};}
 return null;
}
function packPicker(product, addButton, pack = 1) {
 const selected = product.offers.find(o => o.pack === pack) || product.offers[0];
 const options=product.offers.map(o=>'<option value="'+o.pack+'"'+(o.pack===selected.pack?' selected':'')+'>Pack of '+o.pack+' — '+priceLabel(o)+'</option>').join('');
 return '<div class="pack-picker" data-pack-product="'+product.id+'"><label>Pack chunein <select data-pack-select>'+options+'</select></label> <output data-pack-output>'+priceLabel(selected,true)+'<br><small>'+packDetail(selected,product.offers)+'</small></output>'+
   (addButton?' <button class="btn btn-primary" data-add-pack>Add to Cart</button>':'')+'</div>';
}

function packTable(product) {
 const rows=product.offers.map(o=>'<tr><td><a href="'+productPath(product)+'?pack='+o.pack+'">Pack of '+o.pack+'</a></td><td>'+priceLabel(o,true)+'<br><small>'+packDetail(o,product.offers)+'</small></td><td><button class="btn btn-primary btn-sm" data-addcart="item-'+product.id+':pack-'+o.pack+'">Add</button></td></tr>').join('');
 return '<table class="compare"><tr><th>Pack</th><th>Price</th><th></th></tr>'+rows+'</table>';
}
export function itemBody(page){
 const p=page.product,url=productPath(p);
 return '<section><div class="wrap"><h1>'+esc(page.id==='item'?p.name:page.title)+'</h1><div class="card">'+(page.id==='item-herbs'?'<p>'+esc(p.ingredients)+'</p><a class="btn btn-ghost" href="'+url+'">Product Page</a>':'<div class="grid2"><div class="img-frame"><img class="bottle-img" loading="lazy" style="width:100%" src="'+esc(p.img)+'" alt="'+esc(p.name)+'"/></div><div><p>'+esc(p.pack)+'</p>'+packPicker(p,true,page.pack)+'</div></div>')+'</div>'+(page.id==='item'?guideBody(p):'')+'</div></section>';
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
 if (product.ingredients) {
   const related=oil?[]:listedHerbs(product).map(herb=>'<a href="'+routes.ingredients+'#'+herbId(herb)+'">'+esc(herb.hi)+'</a>');
   const links=related.length?'<p>जड़ी-बूटियों की पहचान · '+related.join(', ')+'</p>':'';
   before.push(card(oil?'label-ingredients':'ingredients','सामग्री',paragraph(product.ingredients)+links));
 }
 if (guide.studyUrl) after.push(card('research','सामग्री पर शोध',paragraph(guide.studyNote)+'<a href="'+esc(guide.studyUrl)+'">'+esc(guide.studyTitle)+' ↗</a>'));
 if (guide.directions) {
   const directions = oil && !product.guide.directions ? routineHtml : paragraph(guide.directions);
   after.push(card('directions','इस्तेमाल की विधि',directions));
 }
 const reviews = [...(product.reviews || [])];
 if (guide.reviewText) reviews.unshift({name:guide.reviewName,text:guide.reviewText});
 const review = reviews.length ? reviews.map(r=>'<blockquote>'+paragraph(r.text)+'<cite>'+esc(r.name)+'</cite></blockquote>').join('') : '<p>इस उत्पाद के लिए अभी कोई ग्राहक अनुभव प्रकाशित नहीं हुआ है।</p>';
 const subject = encodeURIComponent(product.name+' — मेरा अनुभव');
 after.push(card('experiences','ग्राहकों के अनुभव',review+'<a href="mailto:help@jogiveda.in?subject='+esc(subject)+'">अपना अनुभव भेजें →</a>'));
 return {before, after};
}
export function glossaryProducts(markup,products) {
 const links=products.filter(p=>p.id!==1 && p.status==='Live').flatMap(p=>{
   const matches=listedHerbs(p);
   if(!matches.length)return [];
   return ['<li><a href="'+productPath(p)+'">'+esc(p.name)+'</a> · '+matches.map(herb=>esc(herb.hi)).join(', ')+'</li>'];
 });
 return markup.replace('{{relatedProducts}}',()=>links.length?'<h2>इन जड़ी-बूटियों वाले अन्य उत्पाद</h2><ul>'+links.join('')+'</ul>':'');
}
const oilPhotoDetails = new Map(oilListingPhotos.map(photo => [photo.url, photo]));
function listingGallery(name, path, photos) {
 const multiple = photos.length > 1;
 const slides = photos.map(({url, alt, anchor}, index) =>
   '<a href="'+esc(path+(anchor || ''))+'"><img src="'+esc(url)+'" alt="'+esc(alt)+'" loading="'+(index ? 'lazy' : 'eager')+'"></a>'
 ).join('');
 const buttons = multiple ? '<button class="pcard-prev" type="button" aria-label="Previous photo of '+esc(name)+'">&#8249;</button>'+
   '<button class="pcard-next" type="button" aria-label="Next photo of '+esc(name)+'">&#8250;</button>'+
   '<div class="pcard-dots" aria-hidden="true">'+photos.map((_,i)=>i ? '<span></span>' : '<span class="on"></span>').join('')+'</div>' : '';
 return '<div class="pcard-media"'+(multiple ? ' data-pcard-carousel role="region" aria-label="'+esc(name)+' photos"' : '')+'><div class="pcard-track">'+slides+'</div>'+buttons+'</div>';
}
function listingActions(path, detailLabel, cartLabel) {
 const label = esc(cartLabel);
 return '<div class="pcard-actions"><a class="btn btn-green" href="'+esc(path)+'">'+esc(detailLabel)+'</a>'+
   '<button type="button" class="btn btn-ghost" data-addcart="'+label+'">Add to Cart</button>'+
   '<button type="button" class="btn btn-ghost" data-buynow="'+label+'">Buy Now</button></div>';
}
function catalogGallery(product) {
 const oil = product.id === 1;
 const cover = product.img || (oil ? oilListingPhotos[0].url : '');
 const urls = [...new Set([cover, ...product.gallery].filter(Boolean))];
 const photos = urls.map((url, index) => (oil && oilPhotoDetails.get(url)) || {url, alt:product.name+' — photo '+(index+1)});
 return listingGallery(product.name, productPath(product), photos);
}
export function categoryBody(page){
 const cards=page.members.map(p=>{
   const path=productPath(p);
   return '<article class="pcard">'+catalogGallery(p)+'<div class="pcard-body"><h2><a href="'+path+'">'+esc(p.name)+'</a></h2><p>'+esc(p.pack)+'</p><p class="pcard-price">'+priceLabel(p.offers[0],true)+'</p>'+listingActions(path,'उत्पाद और उपयोग देखें','item-'+p.id)+'</div></article>';
 });
 return '<section><div class="wrap"><a href="'+routes.shop+'">सभी उत्पाद</a><h1>'+esc(page.label)+'</h1><p>'+esc(page.description)+'</p><div class="shop-grid">'+cards.join('')+'</div></div></section>';
}
export function renderShop(markup,products){
 const photos = filterSlides.filter(([key])=>key!=='video').map(([key,,alt])=>({url:filterMedia+key+'.webp', alt}));
 const oil = products.find(p=>p.id===1);
 markup=markup.replace('{{filterName}}',()=>esc(filterName))
   .replace('{{filterGallery}}',()=>listingGallery(filterName,filterPath,photos))
   .replace('{{filterPackOptions}}',()=>filterPacks.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+' · ₹'+p.price.toLocaleString('en-IN')+'</option>').join(''))
   .replace('{{filterActions}}',()=>listingActions(filterPath,'View filter & packs','filter:'+filterPacks[0].id))
   .replace('{{oilActions}}',()=>listingActions(routes.product,'View hair oil','item-1'))
   .replace('{{oilGallery}}',()=>oil ? catalogGallery(oil) : '');
 const links=liveCategories(products).map(key=>'<a href="/collections/'+key+'">'+esc(categories[key][0])+'</a>');
 markup=markup.replace('{{categoryLinks}}',()=>links.join(' · '));
 const card=p=>'<article class="pcard" data-shop-id="'+p.id+'">'+catalogGallery(p)+'<div class="pcard-body"><h3><a href="'+productPath(p)+'">'+esc(p.name)+'</a></h3><p class="p-detail">'+esc(p.pack)+'</p><p class="pcard-price">'+priceLabel(p.offers[0],true)+' <span class="fd-badge">Free Delivery</span></p>'+listingActions(productPath(p),'View product','item-'+p.id)+'</div></article>';
 if(!products.some(p=>p.id===1 && p.status==='Live'))markup=markup.replace(/<article class="pcard" data-shop-id="1">[\s\S]*?<\/article>/,'');
 return markup.replace('{{moreShopCards}}',()=>products.filter(p=>p.id!==1 && p.status==='Live').map(card).join(''));
}
export function applyContent(text,s,primary,pack=1,announcement=s.content.announce){
 const selected = primary.offers.find(o => o.pack === pack) || primary.offers[0];
 text = text.replace(/(id="(?:prodPrice1|stickyPackPrice)">){{price1}}/g, (_,start)=>start+priceLabel(selected,true));
 if(pack>1) text=text.replace('id="stickyPack">1 Bottle — 100 ml','id="stickyPack">Pack of '+pack);
 let out=formatPrices(text,primary,true)
   .replace('{{productPacks}}',()=>packPicker(primary,false,pack))
   .replace('{{buyPacks}}',()=>packPicker(primary,true))
   .replace('{{shopPacks}}',()=>packTable(primary));
 if(primary.img)out=out.replaceAll('/media/988ac77651637a75.webp',()=>esc(primary.img));
 if(s.content.headline)out=out.replace(/(id="(?:homeHeadline|dashHeadline)"[^>]*>)[^<]*/g,(_,a)=>a+esc(s.content.headline));
 if(announcement)out=out.replace(/(id="announceBar">)[\s\S]*?<\/div>/,(_,a)=>a+esc(announcement)+'</div>');
 if(primary.name!=='Jogi Veda Natural Hair Oil — 100 ml')out=out.replaceAll('Jogi Veda Natural Hair Oil — 100 ml',()=>esc(primary.name));
 return out;
}

