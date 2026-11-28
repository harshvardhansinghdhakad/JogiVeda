import {formatPrices,priceLabel} from '../../lib/pricing';
import {buildLlmsFullTxt} from '../../lib/source-seo';
import {origin,catalog} from '../../lib/store';
export const dynamic='force-dynamic';
export async function GET(){
 const [product]=await catalog();
 return new Response(formatPrices(buildLlmsFullTxt(origin()),product)+'\n'+product.offers.map(o=>'Pack of '+o.pack+': '+priceLabel(o)).join('\n'),{headers:{'Content-Type':'text/plain; charset=utf-8'}});
}

