import {infoDefaults,infoValues,originalPeople} from './information-view.js';
import {infoPages,infoLabels} from './information-settings.js';
import {homeBlocks,blockHidden,seasonCopy} from './content-layout.js';
import {normalizeCopy,productRows} from './english-records.js';

const labels={...infoLabels,title:'Tittel',intro:'Ingress',imageAlt:'Bildetekst',caption:'Bildetekst',note:'Merknad',primaryLabel:'Hovedknapp',secondaryLabel:'Andre knapp',label:'Knapp',question:'Spørsmål',answer:'Svar',contactTitle:'Kontakt',contactText:'Kontakttekst',contactLabel:'Kontaktknapp',galleryTitle:'Galleri',galleryIntro:'Galleri',faqTitle:'Spørsmål og svar',sectionsTitle:'Innhold',benefits:'Fordel'};
export function siteRows(settings,defaults={},visibleOnly=false){
 const rows=[],h=settings.home;
 function add(scope,key,label,value,hidden=false){
  const source=normalizeCopy(value);
  if(source&&(!visibleOnly||!hidden))rows.push({key:scope+'.'+key,scope,label,source});
 }
 for(const [section,values] of Object.entries({...defaults,season:seasonCopy})){
  if(!homeBlocks[section])continue;
  for(const [number,value] of Object.entries(values)){
   const k=section+'_'+number;
   if(section==='packages'&&number==='4')continue;
   add('home',k,homeBlocks[section],h.layout?.copy?.[k]??value,section==='season'?!h.seasonEnabled:blockHidden(h.layout,section));
  }
 }
 for(const key of ['productsHeading','productsIntro'])add('home',key,homeBlocks.products,h[key],blockHidden(h.layout,'products'));
 for(const c of h.occasions)add('home','card.'+c.id,'Forsidekort',c.title,c.visible===false||blockHidden(h.layout,'cards'));
 for(const [id,spec] of Object.entries(infoPages)){
  const page=settings.informationPages?.[id];
  for(const section of Object.keys(infoDefaults[id])){
   const hidden=blockHidden(page?.layout,section);
   for(const [key,value] of Object.entries(infoValues(id,page,section)))if(key!=='image')add('info.'+id,section+'.'+key,spec.title+' · '+infoLabels[key],value,hidden);
   if(section==='team')for(const person of page?.people||originalPeople)add('info.about','team.'+person.id,person.name+' · Stilling',person.role,hidden||!person.visible);
  }
 }
 for(const p of settings.contentPages||[]){
  const scope='page.'+p.id;
  const field=(key,value,group='intro',suffix=key)=>add(scope,suffix,p.heading+' · '+labels[key],value,blockHidden(p.layout,group));
  for(const k of ['heading','eyebrow','intro','text','imageAlt','caption','note','primaryLabel','secondaryLabel','galleryTitle','galleryIntro','sectionsTitle','contactTitle','contactText','contactLabel','faqTitle'])field(k,p[k],k.match(/^(gallery|sections|contact|faq)/)?.[0]);
  p.benefits?.forEach((value,i)=>field('benefits',value,'intro','benefits.'+i));
  for(const [group,keys] of Object.entries({gallery:['alt','heading','text'],sections:['heading','text','label','imageAlt'],faq:['question','answer']})){
   p[group]?.forEach((item,i)=>{for(const k of keys)field(k,item[k],group,group+'.'+i+'.'+k);});
  }
 }
 for(const [id,fields] of Object.entries(settings.landingContent||{}))for(const [k,value] of Object.entries(fields)){
  if(/^(eyebrow|heading|intro|sectionTitle|text|action|caption|note)\d*$/.test(k))add('landing.'+id,k,'Landingsside · '+id,value);
 }
 return rows;
}
export function currentEnglish(rows,records={}){
 const valid={};
 for(const {key,source} of rows){
  const item=records[key];
  if(item?.source===source&&item.text)valid[key]={source,text:item.text};
 }
 return valid;
}
export function publicEnglish(settings,products,defaults){
 const pairs=[];
 const people=new Map((settings.informationPages?.about?.people||originalPeople).filter(p=>p.visible).map(p=>['info.about.team.'+p.id,p.name]));
 function add(rows,records,productId){
  for(const [key,{source,text}] of Object.entries(currentEnglish(rows,records))){
   const pair=[productId?'product.'+productId+'.'+key:key,source,text];
   if(people.has(key))pair.push(people.get(key));
   pairs.push(pair);
  }
 }
 if(settings.english)add(siteRows(settings,defaults,true),settings.english);
 for(const p of products)if(p.english&&p.active&&!p.deletedAt)add(productRows(p),p.english,p.id);
 return pairs;
}
