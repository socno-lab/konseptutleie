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
 const weekdays=({delivery:'Vi leverer og henter på hverdager.',deliveryOnly:'Vi leverer på hverdager.',collectionOnly:'Vi henter på hverdager.',
  undecided:'Transport avtales nærmere og utføres på hverdager.'})[mode];
 const hours=[pickupSlots[0],pickupSlots.at(-1)].map(t=>t.replace(':','.')).join(' og ');
 const booking=visits.length?(mode==='pickup'?'Uthenting og retur på lageret skjer på hverdager mellom ':'Lageret er åpent for '+(mode==='deliveryOnly'?'retur':'uthenting')+' mellom ')+hours+'.':'';
 const weekend=mode==='delivery'&&!custom&&weekendTransport(r)?'Du disponerer møblene gjennom hele helgen uten ekstra kostnader.':'';
 return {addresses,invoice,legs,access,custom,info:[weekdays,booking,weekend].filter(Boolean).join(' ')};
}

export function transportIconNames(r){
 return ['pin','truck','return',...(['pickup','undecided'].includes(r.deliveryMode)?[]:['key'])];
}

export function offerTransport(snapshot){
 const {addresses,invoice,legs,access,custom,info}=transportInfo(snapshot.workflow,snapshot.documentType==='confirmation');
 const icon=(name,size)=>{
  const src=snapshot.transportIcons?.[name]||'https://konseptuell.no/assets/offer-'+name+'.png';
  return `<img src="${escape(src)}" alt="" width="${size}" height="${size}" style="width:${size}px;height:${size}px;vertical-align:middle;border:0">`;
 };
 const table='role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;table-layout:fixed;border-collapse:collapse"';
 const font='font:14px/1.45 Arial,sans-serif;color:#30352b;overflow-wrap:anywhere;word-wrap:break-word';
 const muted='font:13px/1.45 Arial,sans-serif;color:#56634f';
 const rule='1px solid #bcc7b4';
 const addressHtml=addresses.map(({label,value})=>`<div style="padding-top:4px">${label}</div><div style="font-size:16px;font-weight:600;padding-top:2px">${escape(value)}</div>`).join('');
 // Separate rows keep times aligned even if only one date wraps onto a second line.
 const row=content=>`<tr>${legs.map((leg,i)=>`<td width="50%" valign="top" align="center" style="${font};width:50%;text-align:center;padding:0 5px;${i?'border-left:'+rule:''}">${content(leg,i)}</td>`).join('')}</tr>`;
 const columns=row(({label},i)=>`${icon(i?'return':'truck',19)}&nbsp; ${label}`)+
  row(({date})=>`<div style="font-weight:600;padding:6px 0 2px;text-wrap:balance">${dateLabel(date)}</div>`)+
  row(({time,place})=>escape(time)+(place?`<div style="${muted};padding-top:3px">${escape(place)}</div>`:''));
 const html=`<table ${table} bgcolor="#edf1e8"><tr><td bgcolor="#edf1e8" align="center" style="${font};text-align:center;padding:16px 12px">
  ${icon('pin',20)}${addressHtml}${invoice?`<div style="${muted};padding-top:4px">${escape(invoice)}</div>`:''}
  <table ${table}><tr><td style="font-size:1px;line-height:14px;height:14px;border-bottom:${rule}">&nbsp;</td></tr>
  <tr><td style="padding-top:14px"><table ${table}>${columns}</table></td></tr></table>
 </td></tr></table>
 ${custom?`<p style="${font};margin:14px 0 0">${escape(custom).replace(/\n/g,'<br>')}</p>`:''}
 ${access||info?`<table role="presentation" border="0" cellspacing="0" cellpadding="0" width="100%" style="width:100%;border-collapse:collapse"><tr>
 ${access?`<td width="27" valign="top" style="width:27px;padding-top:14px">${icon('key',18)}</td>`:''}
 <td valign="top" style="${font};padding-top:14px">${access}${info?`<div style="${muted};padding-top:3px">${info}</div>`:''}</td></tr></table>`:''}`;
 const text=[...addresses.map(a=>a.label+': '+a.value),invoice,...legs.map(l=>[l.label+': '+(parseDateOnly(l.date)===null?'Dato avtales':l.date.split('-').reverse().join('.')),l.time,l.place].filter(Boolean).join(' · ')),custom,access,info].filter(Boolean).join('\n');
 return {html,text};
}
