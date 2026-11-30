import routes from '../content/routes.json';
import { catalog, origin } from '../lib/store';
import { productPath, searchPaths } from '../lib/search-catalog';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const products = await catalog();
  const base = origin();
  const images = new Map(products.filter(p => p.img).map(p => [productPath(p), new URL(p.img, base).href]));
  images.set(routes.ingredients, new URL('/media/hair-oil-18-herbs-hi.webp', base).href);
  return searchPaths(products).map(path => ({
    url: base + path,
    ...([routes['hair-oil'],routes['hair-oil-en']].includes(path) ? {
      alternates:{languages:{'hi-IN':base+routes['hair-oil'],'en-IN':base+routes['hair-oil-en']}}
    } : {}),
    ...(images.has(path) ? { images: [images.get(path)] } : {})
  }));
}
