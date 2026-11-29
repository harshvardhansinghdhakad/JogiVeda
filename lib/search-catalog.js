import routes from '../content/routes.json';
import oilGuide from '../content/oil-guide.json';

export function productPath(product) {
  return product.id === 1 ? routes.product : '/products/item-' + product.id;
}

export function productGuide(product) {
  const overrides = Object.fromEntries(Object.entries(product.guide || {}).filter(([, value]) => value));
  return { ...(product.id === 1 ? oilGuide : {}), ...overrides };
}

export function searchPaths(products) {
  const live = products.filter(product => product.status === 'Live');
  const fixed = Object.entries(routes).filter(([id]) =>
    !['admin', 'account', 'product'].includes(id) && !id.startsWith('landing-') && !id.startsWith('file-')
    && (id !== 'hair-oil' || live.some(product => product.id === 1))
  ).map(([, path]) => path);
  return [...fixed, ...live.flatMap(product => {
    const path = productPath(product);
    return product.id === 1 ? [path] : [path, path + '/ingredients'];
  })];
}
