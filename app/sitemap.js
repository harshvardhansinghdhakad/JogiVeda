import { catalog, origin } from '../lib/store';
import { productPath, searchPaths } from '../lib/search-catalog';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const products = await catalog();
  const base = origin();
  const images = new Map(products.filter(p => p.img).map(p => [productPath(p), new URL(p.img, base).href]));
  return searchPaths(products).map(path => ({
    url: base + path,
    ...(images.has(path) ? { images: [images.get(path)] } : {})
  }));
}
