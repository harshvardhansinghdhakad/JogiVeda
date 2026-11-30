import herbs from '../content/oil-herbs.json';
import faq from '../content/faq.json';

export { herbs };
export const herbNames = herbs.map(herb => herb.hi).join(', ');
export const ingredientAnswer = 'इस तेल की 18 जड़ी-बूटियाँ हैं — ' + herbNames + '।';
export const oilFaq = faq.map(([question, answer]) => [question, answer === '{{oilIngredients}}' ? ingredientAnswer : answer]);

const productQuestions = new Set(['COD available hai?', 'Kya isme chemical hai?', 'Side effect hai kya?']);
export const productFaq = oilFaq.filter(([question]) => productQuestions.has(question));

export const herbId = herb => 'herb-'+herb.en.toLowerCase().replace(/[^a-z0-9]+/g,'-');

function words(text) {
  return ' '+String(text || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim()+' ';
}

export function listedHerbs(product) {
  if (product.id===1) return herbs;
  const list=words(product.ingredients);
  return herbs.filter(herb=>[herb.hi,herb.en].some(name=>list.includes(words(name))));
}
