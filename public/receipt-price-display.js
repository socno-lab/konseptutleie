import {displayedPrice} from './price-display-model.js?v=vatdefault20261116';
import {receiptTotalLabel} from './receipt-layout.js?v=transportreceipt20261122';
import {purposeForOccasion} from './rental-scope-markup.js?v=purposemodal20261122';

const kroner=new Intl.NumberFormat('nb-NO',{maximumFractionDigits:2});

export function receiptPriceDisplay(receipt,audience='customer'){
 const facts=receipt.facts||[];
 const occasion=facts.find(([label])=>label==='Leieformål')||facts.find(([label])=>label==='Anledning');
 const purpose=purposeForOccasion(occasion?.[1]);
 const acquisition=receipt.acquisition||receipt.kind||'rental';
 const business=audience==='customer'&&['rental','mixed'].includes(acquisition)&&['messe','bedrift'].includes(purpose);
 const mode=business&&receipt.vatIncluded!==false?'excl':'incl';
 const money=value=>kroner.format(displayedPrice(value,mode))+' kr';
 function basis(line){
  if(mode!=='excl'||line.id==='custom'||line.transport||!line.basis)return line.basis;
  // Snapshots keep the original unit price in the generated Norwegian pricing basis.
  return line.basis.replace(/^(\d[\d \u00a0\u202f]*(?:,\d+)?) kr per stk\./,(_,unit)=>{
   return money(Number(unit.replace(/\s/g,'').replace(',','.')))+' per stk.';
  });
 }
 return {
  money,basis,
  totalLabel:receiptTotalLabel(receipt)+(business?' ekskl. mva.':''),
  vatNote:business?'Prisene i oppsummeringen er ekskl. mva.':receipt.vatIncluded===false?'Alle priser er ekskludert mva.':'Alle priser er inkludert mva.'
 };
}
