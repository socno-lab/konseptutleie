import {infoPages,infoLabels} from '../information-settings.js';
import {infoValues,originalPeople} from '../information-view.js';
import {homeBlocks,pageBlocks,originalHero,seasonCopy,blockOrder,blockHidden} from '../content-layout.js';
// Compare editable content only. Never send the review or draft to another service.
const names={
 home:'Forside',occasions:'Kort',title:'Tittel',visible:'Vis på forsiden',image:'Bilde',imageAlt:'Alternativ tekst',
 destination:'Lenke',productId:'Produkt',area:'Bruksområde',category:'Kategori',pageId:'Side',type:'Type',
 productsHeading:'Produktoverskrift',productsIntro:'Introduksjon',products:'Produkter',packages:'Pakker',
 seasonEnabled:'Vis sesongfelt',seasonProductId:'Sesongprodukt',seasonFromMonth:'Fra måned',seasonToMonth:'Til måned',
 contentPages:'Sider',heading:'Overskrift',text:'Tekst',eyebrow:'Liten overskrift',intro:'Innledning',
 sections:'Innhold',faq:'Spørsmål og svar',question:'Spørsmål',answer:'Svar',gallery:'Galleri',caption:'Bildetekst',
 collections:'Utvalg',purposeCategories:'Kategorier',productionCategories:'Produksjonskategorier',
 productionMode:'Styring av utvalg',productionProducts:'Produksjon',christmasProducts:'Juleprodukter',
 landingContent:'Sidetekst',jul:'Jul',bryllup:'Bryllup og fest',messe:'Messe og event',boligsalg:'Boligfoto',bedrift:'Bedrift',fest:'Fest'
};
export function contentChanges(before,after,products=[],images=[],defaults={}){
 const rows=[],lookup=new Map([...products,...after.categories||[]].map(p=>[p.id,p.name||p.label]));
 const photos=new Map(images.map(m=>[m.url,m.name]));
 for(const p of after.contentPages||[])lookup.set(p.id,p.heading);
 function describe(value){
  if(value==null||value==='')return '—';
  if(typeof value==='boolean')return value?'Ja':'Nei';
  if(typeof value==='object')return value.name||value.title||value.heading||value.question||value.text||value.alt||'Element';
  return lookup.get(value)||photos.get(value)||String(value);
 }
 function visit(a,b,path){
  if(a===b)return;
  if(path.at(-1)==='layout'){
   const blocks=Object.values(infoPages).find(p=>p.title===path[0])?.blocks||(path[0]===names.home?homeBlocks:pageBlocks);
   const prefix=path.slice(0,-1);
   for(const [key,title] of Object.entries(blocks)){
    const left=blockHidden(a,key),right=blockHidden(b,key);
    if(left!==right)rows.push({label:[...prefix,title].join(' › '),from:left?'Skjult':'Synlig',to:right?'Skjult':'Synlig'});
   }
   const order=l=>blockOrder(l,blocks).map(key=>blocks[key]).join(' · ');
   if(order(a)!==order(b))rows.push({label:[...prefix,'Rekkefølge'].join(' › '),from:order(a),to:order(b)});
   if(blocks===homeBlocks){
    visit(a?.heroImage||originalHero,b?.heroImage||originalHero,[...prefix,'Hovedbilde']);
    for(const k of new Set([...Object.keys(a?.copy||{}),...Object.keys(b?.copy||{})])){
     const [key,num]=k.split('_'),def=key==='season'?seasonCopy[num]:defaults[key]?.[num];
     visit(a?.copy?.[k]??def,b?.copy?.[k]??def,[...prefix,blocks[key]]);
    }
   }
   return;
  }
  if(a&&b&&typeof a==='object'&&typeof b==='object'){
   if(Array.isArray(a)&&Array.isArray(b)&&[...a,...b].every(x=>x?.id)){
    const left=new Map(a.map(x=>[x.id,x])),right=new Map(b.map(x=>[x.id,x]));
    for(const id of new Set([...left.keys(),...right.keys()])){
     const prev=left.get(id),next=right.get(id);
     visit(prev,next,[...path,describe(prev||next)]);
    }
    if(a.filter(x=>right.has(x.id)).map(x=>x.id).join()!==b.filter(x=>left.has(x.id)).map(x=>x.id).join())
     rows.push({label:[...path,'Rekkefølge'].join(' › '),from:a.map(describe).join(' · '),to:b.map(describe).join(' · ')});
    return;
   }
   for(const key of new Set([...Object.keys(a),...Object.keys(b)])){
    const title=Array.isArray(a)?String(Number(key)+1):names[key]||key.replace(/[A-Z]/g,c=>' '+c.toLowerCase());
    visit(a[key],b[key],[...path,title]);
   }
   return;
  }
  rows.push({label:path.join(' › '),from:describe(a),to:describe(b),images:[a,b].map(x=>typeof x==='string'&&/^\/(media|assets)\//.test(x)?x:null)});
 }
 for(const k of ['home','contentPages','collections','landingContent'])visit(before[k],after[k],[names[k]]);
 for(const [id,{title,blocks}] of Object.entries(infoPages)){
  const a=before.informationPages?.[id],b=after.informationPages?.[id];
  if(!a&&!b)continue;
  visit(a?.layout,b?.layout,[title,'layout']);
  for(const [key,name] of Object.entries(blocks)){
   const prev=infoValues(id,a,key),next=infoValues(id,b,key);
   for(const field of Object.keys(prev))visit(prev[field],next[field],[title,name,infoLabels[field]]);
  }
  if(id==='about'){
   const left=a?.people||originalPeople,right=b?.people||originalPeople;
   const earlier=new Map(left.map(p=>[p.id,p]));
   for(const p of right){
    const old=earlier.get(p.id);
    for(const k of ['name','role','image','visible'])visit(old?.[k],p[k],[title,old?.name||p.name,infoLabels[k]||'Vis på siden']);
   }
   if(left.map(p=>p.id).join()!==right.map(p=>p.id).join())rows.push({label:'Om oss › Teamet › Rekkefølge',from:left.map(p=>p.name).join(' · '),to:right.map(p=>p.name).join(' · ')});
  }
 }
 return rows;
}
export function showChanges(dialog,rows){
 const list=dialog.querySelector('[data-changes]');
 list.replaceChildren();
 for(const row of rows){
  const article=document.createElement('article'),title=document.createElement('strong');
  title.textContent=row.label;article.append(title);
  [row.from,row.to].forEach((text,i)=>{
   const box=document.createElement('div'),label=document.createElement('small');
   label.textContent=i?'Etter':'Før';box.append(label);
   if(row.images?.[i]){
    const img=document.createElement('img');img.src=row.images[i];img.alt=text;box.append(img);
   }else box.append(text);
   article.append(box);
  });
  list.append(article);
 }
 dialog.showModal();
}
