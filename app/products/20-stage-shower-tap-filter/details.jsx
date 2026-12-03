import {filterMedia,filterStages} from '../../../lib/shower-filter';
import FilterShop from './shop';
import './filter.css';

const steps=[
  ['Remove the shower head or aerator','Turn off the water. Unscrew the shower head or tap aerator and check that the threads match the filter or adapter.'],
  ['Seat the washer','Place the washer in the connector. Where thread tape is needed, wrap it around the exposed pipe threads three to four times.'],
  ['Fit the housing','Hand-tighten the filter, reconnect the shower head and turn the water on slowly. Check both joints for leaks.'],
  ['Flush before use','Run water through the new cartridge for one to two minutes to rinse away loose carbon or mineral dust.']
];
const questions=[
  ['Will it fit my shower or tap?','Check for a threaded shower arm, hand shower connection or removable tap aerator. If you are unsure, send a photo of the fitting to Jogi Veda on WhatsApp before ordering.'],
  ['Does it lower TDS or remove limescale?','Dissolved minerals can pass through the cartridge, so TDS readings and white marks may persist. The filter is designed for bathing water.'],
  ['Can I use it with a water heater?','Check the cartridge temperature rating against your heater setting before installation. Flow depends on your supply pressure and the condition of the cartridge.'],
  ['When should I replace the cartridge?','Check the cartridge after four to six months, or sooner if the flow drops. Keep the chrome housing and replace the insert.'],
  ['When will my order arrive?','Shipping is included. We aim to dispatch prepaid orders within 24 hours and deliver in three to five working days. Keep your order reference for tracking.'],
  ['What if the filter arrives damaged or does not fit?','Contact support within seven days of delivery with your order reference and a photo of the package or fitting.']
];
export default function FilterDetails(){
  return <div className="view active" id="view-shower-filter">
    <section className="wrap filter-product"><FilterShop pixel={process.env.META_PIXEL_ID||''}/></section>
    <section className="wrap grid2"><div><h2>What the cartridge filters</h2><p>Steel mesh and PP cotton catch particles such as sand and rust. Inside, coconut-shell activated carbon, calcium sulfite and KDF-55 are designed to reduce chlorine odour. Performance varies with the water supply and flow rate.</p><p>The housing stays on your fitting when you change the cartridge. Each pack includes the fittings for installation.</p><details className="faq"><summary>See all 20 filter stages</summary><ol className="filter-layers">{filterStages.map((stage,i)=><li key={i}>{stage}</li>)}</ol></details></div>
    <div className="gallery-main filter-cutaway"><img src={filterMedia+'cutaway.webp'} width="500" height="485" loading="lazy" alt="Cutaway showing the filtration layers inside the chrome housing"/></div></section>
    <section id="fit" className="wrap"><h2>How to fit the filter</h2><ol className="steps">{steps.map(([title,body])=><li key={title}><div><h3>{title}</h3><p>{body}</p></div></li>)}</ol></section>
    <section className="wrap"><h2>Frequently asked questions</h2>{questions.map(([q,a])=><details className="faq" key={q}><summary>{q}</summary><div className="faq-body">{a}</div></details>)}</section>
  </div>;
}
