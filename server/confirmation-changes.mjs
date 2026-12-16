import {offerAmount,offerPriceMode,offerVatLabel} from '../public/admin/offer-prices.js';
import {customerVisits} from '../public/admin/transport-model.js';
export function confirmationChanges(previous,current){
 if(!previous)return null;
 const mode=offerPriceMode(current);
 const vat=offerVatLabel(mode);
 const money=n=>new Intl.NumberFormat('nb-NO',{maximumFractionDigits:2}).format(n)+' kr';
 const summary=[],used=new Set(),rows=(current.lines||[]).map(line=>{
 let index=(previous.lines||[]).findIndex((old,i)=>!used.has(i)&&old.key!=null&&old.key===line.key);
 if(index<0)index=(previous.lines||[]).findIndex((old,i)=>!used.has(i)&&old.id===line.id);
 if(index<0){summary.push(`Vi har lagt til ${line.name} (${line.quantity} stk.).`);return [{label:'Ny',text:''}];}
 used.add(index);const old=previous.lines[index],changes=[];
 if(old.id!==line.id)summary.push(line.originalMissing===true?`${old.name} er dessverre ikke tilgjengelig i ønsket antall. Vi har derfor erstattet den med ${line.name} (${line.quantity} stk.).`:`Vi har byttet ${old.name} med ${line.name} (${line.quantity} stk.).`);
 if(old.id!==line.id&&old.quantity===line.quantity&&Number.isFinite(old.total)&&Number.isFinite(line.total)){const difference=Math.round((offerAmount(old.total,mode)-offerAmount(line.total,mode))*100)/100;
 if(difference>0)summary.push(`Du sparer ${money(difference)} i leie ${vat}`);
 else if(difference<0)summary.push(`Leieprisen øker med ${money(-difference)} ${vat}`);
 else if(line.originalMissing)summary.push('Leieprisen er uendret. Du betaler ikke ekstra for erstatningsvaren.');}
 if(old.id===line.id&&old.quantity!==line.quantity)summary.push(`Antallet av ${line.name} er endret fra ${old.quantity} til ${line.quantity} stk.`);
 if(old.id===line.id&&old.quantity===line.quantity&&old.total!==line.total)summary.push(`Leieprisen for ${line.name} er endret.`);
 if(old.id!==line.id)changes.push({label:line.originalMissing===true?'Erstatning ved mangel':'Byttet vare',text:'Erstatter '+old.name});
 if(old.quantity!==line.quantity)changes.push({label:'Endret antall',text:`${old.quantity} → ${line.quantity} stk.`});
 return changes;
 });
 const removed=(previous.lines||[]).filter((_,i)=>!used.has(i)).map(l=>({id:l.id,name:l.name,quantity:l.quantity,...(l.image?{image:l.image}:{}),...(l.isAddon?{isAddon:true}:{})}));
 for(const l of removed)summary.push(`${l.name} (${l.quantity} stk.) er fjernet.`);
 const date=v=>v?v.split('-').reverse().join('.'):'ikke avtalt';
 if(previous.start!==current.start||previous.end!==current.end)summary.push(`Leieperioden er endret til ${date(current.start)}–${date(current.end)}.`);
 for(const [key,label]of [['deliveryDate','Levering/uthenting'],['pickupDate','Henting/retur']])if(previous[key]!==current[key])summary.push(`${label} er endret til ${date(current[key])}.`);
 const methods={delivery:'levering og henting hos deg',pickup:'selvhenting og egen retur på lageret vårt på Strømmen',deliveryOnly:'levering hos deg og egen retur på lageret vårt på Strømmen',collectionOnly:'selvhenting på lageret vårt på Strømmen og henting hos deg',undecided:'transport som avklares i tilbudet'};
 if(previous.deliveryMode!==current.deliveryMode)summary.push(methods[previous.deliveryMode]&&methods[current.deliveryMode]?`Leveringsmåten er endret fra ${methods[previous.deliveryMode]} til ${methods[current.deliveryMode]}.`:`Leveringsmåten er endret til ${methods[current.deliveryMode]||'det som fremgår av bekreftelsen'}.`);
 if(previous.transport!==current.transport){const amount=offerAmount(current.transport,mode);summary.push(amount===null?'Transportprisen må avklares.':`Ny transportpris er ${money(amount)} ${vat}`);}
 if((previous.pickupAddress||'')!==(current.pickupAddress||'')&&current.deliveryMode==='delivery')summary.push('Henteadressen er endret til '+(current.pickupAddress||current.deliveryAddress)+'.');
 if(previous.deliveryAddress!==current.deliveryAddress&&current.deliveryMode!=='pickup')summary.push(current.deliveryAddress?`Leverings-/henteadressen er endret til ${current.deliveryAddress}.`:'Leverings-/henteadressen må avtales.');
 for(const [key,label]of [['discount','Rabatt'],['scope','Prisgrunnlag'],['payment','Betalingsvilkår'],['logistics','Praktiske avtaler'],['confirmationIntro','Innledning']])if((previous[key]??'')!==(current[key]??''))summary.push(`${label} er endret.`);
 for(const visit of customerVisits(current)){if((previous[visit.field]||'')!==(current[visit.field]||'')){const label=visit.field==='pickupTime'?'Tidspunkt for selvhenting':'Tidspunkt for egen retur';summary.push(current[visit.field]?`${label} er endret til kl. ${current[visit.field]}.`:`${label} avtales på nytt.`);}}
 const otherItemsUnchanged=removed.length>0&&(current.lines||[]).length>0&&rows.every(c=>!c.length)&&(current.lines||[]).every(l=>(previous.lines||[]).some(old=>old.id===l.id&&old.quantity===l.quantity&&old.total===l.total));
 return {removalDisplay:'rows',rows,removed,summary:summary.length?'Vi har oppdatert bestillingen: '+summary.join(' ')+(otherItemsUnchanged?' Øvrige varer er uendret.':''):''};
}
export async function lastSentConfirmation(record,db){
 for(const h of [...(record.history||[])].reverse().filter(h=>h.type==='confirmation')){
 if(h.sentAt)return h.document?.workflow||null;
 const [[job]]=await db.execute("SELECT status FROM ku_enquiry_mail WHERE submission_id=? AND channel='customer' FOR UPDATE",[h.id]);
 if(job?.status==='sent')return h.document?.workflow||null;
 }return null;
}

// The first confirmation may differ from the accepted offer. Subsequent
// confirmations always compare against the last actually sent confirmation.
export async function confirmationBaseline(record,db){
 const confirmed=await lastSentConfirmation(record,db);if(confirmed)return confirmed;
 const offer=(record.history||[]).find(h=>h.type==='offer'&&h.id===record.acceptedOfferId);
 if(!offer?.document?.workflow)return null;
 if(record.acceptanceSource==='admin'&&record.manualSelection)return {...offer.document.workflow,...record.manualSelection};
 const decision=record.history.find(h=>h.type==='acceptance'&&h.document?.workflow?.selected&&h.document.workflow.acceptedAt===record.acceptedAt);
 if(decision)return decision.document.workflow;
 if(offer.sentAt)return offer.document.workflow;
 const [[job]]=await db.execute("SELECT status FROM ku_enquiry_mail WHERE submission_id=? AND channel='customer' FOR UPDATE",[offer.id]);
 return job?.status==='sent'?offer.document.workflow:null;
}
