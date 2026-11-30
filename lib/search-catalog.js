import routes from '../content/routes.json';
import oilGuide from '../content/oil-guide.json';

export function productPath(product) {
  return product.id === 1 ? routes.product : '/products/item-' + product.id;
}

export function productGuide(product) {
  const overrides = Object.fromEntries(Object.entries(product.guide || {}).filter(([, value]) => value));
  return { ...(product.id === 1 ? oilGuide : {}), ...overrides };
}

export const categories = {
  'ayurvedic-hair-care': ['आयुर्वेदिक हेयर केयर','चंपी के लिए हेयर ऑयल, उसकी सामग्री और उपलब्ध पैक देखें।'],
  'herbal-skincare': ['हर्बल स्किन केयर','त्वचा की देखभाल के लिए उपलब्ध उत्पादों की सामग्री, उपयोग और कीमत देखें।'],
  'pain-relief-oils': ['मालिश के तेल','मालिश के लिए उपलब्ध तेलों के लेबल, सामग्री और उपयोग के निर्देश देखें।'],
  'wellness-combos': ['वेलनेस कॉम्बो','साथ मिलने वाले उत्पादों, उनकी मात्रा और पूरे पैक की कीमत देखें।'],
  'ayurvedic-wellness': ['आयुर्वेदिक वेलनेस','रोज़मर्रा के लिए उपलब्ध आयुर्वेदिक उत्पादों की जानकारी देखें।']
};
export function categoryKey(product) {
  const key=product.guide?.category;
  return Object.hasOwn(categories,key) ? key : product.id===1 ? 'ayurvedic-hair-care' : '';
}
export function liveCategories(products) {
  return [...new Set(products.filter(p=>p.status==='Live').map(categoryKey).filter(Boolean))];
}
export function searchPaths(products) {
  const live = products.filter(product => product.status === 'Live');
  const fixed = Object.entries(routes).filter(([id]) =>
    !['admin', 'account', 'product'].includes(id) && !id.startsWith('landing-') && !id.startsWith('file-')
    && (!['hair-oil','hair-oil-en'].includes(id) || live.some(product => product.id === 1))
  ).map(([, path]) => path);
  return [...fixed, ...liveCategories(live).map(key=>'/collections/'+key), ...live.flatMap(product => {
    const path = productPath(product);
    return product.id === 1 ? [path] : [path, path + '/ingredients'];
  })];
}
