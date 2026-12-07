import {activityDate,activityMarkup,enquiryActivity} from './enquiry-activity.js?v=lagerark20261124';
import {offerAmount,offerPriceMode,offerTotals,offerVatLabel} from './offer-prices.js';
import {warehouseAddress,workflowTransport} from './transport-model.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=value=>Number.isFinite(value)?value.toLocaleString('nb-NO',{maximumFractionDigits:2})+' kr':'Ikke oppgitt';
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v.split('-').reverse().join('.'):'Ikke registrert';
const when=(v,time)=>date(v)+(v&&time?' kl. '+time:'');
const field=(name,value)=>`<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`;
export const completedRental=r=>r.kind!=='purchase'&&r.status==='completed';
export const linkedJob=r=>/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(r.stylingJobId)?r.stylingJobId:null;

export function thanksStatus(r,mail){
 const event=enquiryActivity(r,mail).find(e=>e.type==='return');
 return event?(event.sent?'Sendt':event.status):r.thankYouRequested===false?'Ikke sendt':'Ikke registrert';
}

export function jobSummary({history=[],units=[],deviations=[]}){
 const times=history.filter(e=>e.state==='returned').map(e=>Number(e.created)).filter(t=>Number.isFinite(t)&&t>0);
 const last=times.length?Math.max(...times):null;
 return (last?field('Siste registrerte lagerretur',activityDate(last)):'')+
   deviations.map(d=>{
    const unit=units.find(u=>u.id===d.item);
    return field(d.kind==='damage'?'Skade':'Meldt savnet',[unit?.name||d.item,d.note].filter(Boolean).join(' · '));
   }).join('');
}

export function rentalSummary(r,mail){
 const doc=r.history?.findLast(h=>h.type==='confirmation'&&h.document?.workflow)?.document;
 const order={...r,...doc?.workflow};
 const lines=order.lines||[];
 const mode=doc?(doc.priceMode==='excl'?'excl':'incl'):offerPriceMode(order);
 const totals=offerTotals({...order,lines},mode);
 const pickup=['pickup','collectionOnly'].includes(order.deliveryMode);
 const dropoff=['pickup','deliveryOnly'].includes(order.deliveryMode);
 const address=order.deliveryMode==='pickup'?warehouseAddress:order.deliveryAddress;
 const job=linkedJob(r);
 const sum=(title,n)=>`<div><dt>${esc(title)}</dt><dd>${money(n)}</dd></div>`;
 return `<section class="rental-summary">
   <div class="rental-heading"><div><span class="enquiry-status-tag">✓ Levering / retur fullført</span>
    <h2>${esc(address||'Adresse ikke registrert')}</h2>${esc(r.email)}</div>
    ${job?`<a class="button button-outline" href="/styling/index.html?job=${job}">Åpne oppdrag →</a>`:''}</div>
   <dl class="rental-facts">
    ${field('Leieperiode',date(order.start)+' – '+date(order.end))}
    ${field(pickup?'Avtalt uthenting':'Avtalt utkjøring',when(order.deliveryDate,order.pickupTime))}
    ${field(dropoff?'Avtalt retur':'Avtalt henting',when(order.pickupDate,order.returnTime))}
    ${order.deliveryMode==='delivery'&&order.pickupAddress?field('Henteadresse',order.pickupAddress):''}
    ${pickup!==dropoff?field(pickup?'Uthentingssted':'Retursted',warehouseAddress):''}
    ${field(r.manualReturnConfirmed?'Retur bekreftet manuelt':'Retur bekreftet',activityDate(r.returnedAt))}
    <div><dt>Takke-e-post</dt><dd id="thanksStatus">${esc(thanksStatus(r,mail))}</dd></div>
   </dl>
   ${job?'<dl class="rental-facts" id="jobSummary"></dl>':''}
   <h3>Produkter og tjenester</h3>
   <ul class="rental-lines">${lines.map(l=>`<li>
    ${l.image?`<img src="${esc(l.image)}" alt="">`:'<span></span>'}
    <div><strong>${esc(l.name)}</strong><small>${esc(l.quantity)} stk.</small></div>
    <span>${money(offerAmount(l.total,mode))}</span></li>`).join('')}</ul>
   ${lines.length?'':'<p>Ingen varelinjer registrert.</p>'}
   <dl class="rental-sums">${sum('Leiesum '+offerVatLabel(mode),lines.length?totals.rental:null)}
    ${sum(workflowTransport(order).transportLabel,totals.transport)}
    ${totals.discount?sum('Rabatt',-totals.discount):''}
    ${sum(totals.label,lines.length?totals.total:null)}</dl>
   <small>Referanse: ${esc(r.id)}</small>
 </section>${activityMarkup(r,mail)}`;
}
