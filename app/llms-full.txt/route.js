import {buildLlmsFullTxt} from '../../lib/source-seo';
import {origin,catalog} from '../../lib/store';
export const dynamic='force-dynamic';
export function GET(){return new Response(buildLlmsFullTxt(origin()).replaceAll('₹499','₹'+catalog()[0].price),{headers:{'Content-Type':'text/plain; charset=utf-8'}});}

