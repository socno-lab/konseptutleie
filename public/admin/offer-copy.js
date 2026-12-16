import {offerAmount} from './offer-prices.js?v=extras2';
import {warehouseAddress,customerVisits} from './transport-model.js';
import {parseDateOnly} from '../rental-dates.js?v=launch20261024';
const kr=n=>new Intl.NumberFormat('nb-NO',{maximumFractionDigits:2}).format(n)+' kr';
const longDate=(s,weekday=false)=>parseDateOnly(s)!==null?new Intl.DateTimeFormat('nb-NO',{timeZone:'UTC',day:'numeric',month:'long',...(weekday?{weekday:'long'}:{})}).format(new Date(s+'T12:00:00Z')):'Ikke avtalt';
const legacyShortageIntro='Vi har gått gjennom ønskelisten din. Ett eller flere av produktene er dessverre ikke tilgjengelige i ønsket antall. Vi har foreslått alternativer i oversikten nedenfor.';
const offerPeriod=r=>parseDateOnly(r.start)===null||parseDateOnly(r.end)===null?'som avtales':r.start?.slice(0,7)===r.end?.slice(0,7)?`${Number(r.start?.slice(8))}.–${longDate(r.end)}`:`${longDate(r.start)}–${longDate(r.end)}`;
const alternativeParagraphs=(alternatives,mode='incl')=>alternatives.map(l=>{const saving=l.originalQuantity===l.quantity&&l.originalTotal!=null&&l.total!=null?offerAmount(l.originalTotal,mode)-offerAmount(l.total,mode):0;return (l.originalMissing?`Av ${l.originalName.replace(/, natur$/i,'')} har vi dessverre ikke ønsket antall tilgjengelig. Som alternativ kan vi tilby ${l.name} (${l.quantity} stk.).`:`Vi tilbyr ${l.name} (${l.quantity} stk.) som alternativ til ${l.originalName}.`)+(saving>0?` Dette alternativet er også ${kr(saving)} rimeligere enn det du opprinnelig valgte.`:l.originalMissing&&l.originalQuantity===l.quantity&&l.originalTotal!=null&&l.originalTotal===l.total?' Leieprisen er uendret. Du betaler ikke ekstra for erstatningsvaren.':'');});
// A draft may still include a previous single-product offer inside a personal message.
// Match only our own sentences for the replaced product, never the surrounding prose.
export function choiceIntro(r,value=r.intro){
 if(!value||!r.lines.some(l=>l.choices?.length))return value;
 let text=value;
 const escape=text=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const priceNote=String.raw`(?:\s+Dette alternativet er også [\d\s.,]+ kr rimeligere enn det du opprinnelig valgte\.|\s+Leieprisen er uendret\. Du betaler ikke ekstra for erstatningsvaren\.)?`;
 for(const line of r.lines){
  if(!line.choices?.length||!line.originalId||line.originalId===line.id||!line.name||!line.originalName)continue;
  const name=escape(line.name),original=escape(line.originalName);
  const offer=String.raw`(?:Som alternativ kan vi tilby ${name} \(\d+ stk\.\)\.|Vi tilbyr ${name} \(\d+ stk\.\) som alternativ til ${original}\.)`;
  text=text.replace(new RegExp('(^|\\s)'+offer+priceNote,'g'),'');
 }
 return text===value?value:text.trim();
}
export function isLegacyGeneratedOfferIntro(r,value=r.intro){
 if(typeof value!=='string'||!value.trim())return false;
 const normalize=text=>text.trim().replace(/\s+/g,' '),sources=[r,...(r.history||[]).filter(h=>h.type==='offer').map(h=>h.document?.workflow).filter(Boolean)];
 return sources.some(source=>{const alternatives=(source.lines||[]).filter(l=>l.originalId&&l.originalId!==l.id);if(!alternatives.some(l=>l.originalMissing))return false;const candidate=[`Takk for hyggelig forespørsel om leie av møbler i perioden ${offerPeriod(source)}.`,legacyShortageIntro,...alternativeParagraphs(alternatives)].join('\n\n');return normalize(candidate)===normalize(value);});
}
export const standardTransportWindow='08.00–12.00';
export function weekendTransport(r){
 const day=s=>new Date(s+'T12:00:00Z').getUTCDay(),diff=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000;
 return day(r.start)===6&&day(r.end)===0&&diff(r.start,r.end)===1&&day(r.deliveryDate)===5&&diff(r.deliveryDate,r.start)===1&&day(r.pickupDate)===1&&diff(r.end,r.pickupDate)===1;
}
export function workflowCopy(r,mode='incl'){
 const alternatives=r.lines.filter(l=>!l.choices?.length&&l.originalId&&l.originalId!==l.id);
 const alternativeText=alternativeParagraphs(alternatives,mode);
 const shortages=alternatives.filter(l=>l.originalMissing);
 const checked=r.lines.length>0&&r.lines.every(l=>['ok','alternative'].includes(l.review)||(l.review==='missing'&&l.originalMissing&&l.originalId&&l.originalId!==l.id));
 const unresolvedShortage=r.lines.some(l=>l.review==='missing'&&!(l.originalMissing&&l.originalId&&l.originalId!==l.id));
 const availabilityText=shortages.length?(!unresolvedShortage&&r.lines.length>shortages.length?`Vi har gått gjennom ønskelisten din og kan bekrefte at vi har alle produktene tilgjengelig, ${shortages.length===1?'med ett lite unntak':'med noen få unntak'}.`:legacyShortageIntro):checked&&!alternatives.length?'Vi har gått gjennom ønskelisten din og kan bekrefte at vi har alle produktene tilgjengelig.':'';

 const period=offerPeriod(r);
 const message=choiceIntro(r);
 const intro=!message||message==='Takk for forespørselen. Her er vårt tilbud.'?`Takk for hyggelig forespørsel om leie av møbler i perioden ${period}.`:message;
 const groups=r.lines.filter(l=>l.choices?.length);
 const choiceText=groups.map(l=>{
  const name=l.originalName||l.name;
  const count=l.choices.length;
  const options=count===1?'ett alternativ':count===2?'to alternativer':count+' alternativer';
  const original=l.originalTotal??(l.id===l.originalId?l.total:null);
  const protectedPrice=Number.isFinite(original)&&(l.originalQuantity??l.quantity)===l.quantity&&
   l.choices.every(c=>Number.isFinite(c.total)&&offerAmount(c.total,mode)<=offerAmount(original,mode));
  if(count===1){
   const note=protectedPrice?' Du betaler ikke mer enn for varen du opprinnelig valgte.':'';
   return (l.originalMissing?'Av '+name+' har vi dessverre ikke ønsket antall tilgjengelig. Vi kan tilby ett alternativ i stedet.':
    'Vi har satt opp ett alternativ til '+name+'.')+note;
  }
  const item=/teppe/i.test(name)?'teppet':'varen';
  const cheaper=protectedPrice&&l.choices.some(c=>offerAmount(c.total,mode)<offerAmount(original,mode));
  const price=protectedPrice?'Du betaler ikke mer enn for '+item+' du opprinnelig valgte.':'';
  const saving=cheaper?' Velger du et rimeligere alternativ, reduseres totalprisen tilsvarende.':'';
  const shortage=l.quantity>1?' har vi dessverre ikke i ønsket antall i leieperioden.':' har vi dessverre ikke tilgjengelig i ønsket leieperiode.';
  return name+shortage+' Vi kan imidlertid tilby '+options+' som du finner i oversikten nedenfor.'+
   (price?'\n\n'+price+saving:'');
 });
 const fixed=r.lines.filter(l=>!l.choices?.length);
 const allOthersReady=fixed.length>0&&fixed.every(l=>l.review==='ok'&&l.id===l.originalId);
 const multiple=groups.some(l=>l.choices.length>1);
 const summary=allOthersReady&&multiple?'Vi har gått gjennom ønskelisten din og kan bekrefte at vi har alle produktene tilgjengelig, '+
  (groups.length===1?'med ett lite unntak.':'med noen få unntak.'):'';
 const details=groups.length?[summary,...choiceText,allOthersReady&&!multiple?'Vi har alle de øvrige produktene tilgjengelig.':'',...alternativeText]:[availabilityText,...alternativeText];
 const weekend=weekendTransport(r);
 const logistics=r.logistics||((r.deliveryMode==='pickup')?`Møblene hentes og returneres av kunden på ${warehouseAddress}. ${r.pickupTime&&r.returnTime?'Avtalte klokkeslett fremgår av oversikten ovenfor.':'Velg ledig hente- og returtid når du aksepterer tilbudet.'} Tidsbestilling er på hverdager mellom 08.00 og 15.45.`:customerVisits(r).length?`Vi utfører ${r.deliveryMode==='deliveryOnly'?'levering':'henting'} på hverdager innenfor tidsrommet ${standardTransportWindow}. ${r.deliveryMode==='deliveryOnly'?'Kunden returnerer':'Kunden henter'} selv på ${warehouseAddress}, til valgt tidspunkt mellom 08.00 og 15.45.`:`Vi utfører levering og henting på hverdager innenfor tidsrommet ${standardTransportWindow}.\n\n${weekend?`Siden du ønsker å leie møblene i helgen ${period}, vil levering derfor skje ${longDate(r.deliveryDate,true)} og henting ${longDate(r.pickupDate,true)}. Dette medfører ingen ekstra kostnader, så du får disponere møblene gjennom hele helgen til samme pris.\n\n`:''}Vi ber om at du sørger for at vi har tilgang til boligen for både levering og henting innenfor det oppgitte tidsrommet.`);
 const payment=!r.payment||['Faktura sendes på e-post med 7 dagers betalingsfrist.','Faktura sendes på e-post i forbindelse med levering, med 7 dagers betalingsfrist.'].includes(r.payment)?`Faktura sendes på e-post i forbindelse med ${r.deliveryMode==='pickup'?'uthenting':'levering'}, med 7 dagers betalingsfrist.`:r.payment;
 return {confirmationIntro:r.confirmationIntro||`Takk for bestillingen. Vi bekrefter herved leie av møbler i perioden ${period}, i henhold til avtalt tilbud og oversikten nedenfor.`,intro:r.project||message&&message!=='Takk for forespørselen. Her er vårt tilbud.'?intro:[intro,...details].filter(Boolean).join('\n\n'),logistics,payment};
}
