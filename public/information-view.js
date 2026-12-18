import {blockHidden,blockOrder} from './content-layout.js';
import {infoPages} from './information-settings.js';
// Names, roles and original portraits supplied by the owner's existing About page.
// Source: https://konseptboligstyling.no/om-oss (reviewed 2026-11-07).
export const aboutTeam=[
 ['Camilla Smebye','Daglig leder','camilla-smebye'],
 ['Henriette D. Brønlund','I permisjon','henriette-bronlund'],
 ['Ida Sandbeklien','Interiørdesigner / Boligstylist','ida-sandbeklien'],
 ['Oda M. Larsen','Interiørdesigner / Boligstylist','oda-larsen'],
 ['Mia Hagberg','Produktdesigner / Boligstylist','mia-hagberg'],
 ['Birgitte Ager-Hanssen','Interiørarkitekt / Boligstylist','birgitte-ager-hanssen'],
 ['Andreas Bygdås','Økonomi',null]
];

export const originalPeople=aboutTeam.map(([name,role,photo],i)=>({id:'member-'+i,name,role,image:photo?'/assets/team/'+photo+'.jpg':'',visible:true}));
export const infoDefaults={
 about:{
  "intro": {
    "eyebrow": "OM OSS",
    "heading": "Menneskene bak Konseptuell",
    "lead": "Møbler, interiør og dekor – til rommet og anledningen.",
    "text": "Konseptuell er en del av Konsept Boligstyling AS. Vi gjør møbler og interiør fra vårt eget lager tilgjengelig for leie og kjøp, med hjelp fra et team som arbeider med styling og innredning til daglig.",
    "second": "Du kan velge ett møbel, en ferdig pakke eller få et forslag tilpasset behovet ditt. Vi hjelper med møbler og dekor til bolig, arbeidsplass, messe, fest og produksjoner innen foto, film og reklame.",
    "action": "Fortell oss hva du trenger ↗",
    "image": "/assets/team/team.jpg",
    "alt": "Teamet i Konsept Boligstyling samlet"
  },
  "story": {
    "eyebrow": "VÅR TILNÆRMING",
    "heading": "Et gjennomtenkt uttrykk, tilpasset deg",
    "text": "Vi liker rene linjer, naturlige materialer og harmoniske farger. Med erfaring fra boligstyling og interiørdesign setter vi sammen møbler, tekstiler og dekor til en helhet som passer rommet og bruken.",
    "second": "Ombruk og lang levetid er en naturlig del av arbeidet vårt. Gjennom utleie får møblene være med på flere anledninger. Trenger du fullstyling eller delstyling før boligsalg, finner du tjenestene hos",
    "link": "Konsept Boligstyling"
  },
  "team": {
    "eyebrow": "TEAMET",
    "heading": "Møt oss",
    "text": "Teamet i Konsept Boligstyling står også bak Konseptuell."
  },
  "contact": {
    "eyebrow": "LA OSS FINNE EN LØSNING",
    "heading": "Hva trenger du møbler til?",
    "text": "Fortell oss om stedet, anledningen og uttrykket du ønsker. Vi avklarer innhold, pris og tilgjengelighet i et uforpliktende tilbud.",
    "location": "Lager: Segelckes vei 15, 2010 Strømmen. Henting etter avtale.",
    "action": "Fortell oss hva du trenger ↗"
  }
},
 temporary:{intro:{eyebrow:'LEIE OVER TID',heading:'Midlertidig møblering med møbler til leie',text:'Trenger du møbler i noen uker eller måneder? Velg sofaer, bord og stoler, og send en forespørsel med ønsket leieperiode.',second:'Velg start- og sluttdato i leieforespørselen. Vi avklarer møbler, varighet og pris i tilbudet.',action:'Se møbler til leie'},selection:{heading:'Velg møbler for perioden du trenger'}},
 proposal:{intro:{eyebrow:'ET FORSLAG SOM PASSER DEG',heading:'Fortell oss hva du trenger',text:'Beskriv behovet ditt, så hjelper vi deg å finne møbler og dekor som passer. Du trenger ikke velge produkter først.'}}
};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export function infoValues(id,page,key){return {...infoDefaults[id][key],...page?.copy?.[key]};}
function markup(id,page,views,editing){
 return blockOrder(page?.layout,infoPages[id].blocks).filter(k=>editing||!blockHidden(page?.layout,k)).map(k=>{
  const values=Object.fromEntries(Object.entries(infoValues(id,page,k)).map(([field,text])=>[field,esc(text)]));
  return views[k](values);
 }).join('\n ');
}
export function aboutMain(page,editing=false){
 const cards=(page?.people||originalPeople).filter(p=>editing||p.visible).map(p=>{
  const name=esc(p.name);
  const portrait=p.image?`<img src="${esc(p.image)}" alt="${name}" width="800" height="1200" loading="lazy" decoding="async">`:`<div class="about-photo-placeholder" role="img" aria-label="Portrett av ${name} kommer"><span>Bilde kommer</span></div>`;
  return `<article>${portrait}<h3>${name}</h3><p>${esc(p.role)}</p></article>`;
 }).join('');
 return '<main class="about-main">'+markup('about',page,{
  intro:v=>`<section class="about-intro" aria-labelledby="aboutTitle">
 <div><p class="eyebrow">${v.eyebrow}</p><h1 id="aboutTitle">${v.heading}</h1>
 <p class="about-lead">${v.lead}</p>
 <p>${v.text}</p>
 <p>${v.second}</p>
 <a class="text-button" href="/foresporsel.html">${v.action}</a></div>
 <img class="about-team-photo" src="${v.image}" width="1280" height="1920" alt="${v.alt}" fetchpriority="high"></section>`,
  story:v=>`<section class="about-story" aria-labelledby="aboutApproach"><p class="eyebrow">${v.eyebrow}</p><h2 id="aboutApproach">${v.heading}</h2>
 <p>${v.text}</p>
 <p>${v.second} <a href="https://konseptboligstyling.no/om-oss">${v.link}</a>.</p></section>`,
  team:v=>`<section class="about-team" aria-labelledby="teamTitle"><p class="eyebrow">${v.eyebrow}</p><h2 id="teamTitle">${v.heading}</h2><p>${v.text}</p>
 <div class="about-team-grid">${cards}</div></section>`,
  contact:v=>`<section class="about-contact" aria-labelledby="aboutContact"><div><p class="eyebrow">${v.eyebrow}</p><h2 id="aboutContact">${v.heading}</h2><p>${v.text}</p><p><a href="mailto:post@konseptuell.no">post@konseptuell.no</a><br>${v.location}</p></div><a class="text-button" href="/foresporsel.html">${v.action}</a></section>`
 },editing)+'</main>';
}
export function temporaryMain(page,products,editing=false){
 return '<main>'+markup('temporary',page,{
  intro:v=>`<section class="section"><p class="eyebrow">${v.eyebrow}</p><h1>${v.heading}</h1><p>${v.text}</p><p>${v.second}</p><a class="button dark" href="/utvalg.html">${v.action}</a></section>`,
  selection:v=>`<section class="section"><h2>${v.heading}</h2><div class="products">${products}</div></section>`
 },editing)+'</main>';
}
export function proposalIntro(page){
 return markup('proposal',page,{intro:v=>`<p class="eyebrow">${v.eyebrow}</p><h1>${v.heading}</h1>
<p class="proposal-intro">${v.text}</p>`});
}
