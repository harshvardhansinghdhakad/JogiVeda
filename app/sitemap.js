import {publicUrls} from '../lib/pages';
import {origin} from '../lib/store';
export const dynamic='force-dynamic';
export default function sitemap(){return publicUrls().map(path=>({url:origin()+path}));}

