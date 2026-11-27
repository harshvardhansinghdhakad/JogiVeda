import {publicUrls} from '../lib/pages';
import {origin} from '../lib/store';
export const dynamic='force-dynamic';
export default async function sitemap(){
 const paths=await publicUrls();
 return paths.map(path=>({url:origin()+path}));
}

