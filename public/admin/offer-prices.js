import {displayedPrice} from '../price-display-model.js?v=vatdefault20261116';

export function offerPriceMode(record){
 return ['messe','bedrift'].includes(record.purpose)?'excl':'incl';
}

export const offerVatLabel=mode=>mode==='excl'?'ekskl. mva.':'inkl. mva.';

export function offerAmount(gross,mode){
 return Number.isFinite(gross)?displayedPrice(gross,mode):null;
}

// Several gross cent values can display as the same net price. Keep the
// original amount when an administrator edits another part of the offer.
export function storedOfferAmount(value,original,mode){
 if(value==='')return null;
 const amount=Number(value);
 if(amount===offerAmount(original,mode))return original;
 return mode==='excl'?Math.round(Math.round(amount*100)*1.25)/100:amount;
}

export function offerTotals(record,mode){
 if(record.project&&mode!=='excl'){
  const net=offerTotals(record,'excl');
  return {...net,total:net.total==null?null:Math.round(net.total*125)/100,label:'Pakkepris inkl. mva.'};
 }
 const amounts=record.lines.map(line=>offerAmount(line.total,mode));
 const rental=amounts.includes(null)?null:amounts.reduce((cents,n)=>cents+Math.round(n*100),0)/100;
 const transport=offerAmount(record.transport,mode),discount=offerAmount(record.discount??0,mode);
 const subtotal=rental===null||transport===null?null:Math.round((rental+transport-discount)*100)/100;
 if(record.project){
  const p=record.project;
  const calculated=subtotal==null?null:Math.round((subtotal+p.hours*p.rate+p.extras)*100)/100;
  const net=p.fixed??calculated;
  const total=net;
  return {rental,transport,discount,total,calculated,label:'Pakkepris '+offerVatLabel(mode)};
 }
 return {rental,transport,discount,total:subtotal,label:'Totalt '+offerVatLabel(mode)};
}
