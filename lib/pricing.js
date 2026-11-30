export function priceLabel(offer, html = false) {
  const sale = '₹' + offer.price;
  if (!offer.bps || offer.original === offer.price) return sale;
  const old = '₹' + offer.original;
  const off = offer.bps / 100 + '% off';
  return html ? '<del>' + old + '</del> <strong>' + sale + '</strong> (' + off + ')' : old + ' → ' + sale + ' (' + off + ')';
}

export function formatPrices(text, product, html = false) {
  return text.replaceAll('{{salePrice1}}', () => '₹' + product.offers[0].price).replace(/{{price(1|2|3)}}/g, (_, size) => priceLabel(product.offers[Number(size)-1], html));
}
