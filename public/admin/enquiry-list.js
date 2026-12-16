import {progressBadge} from './rental-progress.js?v=case5';
import {activityDate} from './enquiry-activity.js?v=case5';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v.split('-').reverse().join('.'):'';
import {rentalFollowUp} from '../rental-follow-up.js';
export function openFollowUp(r,today,leadDays){
 return ['cancelled','completed','confirmed'].includes(r.status)?null:rentalFollowUp(r.start,leadDays,today);
}
export function followUpMarkup(r,today,leadDays){
 const timing=openFollowUp(r,today,leadDays);
 if(!timing)return '';
 const {days,until}=timing;
 const start=days===0?'Leiestart i dag':days<0?'Leiestart var for '+(-days)+' dager siden':days+' '+(days===1?'dag':'dager')+' til leiestart';
 const status=until===0?'Klar for oppfølging':until<0?'Oppfølging på overtid':'Oppfølging om '+until+' '+(until===1?'dag':'dager');
 return '<small class="enquiry-follow-up" data-due="'+(until<=0)+'"><strong>'+status+'</strong> · '+date(timing.date)+'<br>'+start+'</small>';
}
export function enquiryListStatus(r,mail=[],now=Date.now()){
 if(r.status==='waiting')return 'Avventer tilgjengelighetsbekreftelse';
 if(r.status==='completed')return r.kind==='purchase'?'Kjøp fullført':'Returnert / hentet';
 if(r.status==='cancelled'&&r.closureReason==='declined')return 'Avslått av administrator';
 if(r.status==='cancelled')return r.customerReply?.action==='decline'?'Tilbud avslått':r.history?.some(h=>h.type==='confirmation')?'Avbestilt':'Avsluttet';
 if(r.status==='changes_requested')return 'Endring ønsket';
 if(r.status==='offered'&&r.offerAcceptance?.expiresAt<now)return 'Tilbud utløpt';
 const type=r.status==='confirmed'?'confirmation':r.status==='offered'?'offer':null;
 if(type){const h=r.history?.filter(h=>h.type===type).at(-1),job=mail.find(m=>m.reference===h?.id&&m.channel==='customer'),name=type==='offer'?'Tilbud':'Ordrebekreftelse';
 if(h?.sentAt||job?.status==='sent')return type==='confirmation'?'Ordrebekreftelse sendt':'Tilbud sendt';
 return name+(job?.status==='failed'?' · sendefeil':job?.status==='uncertain'?' · usikker sending':job?.status==='sending'?' sendes':job?.status==='pending'?' i kø':' registrert');}
 if(r.status==='accepted')return 'Tilbud akseptert';
 return r.offerStartedAt?'Tilbud utarbeides':'Ny henvendelse';
}
export function enquiryListSummary(r){
 const lines=(r.lines||[]).filter(l=>Number.isInteger(l.quantity)&&l.quantity>0),types=new Set(lines.map(l=>l.id)).size,total=lines.reduce((n,l)=>n+l.quantity,0);
 const products=types?`${types} ${types===1?'produkttype':'produkttyper'} · ${total} stk. totalt`:'Ingen produkter valgt';
 const period=r.kind==='purchase'?r.deliveryTime||'Levering avtales':r.start&&r.end?`${date(r.start)} – ${date(r.end)}`:r.start?`Fra ${date(r.start)} · sluttdato avklares`:r.end?`Til ${date(r.end)} · startdato avklares`:'Periode ikke avklart';
 const extras=r.project?.extraLines?.length||0;
 return {products:extras?products+' · '+extras+' uten lager':products,period,address:r.deliveryMode==='pickup'?'':r.deliveryAddress||''};
}
export function enquiryListRow(r,tab,mail=[],today,leadDays){const s=enquiryListSummary(r);return `<a class="enquiry-item" href="/admin/enquiries.html?id=${encodeURIComponent(r.id)}&tab=${encodeURIComponent(tab)}"><div class="enquiry-list-main"><strong>${r.kind==='purchase'?'Kjøp · ':''}${r.project?esc(r.project.title)+' · ':''}${esc(r.email)}</strong>${s.address?`<small class="enquiry-list-address">${esc(s.address)}</small>`:''}<small>${r.requestType==='proposal'?'Få et forslag · ':''}${esc(s.products)}</small>${r.submittedPrice?`<small>Sum ved innsending: ${esc(r.submittedPrice)}</small>`: ''}</div><div class="enquiry-list-state"><span class="enquiry-list-badge">${esc(enquiryListStatus(r,mail))}</span>${progressBadge(r.jobProgress)}</div><div class="enquiry-list-period"><span>${esc(s.period)}</span>${followUpMarkup(r,today,leadDays)}<small>Mottatt ${esc(activityDate(r.receivedAt))}</small></div><span class="enquiry-list-arrow" aria-hidden="true">→</span></a>`;}
