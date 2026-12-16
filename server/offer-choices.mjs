import {dimensionSearchText} from '../public/product-dimensions.js';
import {enquiryLineTotal} from '../public/admin/enquiry-line-pricing.js';
import {choiceDifference,choicePrices,hasChoices,currency} from '../public/admin/choice-prices.js';
import {productRow,productTable} from './offer-layout.mjs';

const requestedName=line=>line.originalName||line.name;
const fail=message=>{throw Object.assign(Error(message),{status:400});};
const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function editChoices(record,input,products){
 let count=0;
 for(const [index,line] of record.lines.entries()){
  const data=input.lines[index];
  if(line.choices?.length&&!Array.isArray(data.choices))fail('Last inn siden på nytt for å beholde alternativene.');
  delete line.choices;
  delete line.allowSkip;
  if(data.choices==null)continue;
  if(!Array.isArray(data.choices))fail('Kontroller alternativene.');
  if(!data.choices.length)continue;
  if(['accepted','confirmed'].includes(record.status))fail('Kunden har allerede akseptert. Bruk Bytt vare.');
  count+=data.choices.length;
  if(count>150)fail('Bruk inntil 150 alternativer i tilbudet.');
  const ids=new Set([line.id]);
  line.choices=data.choices.map(c=>{
   const p=products.find(p=>p.id===c?.id&&p.active&&!p.deletedAt&&p.rentalEnabled!==false&&!p.addonOnly);
   if(!p||ids.has(p.id))fail('Velg ulike leieprodukter som alternativer.');
   ids.add(p.id);
   let total;
   if(c.pricing==='same')total=line.total;
   else if(c.pricing==='catalog')total=enquiryLineTotal(p,{...record,quantity:line.quantity},products);
   else if(c.pricing==='custom'&&Number.isFinite(c.total)&&c.total>=0&&c.total<=1e7)total=Math.round(c.total*100)/100;
   else fail('Kontroller prisen på alternativet.');
   return {id:p.id,name:p.name,image:p.image||'',measurements:dimensionSearchText(p),total,pricing:c.pricing,recommended:c.recommended===true};
  });
  if(line.choices.filter(c=>c.recommended).length>1)fail('Velg én anbefaling per varelinje.');
  line.allowSkip=record.lines.length>1&&data.allowSkip===true;
 }
}
export function validateChoices(r){
 if(!hasChoices(r))return;
 if(r.lines.some(l=>l.choices?.some(c=>c.total==null)))fail('Fyll inn pris på alle alternativene.');
 const min=r.lines.reduce((n,l)=>n+(l.choices?.length?(l.allowSkip?0:Math.min(...l.choices.map(c=>c.total))):l.total),0);
 if(r.discount>min)fail('Rabatten er høyere enn laveste mulige leiesum.');
 if(r.project&&!(choicePrices(r).min>0))fail('Kontroller laveste pakkepris.');
}
export function resolveChoices(r,values){
 if(!hasChoices(r))return r;
 validateChoices(r);
 if(!Array.isArray(values)||values.length!==r.lines.filter(l=>l.choices?.length).length)fail('Velg ett alternativ per varelinje.');
 const selected=[];
 const lines=r.lines.flatMap(l=>{
  if(!l.choices?.length)return [l];
  const i=values[selected.length];
  if(!Number.isInteger(i))fail('Velg et alternativ.');
  if(i===-1&&l.allowSkip){
   selected.push({original:requestedName(l),name:'Utelatt',quantity:l.quantity,index:i});
   return [];
  }
  const option=l.choices[i];
  if(!option)fail('Valgt alternativ finnes ikke i tilbudet.');
  const {id,name,image,measurements,total}=option;
  selected.push({original:requestedName(l),name,id,quantity:l.quantity,index:i,total});
  const {choices,allowSkip,...base}=l;
  return [{...base,id,name,image,measurements,total,review:'alternative',priceEdited:true,originalMissing:false,
   isAddon:false,...(r.project?{productPhoto:image,hasProductPage:true}:{})}];
 });
 if(!lines.length)fail('Velg minst én vare eller avslå tilbudet.');
 return {...r,lines,selected};
}
export function selectionText(r){
 return (r.selected||[]).map(s=>s.original+' → '+(s.index<0?'Utelatt':'Alternativ '+(s.index+1)+' · '+s.quantity+' × '+s.name)).join('\n');
}
export function choiceForm(r){
 if(!hasChoices(r))return null;
 const {base,groups,fixed,mode}=choicePrices(r);
 const sets=r.lines.filter(l=>l.choices?.length).map((l,i)=>{
  const options=l.choices.map((c,j)=>({index:j,name:c.name,measurements:c.measurements,recommended:c.recommended,
   image:c.image?'https://konseptuell.no'+c.image:'',url:'https://konseptuell.no/leieprodukt.html?produkt='+encodeURIComponent(c.id)+'&prisbruk='+r.scope,
   difference:fixed?'':choiceDifference(l,c.total,mode),amount:groups[i][j]}));
  if(l.allowSkip)options.push({index:-1,name:'Jeg ønsker ikke denne varen',amount:0});
  // Number by display order. The skip action keeps its special submission value of -1.
  options.forEach((option,j)=>{
   option.label='Alternativ '+(j+1)+' · '+option.name+(option.recommended?' · Vår anbefaling':'');
  });
  return {name:requestedName(l),quantity:l.quantity,options};
 });
 return {base:base.total,label:base.label,fixed,sets};
}
export const choiceButton='Velg alternativ og aksepter tilbudet';
export function choiceBlock(r,images=[],onPage=false){
 let index=0;
 const data=choiceForm(r);
 if(!data)return {html:'',text:''};
 const intro=(onPage?'Her er alternativene i tilbudet.':
  'Her ser du alternativene. Du gjør valget når du eventuelt aksepterer tilbudet.')+
  (data.fixed?' Pakkeprisen er den samme uansett valg.':'');
 let html='<p>'+intro+'</p>',text=intro;
 for(const set of data.sets){
  const title='I stedet for '+set.name+' ('+set.quantity+' stk.)';
  text+='\n\n'+title;
  html+='<h3 style="font-size:16px">'+escape(title)+'</h3>'+productTable(set.options.map(c=>{
   const label=c.label;
   const price=data.fixed?'Inkludert':currency(c.amount);
   text+='\n'+[label,c.measurements,price,c.difference,c.url].filter(Boolean).join(' · ');
   const link=value=>c.url?'<a href="'+escape(c.url)+'" target="_blank" rel="noopener" style="color:#414b38">'+value+'</a>':value;
   const src=c.index<0?'':images[index++]||c.image;
   const photo=src?link('<img width="52" alt="" src="'+escape(src)+'" style="display:block;width:52px;height:auto">'):'';
   return productRow(photo,link('<strong>'+escape(label)+'</strong>')+(c.measurements?'<br>'+escape(c.measurements):'')+'<br>'+price+(c.difference?'<br><strong>'+escape(c.difference)+'</strong>':''),c.index<0?'–':set.quantity+' stk.');
  }).join(''));
 }
 return {html,text};
}
