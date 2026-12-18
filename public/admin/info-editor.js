import {infoPages,infoFields,infoLabels,fieldMax} from '../information-settings.js';
import {aboutMain,originalPeople,temporaryMain,proposalIntro,infoDefaults,infoValues} from '../information-view.js';
import {blockOrder} from '../content-layout.js';

const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function infoDocument(id,page,products,clean){
 let body,style='';
 if(id==='about'){
  style='/about-page.css';
  body=aboutMain(page,!clean);
 }else if(id==='proposal'){
  style='/proposal-form.css';
  body='<main class="proposal-main"><a class="text-button">← Til forsiden</a><section>'+proposalIntro(page)+'</section><p style="padding:20px;background:#e7e9e0">Forespørselsskjemaet følger her. Feltene og personvernteksten er låst.</p></main>';
 }else{
  const samples=products.filter(p=>p.active&&p.image&&['Sofaer','Stoler','Bord','Hyller'].includes(p.category)).slice(0,6);
  body=temporaryMain(page,samples.map(p=>`<article><img style="width:100%;aspect-ratio:1.25;object-fit:contain;background:white" src="${esc(p.image)}" alt=""><h3>${esc(p.name)}</h3></article>`).join(''),!clean);
 }
 const doc=new DOMParser().parseFromString('<html lang="nb"><head><link rel="stylesheet" href="/style.css">'+(style?'<link rel="stylesheet" href="'+style+'">':'')+'</head><body class="'+id+'-page">'+body+'</body></html>','text/html');
 if(!clean){
  const order=blockOrder(page.layout,infoPages[id].blocks);
  doc.querySelectorAll('main>section').forEach((el,i)=>el.dataset.zone=order[i]);
  const people=page.people||originalPeople;
  doc.querySelectorAll('.about-team-grid article').forEach((el,i)=>{
   el.dataset.person=people[i].id;
   if(!people[i].visible)el.classList.add('studio-muted');
  });
 }
 return doc.documentElement.outerHTML;
}
function button(label,fn){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b;
}
function photoField(value,portrait,visual){
 const box=document.createElement('div'),photo=document.createElement('img'),select=document.createElement('select');
 box.className='visual-card-image';
 select.hidden=true;select.dataset.info='image';select.add(new Option('Bilde',value));
 const change=button('Bytt bilde',()=>visual.openImagePicker(select));
 const remove=button('Fjern portrett',()=>{select.value='';select.onchange();});
 remove.className='portrait-clear';
 select.onchange=()=>{
  photo.hidden=remove.hidden=!select.value;
  if(select.value)photo.src=select.value;else photo.removeAttribute('src');
  change.textContent=select.value?'Bytt bilde':'Velg bilde';
 };
 select.onchange();photo.alt=portrait?'Portrett':'Gruppebilde';
 box.append(photo,change,select);if(portrait)box.append(remove);
 return box;
}
export function infoEditor({id,page,key,person,extra,visual}){
 const values=person||infoValues(id,page,key);
 const keys=person?['image','name','role']:infoFields[id][key];
 for(const field of keys){
  if(field==='image'){extra.append(photoField(values.image,!!person,visual));continue;}
  const label=document.createElement('label'),long=fieldMax(field)>160,input=document.createElement(long?'textarea':'input');
  label.textContent=infoLabels[field];input.value=values[field];input.dataset.info=field;input.maxLength=fieldMax(field);
  if(long)input.rows=values[field].length>130?5:3;
  label.append(input);extra.append(label);
 }
 if(key==='team'&&!person){
  const hint=document.createElement('p');hint.textContent='Trykk på et portrett på siden for å endre navn, stilling eller bilde.';extra.append(hint);
 }
}
export function saveInfoFields(id,page,key,person,extra){
 const fields=Object.fromEntries([...extra.querySelectorAll('[data-info]')].map(el=>[el.dataset.info,el.value.trim()]));
 if(person){Object.assign(person,fields);return;}
 const copy=page.copy??={};
 copy[key]=Object.fromEntries(Object.entries(fields).filter(([k,v])=>infoDefaults[id][key][k]!==v));
 if(!Object.keys(copy[key]).length)delete copy[key];
}
