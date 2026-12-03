import {filterPath,filterMedia} from '../lib/shower-filter';
import {publicCms,defaultGallery} from '../lib/cms';
import routes from '../content/routes.json';
import { catalog, cmsRecords, origin } from '../lib/store';
import { productPath, searchPaths } from '../lib/search-catalog';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const products = await catalog();
  const base = origin();
  const images = new Map(products.filter(p => p.img).map(p => [productPath(p), new URL(p.img, base).href]));
  const cms=await publicCms(routes.ingredients);
  const gallery=(cms.gallery||defaultGallery).map(item=>new URL(item.url,base).href);
  for(const path of [routes.ingredients,routes.product])images.set(path,[...new Set([images.get(path),...gallery].filter(Boolean))]);
  const paths=[...searchPaths(products),filterPath];
  images.set(filterPath,base+filterMedia+'tap.webp');
  const records=await cmsRecords(paths);
  const policies=new Set([routes['return-policy'],routes['shipping-policy'],routes['privacy-policy'],routes['terms-of-service']]);
  return paths.map(path => ({
    ...((records[path]?.publishedAt||policies.has(path))?{lastModified:records[path]?.publishedAt||'2026-12-02'}:{}),
    url: base + path,
    ...([routes['hair-oil'],routes['hair-oil-en']].includes(path) ? {
      alternates:{languages:{'hi-IN':base+routes['hair-oil'],'en-IN':base+routes['hair-oil-en']}}
    } : {}),
    ...(images.has(path) ? { images: [images.get(path)].flat() } : {})
  }));
}
