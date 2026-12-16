import {lineTime,planLabel} from './purchase-delivery.js';
import {activityDate,activityMarkup,progressMarkup,enquiryProgress} from './enquiry-activity.js?v=case5';
import {enquiryListStatus} from './enquiry-list.js?v=extras2';
import {offerTotals} from './offer-prices.js?v=extras2';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>Number.isFinite(n)?n.toLocaleString('nb-NO',{maximumFractionDigits:2})+' kr':'Ikke oppgitt';

export function purchaseHeading(r,mail){
 return `<h2>${esc(r.email)}</h2>${progressMarkup(r,mail)}
 <div class="enquiry-status-row"><span class="enquiry-status-tag" id="purchaseStatus">${esc(enquiryListStatus(r,mail))}</span>${r.customerReply?.agreement?.paymentObligation?'<span>Godkjent med betalingsplikt</span>':''}</div>
 <details class="enquiry-help purchase-details"><summary>Detaljer om henvendelsen</summary>
 <p class="enquiry-reference">Referanse: ${esc(r.id)}</p>
 ${r.customer?`<p>${esc(r.customer)}</p>`:''}${r.comment?`<p><strong>Kundens melding</strong><br>${esc(r.comment)}</p>`:''}</details>`;
}

export function purchaseHelp(r,mail){
 if(r.status==='accepted')return 'Kunden har godkjent kjøpet med betalingsplikt. Se gjennom ordrebekreftelsen før du sender den.';
 if(r.status==='confirmed')return 'Fullfør kjøpet når varene er levert eller hentet og nødvendig dokumentasjon er arkivert.';
 if(r.status==='changes_requested')return 'Kunden ber om endringer. Oppdater tilbudet og send det til ny godkjenning.';
 if(r.status==='offered'){
  const progress=enquiryProgress(r,mail);
  if(progress.outcome)return 'Tilbudet er utløpt. Send et oppdatert tilbud hvis kunden fortsatt ønsker å kjøpe.';
  if(!progress.done[2])return 'Utsendingen er ikke bekreftet. Se sendestatus under Aktivitet og dokumenter.';
  return 'Venter på kundens svar. Et oppdatert tilbud må godkjennes på nytt.';
 }
 return 'Kontroller produkter, priser, levering og vilkår. Du får se hele kjøpstilbudet før du sender det.';
}

export function purchaseRequirements(d){
 const missing=[];
 if(!d.lines.length||d.lines.some(l=>!l.name.trim()||!Number.isInteger(l.quantity)||l.quantity<1||l.quantity>999||l.total==null||l.total<0))missing.push('varelinjer');
 if(d.transport==null||d.transport<0)missing.push('frakt');
 if(d.discount==null||d.discount<0||d.discount>d.lines.reduce((n,l)=>n+l.total,0))missing.push('rabatt');
 for(const [key,label] of Object.entries({logistics:'leveringsmåte',deliveryAddress:'adresse eller hentested',deliveryTime:'leveringstid',returnCost:'returkostnad',payment:'betalingsvilkår'})){
  if(!d[key]?.trim())missing.push(label);
 }
 return missing.length?'Kontroller '+missing.join(', ')+'.':'Klar for gjennomgang.';
}

export function purchaseNextStep(r,mail){
 if(['completed','cancelled'].includes(r.status))return '';
 const confirmed=r.status==='confirmed',accepted=r.status==='accepted',editable=!confirmed&&!accepted;
 const preview=r.history.some(h=>h.type==='offer')?'Forhåndsvis oppdatert kjøpstilbud':'Forhåndsvis kjøpstilbud';
 return `<section class="next-step"><h3>Neste steg</h3><p id="purchaseHelp">${purchaseHelp(r,mail)}</p>
 ${editable?'<p class="hint" id="purchaseRequirements" role="status"></p>':''}
 <div class="actions">
 ${confirmed?'<button type="button" class="button dark" id="finishPurchase">Fullfør kjøp</button>':accepted?'<button type="button" class="button dark" data-action="confirmation">Forhåndsvis ordrebekreftelse</button>':`<button type="button" class="button dark" data-action="offer">${preview}</button>`}
 ${editable&&r.status!=='offered'?'<button type="button" class="text-button" data-action="save">Lagre utkast</button>':''}</div>
 ${editable?'<details class="more-actions"><summary>Flere handlinger</summary><div><button type="button" class="text-button" data-action="cancel">Avslutt henvendelse</button></div></details>':''}</section>`;
}

export function completedPurchase(r,mail){
 const doc=r.history.findLast(h=>h.type==='confirmation'&&h.document?.workflow)?.document;
 const order={...r,...doc?.workflow};
 const totals=offerTotals(order,'incl');
 const field=(title,value)=>`<div><dt>${title}</dt><dd>${esc(value||'Ikke oppgitt')}</dd></div>`;
 return `<section class="rental-summary purchase-summary">${purchaseHeading(r,mail)}
 <dl class="rental-facts">
 ${field('Leveringsmåte',order.logistics)}${field('Leveringsadresse eller hentested',order.deliveryAddress)}
 ${field('Avtalt leveringstid',[order.deliveryTime,planLabel(order)].filter(Boolean).join(' · '))}${field('Kjøp fullført',activityDate(r.closedAt))}
 </dl><h3>Produkter</h3>
 <ul class="rental-lines">${order.lines.map(l=>`<li>${l.image?`<img src="${esc(l.image)}" alt="">`:'<span></span>'}
 <div><strong>${esc(l.name)}</strong>${lineTime(order,l)?`<small>${esc(lineTime(order,l))}</small>`:''}<small>${esc(l.quantity)} stk.</small></div><span>${money(l.total)}</span></li>`).join('')}</ul>
 <dl class="rental-sums">${field('Varer inkl. mva.',money(totals.rental))}${field('Frakt',money(totals.transport))}
 ${totals.discount?field('Rabatt',money(-totals.discount)):''}${field(totals.label,money(totals.total))}</dl>
 <details class="enquiry-help"><summary>Spesifikasjon og vilkår</summary><dl class="rental-facts">
 ${order.specification?field('Sofaoppsett og spesifikasjon',order.specification):''}
 ${field('Anslått returkostnad ved angrerett',order.returnCost)}${field('Betalingsvilkår',order.payment)}</dl></details>
 </section>${activityMarkup(r,mail)}`;
}
