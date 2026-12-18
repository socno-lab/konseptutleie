// Only these customer-facing fields have English variants. Never translate IDs, routing or prices.
export const productCopyFields={name:'Produktnavn',material:'Materiale og kort informasjon',description:'Beskrivelse',deliveryNote:'Levering',variantLabel:'Variant',serviceOptionLabel:'Tjenestevalg',serviceContents:'Innhold i tjenesten',servicePeriod:'Periode'};
export const normalizeCopy=v=>typeof v==='string'?v.trim().replace(/\r\n?/g,'\n'):'';
export function validateEnglish(records,product){
 if(!records||typeof records!=='object'||Array.isArray(records)||Object.keys(records).length>(product?12:1600))throw Error('Ugyldige engelske tekster.');
 const result={};
 for(const [key,item] of Object.entries(records)){
  if(product?!Object.hasOwn(productCopyFields,key):!/^(home|page|info|landing)\.[\w.:-]{1,196}$/.test(key))throw Error('Ukjent engelsk felt.');
  const source=normalizeCopy(item?.source),text=normalizeCopy(item?.text);
  if(!text||!source||text.length>6000||source.length>5000||/[<>\x00-\x08\x0b-\x1f]/.test(source+text))throw Error('Sjekk de engelske tekstene. Skriv ren tekst uten HTML.');
  if(!product||source===normalizeCopy(product[key]))result[key]={source,text};
 }
 return result;
}
export function productRows(p){
 return Object.entries(productCopyFields).map(([key,label])=>({key,label,source:normalizeCopy(p?.[key]),scope:'product'})).filter(row=>row.source);
}
