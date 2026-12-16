import {selfPickup,planLabel,lineTime} from '../public/admin/purchase-delivery.js';
import {warehouseAddress,customerVisits} from '../public/admin/transport-model.js';
import {standardTransportWindow,weekendTransport,workflowCopy} from '../public/admin/offer-copy.js';
import {pickupSlots} from './pickup-schedule.mjs';
import {parseDateOnly} from '../public/rental-dates.js';

const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize=s=>s.trim().toLocaleLowerCase('nb-NO').replace(/[,\s]+/g,' ');
const dateFormat=new Intl.DateTimeFormat('nb-NO',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
function dateLabel(date){
 const time=parseDateOnly(date);
 if(time===null)return 'Dato avtales';
 const label=dateFormat.format(time);
 return label[0].toUpperCase()+label.slice(1);
}

function transportInfo(r,confirmation){
 const mode=r.deliveryMode||'delivery',undecided=mode==='undecided';
 const visits=customerVisits(r);
 const address=(mode==='pickup'?warehouseAddress:r.deliveryAddress||'').trim();
 const separate=mode==='delivery'&&r.pickupAddress?.trim()&&normalize(r.pickupAddress)!==normalize(address);
 const addresses=[{label:({pickup:'Hente- og returadresse',deliveryOnly:'Leveringsadresse',collectionOnly:'Henteadresse',undecided:'Adresse'})[mode]||
  (separate?'Leveringsadresse':'Leverings- og henteadresse'),value:address||'Adresse avtales'}];
 if(separate)addresses.push({label:'Henteadresse',value:r.pickupAddress.trim()});
 const billing=r.billingAddress?.trim();
 const invoice=billing?(address&&normalize(billing)===normalize(address)?'Samme adresse brukes til fakturering.':'Fakturaadresse: '+billing):'';
 // A changed window in the standard text is unambiguous. Preserve other free text verbatim.
 const note=r.logistics?.trim()||'';
 const standard=note?workflowCopy({...r,logistics:''}).logistics.trim():'';
 const window=note.match(/(?:[01]\d|2[0-3])[.:][0-5]\d\s*[–-]\s*(?:[01]\d|2[0-3])[.:][0-5]\d/)?.[0];
 const custom=note===standard||window&&standard.replace(standardTransportWindow,window)===note?'':note;
 const legs=['pickupTime','returnTime'].map((field,i)=>{
  const self=visits.some(v=>v.field===field);
  const label=undecided?(i?'Henting / retur':'Levering / uthenting'):self?(i?'Retur':'Uthenting'):(i?'Henting':'Levering');
  const date=i?r.pickupDate:r.deliveryDate;
  const time=self&&r[field]?'Kl. '+r[field].replace(':','.'):custom?'Se avtale nedenfor':undecided?'Avklares':
   self?(confirmation?'Tid avtales':'Velges ved aksept'):'Kl. '+(window||standardTransportWindow);
  return {label,date,time,place:self&&mode!=='pickup'?warehouseAddress:''};
 });
 const access=undecided||mode==='pickup'?'':mode==='deliveryOnly'?'Vi ber deg sørge for at vi har tilgang til boligen ved levering.':
  mode==='collectionOnly'?'Vi ber deg sørge for at vi har tilgang til boligen ved henting.':
  separate?'Vi ber deg sørge for tilgang til begge adressene innenfor oppgitte tidsrom.':
  r.deliveryDate===r.pickupDate?'Vi ber deg sørge for at vi har tilgang til boligen ved både levering og henting.':
  'Vi ber deg sørge for at vi har tilgang til boligen begge dager innenfor oppgitte tidsrom.';
 const weekdays=({deliveryOnly:'Vi leverer på hverdager.',collectionOnly:'Vi henter på hverdager.',
  undecided:'Transport avtales nærmere og utføres på hverdager.'})[mode];
 const hours=[pickupSlots[0],pickupSlots.at(-1)].map(t=>t.replace(':','.')).join(' og ');
 const booking=visits.length?(mode==='pickup'?'Uthenting og retur på lageret skjer på hverdager mellom ':'Lageret er åpent for '+(mode==='deliveryOnly'?'retur':'uthenting')+' mellom ')+hours+'.':'';
 const weekend=mode==='delivery'&&!custom&&weekendTransport(r)?'Du disponerer møblene gjennom hele helgen uten ekstra kostnader.':'';
 return {addresses,invoice,legs,access,custom,info:[weekdays,booking,weekend].filter(Boolean).join(' ')};
}

// The time selectors already identify the date for each visit to the warehouse.
export function replyDeliveryText(r){
 const visits=customerVisits(r);
 if(!visits.length)return offerTransport({workflow:r,documentType:'offer'}).text;
 const {addresses,invoice,legs,access,custom}=transportInfo(r,false);
 const lines=addresses.map(a=>a.label+': '+a.value);
 if(visits.length===2)lines[0]='Selvhenting og retur\n'+warehouseAddress;
 for(const [i,leg] of legs.entries()){
  const field=i?'returnTime':'pickupTime';
  if(!visits.some(v=>v.field===field))lines.push(leg.label+': '+dateLabel(leg.date)+' · '+leg.time);
 }
 if(visits.length===1)lines.push((visits[0].field==='pickupTime'?'Selvhenting':'Retur')+' på lageret: '+warehouseAddress);
 return [...lines,invoice,custom,access].filter(Boolean).join('\n');
}

export function transportIconNames(r){
 if(r.kind==='purchase')return ['pin',selfPickup(r)?'pickup':'truck'];
 return ['pin','truck','return',...(['pickup','undecided'].includes(r.deliveryMode)?[]:['key'])];
}

export function purchaseTransport(snapshot){
 const r=snapshot.workflow,pickup=selfPickup(r);
 const title=pickup?'Egen henting':'Levering';
 const addresses=[{label:pickup?'Hentested':'Leveringsadresse',value:r.deliveryAddress?.trim()||'Avklares'}];
 const note=r.logistics?.trim()||'';
 const detail=/^(ønsker levering|levering|egen henting|henter selv(?: etter avtale)?|henting)$/i.test(note)?'':note;
 const items=snapshot.lines?.length?snapshot.lines:r.lines||[];
 const exceptions=items.filter(l=>lineTime(r,l)).length;
 const plan=planLabel(r)+(exceptions&&r.deliveryPlan==='together'?' når alle varene er klare.':'');
 const common=r.deliveryTime?.trim()||'Avklares';
 const split=r.deliveryPlan==='split';
 const schedule=split?(pickup?'Varene kan hentes fortløpende etter oppgitte hentetider.':'Varene leveres fortløpende etter oppgitte leveringstider.'):
  exceptions===items.length?'Se tidspunkt ved hvert produkt.':'Øvrige varer: '+common;
 const legs=[{label:pickup?'Hentetid':'Leveringstid',icon:pickup?'pickup':'truck',
  time:split||exceptions?plan:common,place:[split||exceptions?schedule:plan,detail].filter(Boolean).join(' · ')}];
 return {title,...transportPanel(snapshot,{addresses,legs})};
}

export function offerTransport(snapshot){
 return transportPanel(snapshot,transportInfo(snapshot.workflow,snapshot.documentType==='confirmation'));
}

function transportPanel(snapshot,{addresses,invoice,legs,access,custom,info}){
 const icon=(name,size)=>{
  const src=snapshot.transportIcons?.[name]||'https://konseptuell.no/assets/offer-'+name+'.png';
  return `<img src="${escape(src)}" alt="" width="${size}" height="${size}" style="width:${size}px;height:${size}px;vertical-align:middle;border:0">`;
 };
 const table='role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;table-layout:fixed;border-collapse:collapse"';
 const font='font:14px/1.45 Arial,sans-serif;color:#30352b;overflow-wrap:anywhere;word-wrap:break-word';
 const muted='font:13px/1.45 Arial,sans-serif;color:#56634f';
 const rule='1px solid #bcc7b4';
 const single=legs.length===1;
 const detail=value=>value?`<div style="${muted};padding-top:3px">${escape(value)}</div>`:'';
 // Keep the stacked mobile layout when a mail client removes the stylesheet.
 function transportRows(){
  const wide=`.transport-rows .transport-label{display:table-cell!important;width:122px!important;padding-right:12px!important;vertical-align:middle!important}
   .transport-rows .transport-value{display:table-cell!important;vertical-align:middle!important;padding-top:0!important}
   .transport-rows .transport-cell{vertical-align:middle!important;padding-top:14px!important;padding-bottom:14px!important}
   .transport-rows .transport-time{font-size:14px!important}`;
  const row=(name,body)=>{
   const style='padding:10px 0;'+(name==='pin'?'':'border-top:'+rule);
   return `<tr class="transport-row"><td class="transport-cell" width="32" valign="top" style="width:32px;${style}">${icon(name,name==='pin'?20:19)}</td>
    <td class="transport-cell" valign="top" align="left" style="${font};text-align:left;${style}">${body}</td></tr>`;
  };
  const fields=(label,value,extra,address=false)=>`<div class="transport-label">${escape(label)}</div><div class="transport-value" style="clear:both;padding-top:2px"><div style="font-weight:600;${address?'font-size:15px':''}">${escape(value)}</div>${detail(extra)}</div>`;
  const addressRow=row('pin',addresses.map(({label,value},i)=>`<div style="padding-top:${i?6:0}px">${fields(label,value,i?'':invoice,true)}</div>`).join(''));
  const visits=legs.map(({label,date,time,place,icon:name},i)=>{
   const clock=single?'':`<table role="presentation" align="right" cellpadding="0" cellspacing="0" border="0" style="float:right;border-collapse:collapse"><tr><td class="transport-time" style="${font};font-size:13px;text-align:right;padding-left:6px">${escape(time)}</td></tr></table>`;
   return row(name||(i?'return':'truck'),clock+fields(label,single?time:dateLabel(date),place));
  }).join('');
  return `<style>@media screen and (min-width:591px){${wide}}</style><!--[if mso]><style>${wide}</style><![endif]-->
  <table ${table} bgcolor="#edf1e8"><tr><td bgcolor="#edf1e8" style="padding:3px 13px">
   <table class="transport-rows" ${table}>${addressRow}${visits}</table>
  </td></tr></table>`;
 }
 const html=`${transportRows()}
 ${custom?`<p style="${font};margin:14px 0 0">${escape(custom).replace(/\n/g,'<br>')}</p>`:''}
 ${access||info?`<table role="presentation" border="0" cellspacing="0" cellpadding="0" width="100%" style="width:100%;border-collapse:collapse"><tr>
 ${access?`<td width="27" valign="top" style="width:27px;padding-top:14px">${icon('key',18)}</td>`:''}
 <td valign="top" style="${font};padding-top:14px">${access}${info?`<div style="${muted};padding-top:3px">${info}</div>`:''}</td></tr></table>`:''}`;
 const text=[...addresses.map(a=>a.label+': '+a.value),invoice,...legs.map(l=>[l.label+': '+(single?l.time:parseDateOnly(l.date)===null?'Dato avtales':l.date.split('-').reverse().join('.')),single?'':l.time,l.place].filter(Boolean).join(' · ')),custom,access,info].filter(Boolean).join('\n');
 return {html,text};
}
