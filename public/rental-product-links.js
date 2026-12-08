// The rental builder opens the first public module in catalogue order.
// Buying a specific module can preselect it, so sale URLs stay separate.
export function rentalRepresentatives(products){
 const series=new Map();
 for(const p of products){
  if(p.moduleSeries&&p.active&&!p.deletedAt&&!p.addonOnly&&p.rentalEnabled!==false&&!series.has(p.moduleSeries))series.set(p.moduleSeries,p);
 }
 return series;
}
export function linkedProducts(items,representatives){
 if(!representatives?.size)return items;
 return [...new Set(items.map(p=>representatives.get(p.moduleSeries)||p))];
}

// Keep purposeful navigation (filters, VAT scope, enquiry return) intact.
export function recommendationLinks(items,mode,context,returnTo,makeUrl){
 const direct=!returnTo&&(mode==='buy'||((!context.bruk||context.bruk==='alle')&&!context.prisbruk));
 const representatives=mode==='buy'?null:rentalRepresentatives(items);
 return id=>{
  const main=representatives?.get(items.find(p=>p.id===id)?.moduleSeries);
  return makeUrl(main?.id||id,mode,direct?{}:{...context,returnTo});
 };
}
