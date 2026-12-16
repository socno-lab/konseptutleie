import {offerTotals,offerAmount,offerPriceMode} from './offer-prices.js?v=extras2';

export const hasChoices=r=>r.lines?.some(l=>l.choices?.length);
export const currency=n=>n==null?'Avklares':n.toLocaleString('nb-NO',{maximumFractionDigits:2})+' kr';
export function choicePrices(r){
 const mode=offerPriceMode(r);
 const fixed=r.project?.fixed!=null;
 const ordinary=r.lines.filter(l=>!l.choices?.length);
 const base=offerTotals({...r,lines:ordinary},mode);
 const groups=r.lines.filter(l=>l.choices?.length).map(l=>{
  const options=l.choices.map(c=>fixed?0:offerAmount(c.total,mode));
  if(l.allowSkip&&r.lines.length>1)options.push(0);
  return options;
 });
 const range=fn=>base.total==null||groups.flat().includes(null)?null:
  groups.reduce((n,amounts)=>n+Math.round(fn(...amounts)*100),Math.round(base.total*100))/100;
 const min=range(Math.min),max=range(Math.max);
 return {base,mode,fixed,groups,min,max,display:min===max?currency(min):currency(min)+' – '+currency(max)};
}

// Compare the entire line, in the same VAT mode as the amount shown to the customer.
export function choiceDifference(line,total,mode){
 const original=line.originalTotal??(line.id===line.originalId?line.total:null);
 if(!Number.isFinite(original)||!Number.isFinite(total)||(line.originalQuantity??line.quantity)!==line.quantity)return '';
 const saving=Math.round((offerAmount(original,mode)-offerAmount(total,mode))*100)/100;
 if(!saving)return 'Uendret leiepris. Du betaler ikke noe ekstra.';
 return currency(Math.abs(saving))+(saving>0?' rimeligere':' dyrere')+' enn det du opprinnelig valgte.';
}
