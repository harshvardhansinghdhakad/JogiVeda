import {buildLlmsFullTxt} from '../../lib/source-seo';
import {origin,catalog} from '../../lib/store';
export const dynamic='force-dynamic';
export async function GET(){
 const [product]=await catalog();
 return new Response(buildLlmsFullTxt(origin()).replaceAll('₹499','₹'+product.price),{headers:{'Content-Type':'text/plain; charset=utf-8'}});
}

