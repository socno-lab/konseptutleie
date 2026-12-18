// Public template keys only. Editors never supply selectors, markup or CSS.
export const originalHero='/media/51637acb36e5d2da55d49093846c6157';
const validHero=path=>typeof path==='string'&&/^\/(?:media\/[a-f0-9]{32}|assets\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\.(?:jpe?g|png|webp|avif))$/.test(path);
export const homeBlocks={hero:'Hovedoverskrift',cards:'Forsidekort',process:'Slik fungerer det',products:'Utvalgte produkter',packages:'Fremhevede pakker',season:'Sesong',faq:'Spørsmål og svar',custom:'Få et forslag',closing:'Avslutning'};
export const pageBlocks={intro:'Innledning og hovedbilde',gallery:'Galleri',sections:'Innhold og valg',contact:'Kontaktfelt',faq:'Spørsmål og svar'};
export const homeClasses={hero:'hero',cards:'purpose-section',process:'home-process',products:'home-products',packages:'home-featured',season:'home-season',faq:'faq',custom:'home-custom',closing:'closing'};
export const seasonCopy={
 eyebrow:'SESONGENS HØYDEPUNKT',heading:'Snart jul.',accent:'Vi skaper stemningen.',
 first:'Gjør arbeidsplassen, hjemmet eller julefesten klar for sesongen. Vi leverer ferdig oppsatte og pyntede juletrær, og kan hjelpe med styling og julepynt i flere områder.',
 second:'Med «Klart til jul» velger du juletre i 180, 210 eller 240 cm. Ønsker du en helhet rundt julefesten, setter vi sammen et forslag etter dine ønsker.',
 note:'Juletre, fot, lys, pynt, levering, oppsett, nedpakking og henting er inkludert i fastprisen.',
 primary:'Se Klart til jul',secondary:'Planlegg julefesten'
};
export const blockOrder=(layout,blocks)=>layout?.order||Object.keys(blocks);
export const blockHidden=(layout,key)=>layout?.hidden?.includes(key)??(key==='packages');
export function validateLayout(raw,blocks){
 const out={},keys=Object.keys(blocks);
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Ugyldig sideoppsett.');
 for(const field of ['hidden','order']){
  const list=raw[field];if(list===undefined)continue;
  if(!Array.isArray(list)||new Set(list).size!==list.length||list.some(k=>!keys.includes(k))||
    (field==='order'?list.length!==keys.length:list.some(k=>['hero','intro','season'].includes(k))))throw Error('Ugyldig valg av seksjoner.');
  out[field]=[...list];
 }
 if(blocks===homeBlocks&&raw.heroImage!==undefined){
  if(!validHero(raw.heroImage))throw Error('Velg et hovedbilde fra bildebiblioteket.');
  out.heroImage=raw.heroImage;
 }
 if(blocks===homeBlocks&&raw.copy){
  out.copy={};
  for(const [key,value] of Object.entries(raw.copy)){
   if(!/^(hero|cards|process|custom|faq|packages|closing)_(?:[0-9]|1[0-9])$/.test(key)&&!(key.startsWith('season_')&&Object.hasOwn(seasonCopy,key.slice(7))))throw Error('Ukjent tekstfelt.');
   if(typeof value!=='string'||!value.trim()||value.length>1500||/[<>\x00-\x1f]/.test(value))throw Error('Skriv 1–1500 tegn uten HTML eller linjeskift.');
   out.copy[key]=value.trim();
  }
 }
 return out;
}
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const byClass=new Map(Object.entries(homeClasses).map(([k,c])=>[c,k]));
// Match flat homepage sections before product grids, scripts or user content are inserted.
const pattern=/<section class="([^ "]+)[^"]*"[^>]*>[\s\S]*?<\/section>/g;
const textPattern=/(<(?:h[123]|em|summary|p|button)\b[^>]*>)([^<>]+)/g;
export function templateFields(markup){
 const fields={};
 for(const [section,cls] of markup.matchAll(pattern)){
  const key=byClass.get(cls);
  if(!key||['products','season'].includes(key))continue;
  fields[key]=[...section.matchAll(textPattern)].filter(m=>m[2].trim()).map(m=>m[2].trim());
 }
 return fields;
}
export function homeMarkup(markup,layout){
 if(!layout)return markup;
 if(validHero(layout.heroImage))markup=markup.replace('</head>',()=>`<style>.home-page .rental-search-hero::before{background-image:url('${layout.heroImage}')}</style></head>`);
 const sections=new Map();
 for(const [section,cls] of markup.matchAll(pattern)){
  const key=byClass.get(cls);if(!key)continue;
  let n=0;
  let fragment=section.replace(textPattern,(match,tag,text)=>{
   if(!text.trim())return match;
   const value=layout.copy?.[key+'_'+n++];
   return value?tag+text.replace(/\S[\s\S]*\S|\S/,()=>escape(value)):match;
  });
  if(layout.hidden&&(blockHidden(layout,key)||key==='packages'))fragment=fragment.replace('<section ',blockHidden(layout,key)?'<section data-managed-hidden hidden style="display:none!important" ':'<section style="display:block" ');
  sections.set(key,fragment);
 }
 const order=blockOrder(layout,homeBlocks).filter(k=>sections.has(k));
 let pos=0;
 return markup.replace(pattern,(section,cls)=>sections.has(byClass.get(cls))?sections.get(order[pos++]):section);
}
