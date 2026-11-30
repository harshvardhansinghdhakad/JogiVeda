import brand from '../content/brand.json';
import routes from '../content/routes.json';
import meta from '../content/meta.json';
import {oilFaq as faq} from './oil-herbs';
import { priceLabel, formatPrices } from './pricing';
import { productGuide, productPath, searchPaths } from './search-catalog';

export function catalogueText(base, products, full = false) {
  const live = products.filter(p => p.status === 'Live');
  const paths = new Set(searchPaths(products));
  const out = ['# Jogi Veda', '', '> ' + brand.org.description + ' आधिकारिक दुकान और उत्पाद गाइड।', '', '## उत्पाद'];
  for (const p of live) {
    const path = productPath(p);
    out.push('', '- [' + p.name + '](' + base + path + ')');
    if (!full) continue;
    const guide = productGuide(p);
    out.push([p.pack, guide.overview, p.ingredients].filter(Boolean).join(' · '));
    for (const offer of p.offers) out.push('- Pack of ' + offer.pack + ' — ' + priceLabel(offer) + (p.stock >= offer.pack ? ' · उपलब्ध' : ' · स्टॉक उपलब्ध नहीं'));
    if (guide.preparation) out.push('बनाने की विधि — ' + guide.preparation);
    if (guide.directions) out.push('उपयोग — ' + guide.directions);
    if (guide.studyUrl) out.push('शोध — ' + guide.studyNote, '[' + guide.studyTitle + '](' + guide.studyUrl + ')');
  }
  out.push('', '## आधिकारिक पेज');
  for (const [id, path] of Object.entries(routes)) {
    if (paths.has(path) && id !== 'product') out.push('- [' + meta[id].title + '](' + base + path + ')');
  }
  const primary = live.find(p => p.id === 1);
  if (full && primary) {
    out.push('', '## हेयर ऑयल के सवाल');
    for (const [question, answer] of faq) out.push('', '### ' + question, formatPrices(answer, primary));
  }
  out.push('', '[साइटमैप](' + base + '/sitemap.xml)', '[विस्तृत उत्पाद जानकारी](' + base + '/llms-full.txt)');
  return out.join('\n') + '\n';
}
