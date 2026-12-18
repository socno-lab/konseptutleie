import {validateLayout} from './content-layout.js';

export const infoPages={
 about:{title:'Om oss',blocks:{intro:'Innledning og gruppebilde',story:'Vår tilnærming',team:'Teamet',contact:'Kontaktfelt'}},
 temporary:{title:'Midlertidig møblering',blocks:{intro:'Innledning',selection:'Produktutvalg'}},
 proposal:{title:'Få et forslag',blocks:{intro:'Innledning til skjemaet'}}
};
export const infoFields={
 about:{intro:['image','alt','eyebrow','heading','lead','text','second','action'],story:['eyebrow','heading','text','second','link'],team:['eyebrow','heading','text'],contact:['eyebrow','heading','text','location','action']},
 temporary:{intro:['eyebrow','heading','text','second','action'],selection:['heading']},
 proposal:{intro:['eyebrow','heading','text']}
};
export const infoLabels={image:'Bilde',alt:'Alternativ tekst',eyebrow:'Liten overskrift',heading:'Overskrift',lead:'Ingress',text:'Tekst',second:'Andre avsnitt',link:'Lenketekst',location:'Lager og henting',action:'Knappetekst',name:'Navn',role:'Stilling'};
export const fieldMax=k=>['text','second'].includes(k)?1500:['lead','location'].includes(k)?400:160;
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
function fields(source,keys,person=false){
 if(!object(source)||Object.keys(source).some(k=>!keys.includes(k)))throw Error('Ukjent felt på informasjonssiden.');
 const result={};
 for(const [k,value] of Object.entries(source)){
  if(k==='image'){
   if(typeof value!=='string'||(!(person&&value==='')&&!/^\/(?:media\/[a-f0-9]{32}|assets\/(?:[\w-]+\/)*[\w-]+\.(?:jpg|jpeg|png|webp|avif))$/.test(value)))throw Error('Velg et bilde fra bildebiblioteket.');
  }else if(typeof value!=='string'||!value.trim()||value.length>fieldMax(k)||/[<>\x00-\x1f]/.test(value))throw Error(infoLabels[k]+' må ha 1–'+fieldMax(k)+' tegn uten HTML eller linjeskift.');
  result[k]=value.trim();
 }
 return result;
}
export function validateInformationPages(raw){
 if(!object(raw))throw Error('Ugyldige informasjonssider.');
 const out={};
 for(const [id,page] of Object.entries(raw)){
  if(!Object.hasOwn(infoPages,id)||!object(page))throw Error('Ugyldig informasjonsside.');
  const target=out[id]={},blocks=infoPages[id].blocks;
  if(page.layout!==undefined)target.layout=validateLayout(page.layout,blocks);
  if(page.copy!==undefined){
   if(!object(page.copy))throw Error('Ugyldige tekster.');
   target.copy={};
   for(const [key,data] of Object.entries(page.copy)){
    if(!Object.hasOwn(blocks,key))throw Error('Ukjent seksjon.');
    target.copy[key]=fields(data,infoFields[id][key]);
   }
  }
  if(page.people!==undefined){
   if(id!=='about'||!Array.isArray(page.people)||page.people.length>30)throw Error('Teamet kan ha inntil 30 personer.');
   const ids=new Set();
   target.people=page.people.map(p=>{
    if(!object(p)||typeof p.id!=='string'||!/^member-[a-z0-9-]{1,48}$/.test(p.id)||ids.has(p.id)||typeof p.visible!=='boolean')throw Error('Ugyldig teammedlem.');
    ids.add(p.id);
    return {id:p.id,visible:p.visible,...fields({name:p.name,role:p.role,image:p.image},['name','role','image'],true)};
   });
  }
 }
 return out;
}
