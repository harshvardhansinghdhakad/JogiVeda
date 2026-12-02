export function priceLabel(offer, html = false) {
  const sale = '₹' + offer.price;
  if (!offer.bps || offer.original === offer.price) return sale;
  const old = 'MRP ₹' + offer.original;
  const off = offer.bps / 100 + '% off';
  return html ? '<del>' + old + '</del> <strong>' + sale + '</strong> (' + off + ')' : old + ' → ' + sale + ' (' + off + ')';
}

export function packDetail(offer,offers){
  const previous=offers.find(o=>o.pack===offer.pack-1);
  const extra=previous&&offer.price>previous.price?' · अतिरिक्त बोतल ₹'+(offer.price-previous.price):'';
  const saving=offer.original-offer.price;
  const packName=({1:'एक बोतल',2:'दो बोतलें',3:'सुझाया गया पैक',5:'फ़ैमिली पैक'})[offer.pack];
  const best=offer.pack===10&&offers.every(o=>offer.price/offer.pack<=o.price/o.pack);
  return [packName||(best?'सबसे कम प्रति बोतल':''),'बचत ₹'+saving,'₹'+(offer.price/offer.pack).toFixed(2)+'/बोतल'].filter(Boolean).join(' · ')+extra;
}
export function formatPrices(text, product, html = false) {
  return text.replaceAll('{{packPrices}}',()=>product.offers.map(o=>o.pack+' × 100 ml — ₹'+o.price).join(' · ')).replaceAll('{{mrp1}}',()=> '₹'+product.offers[0].original).replaceAll('{{salePrice1}}', () => '₹' + product.offers[0].price).replace(/{{price(1|2|3)}}/g, (_, size) => priceLabel(product.offers[Number(size)-1], html));
}
