import {choiceEditor,choiceCard,readAlternatives,manualSelections,selectedMarkup} from './alternatives.js?v=choices5';
import {hasChoices,choicePrices} from './choice-prices.js?v=choices2';
import {planLabel} from './purchase-delivery.js';
import {effectiveReview,overviewBar,editBlock,deliveryBlock,lineSummary,productHeader,updateOverview,bindOverview} from './enquiry-overview.js?v=choices1';
import {purchaseHeading,purchaseNextStep,purchaseRequirements,completedPurchase,purchaseHelp} from './purchase-flow.js?v=delivery12';
import {progressPanel} from './rental-progress.js?v=case5';
import {completedRental,linkedJob,rentalSummary,jobSummary,thanksStatus} from './completed-rental.js?v=case5';
import {offerPriceMode,offerAmount,storedOfferAmount,offerTotals} from './offer-prices.js?v=extras2';
import {shortageReplacementPrice} from './replacement-price.js?v=replacement20261122';
import {canConfirmReturn} from './return-eligibility.js?v=case5';
import {nextStepMarkup,nextStepRequirements,nextStep,hasConfirmationChanges} from './enquiry-next-step.js?v=choices4';
import {enquiryListRow,enquiryListStatus,followUpMarkup,openFollowUp} from './enquiry-list.js?v=extras2';
import {activityMarkup,progressMarkup,activityDate} from './enquiry-activity.js?v=case5';
import {adminDateKeys,adminDateFieldMarkup,bindAdminDateFields,collectAdminDates,readAdminDateField,setAdminDateField} from './date-fields.js?v=datevalues20261121';
import {enquiryLineTotal} from './enquiry-line-pricing.js?v=purposemodal20261122';
import {configureSiteSettings} from '../site-settings.js?v=produktvalg2';
import {transportModes,customerVisits} from './transport-model.js';
import {workflowCopy,isLegacyGeneratedOfferIntro} from './offer-copy.js?v=choices4';
import {defaultTransportDates,transportDatesAfterPeriodChange} from './transport-dates.js?v=adminprices20261121';
import {enquiryTabs,enquiryGroup,closedLabel,osloToday} from './enquiries-model.js?v=case5';
const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateValue=id=>readAdminDateField($(id)),setDate=(id,value)=>setAdminDateField($(id),value);
import {manualOffers,extraMarkup,projectMarkup,calculationMarkup,readProject,bindProject} from './project-offer.js?v=extras2';
bindOverview($('editor'));
const openOffer=manualOffers(api);
function checkUploads(){if($('editor').querySelector('input[type=file]:disabled')&&record.status!=='cancelled')throw Error('Vent til bildet er lastet opp.');}
async function saveProject(){
 checkUploads();
 if(busy)throw Error('Vent til lagringen er ferdig.');
 busy=true;
 try{await saveAction('save',payload());}finally{busy=false;}
}
let confirmationLeadDays,manual=[];
let records=[],products=[],mail=[],record=null,pending=null,busy=false,activeTab=new URLSearchParams(location.search).get('tab')||'new',pickerKey=null,transportPeriod=null;
const labels={waiting:'Avventer tilgjengelighetsbekreftelse',superseded:'Erstattet før sending',changes_requested:'Endring ønsket',new:'Ny',offered:'Tilbud sendt',accepted:'Kunden har akseptert',confirmed:'Bekreftet',completed:'Returnert / hentet',cancelled:'Avsluttet',pending:'Venter',sending:'Sender',sent:'Sendt',failed:'Mislyktes',uncertain:'Usikker sendestatus'};
async function api(url,data){const r=await fetch(url,{method:data?'POST':'GET',headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});const v=await r.json();if(!r.ok)throw Error(v.error||'Kunne ikke fullføre.');return v;}
const dateLabel=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v.split('-').reverse().join('.'):v||'Dato ikke valgt';
function showEmail(html){const host=$('emailPreview'),root=host.shadowRoot||host.attachShadow({mode:'open'}),doc=new DOMParser().parseFromString(html,'text/html');root.replaceChildren(doc.body);}
function reportError(message){$('status').textContent=message;$('status').scrollIntoView({block:'center'});}
function list(){
 const today=osloToday(),q=$('search').value.toLowerCase();
 const manualRows=manual.filter(row=>(row.id+' '+row.email).toLowerCase().includes(q));
 $('manualEnquiries').hidden=!manualRows.length;
 $('manualRows').replaceChildren(...manualRows.map(row=>{
  const item=document.createElement('p'),close=document.createElement('button');
  close.type='button';close.className='button button-outline';close.textContent='Marker som fulgt opp';
  close.onclick=async()=>{
   close.disabled=true;
   try{await api('/api/admin/manual-enquiries/'+encodeURIComponent(row.id)+'/close',{});manual=manual.filter(other=>other.id!==row.id);list();}
   catch(error){close.disabled=false;reportError(error.message);}
  };
  item.append(row.email+' · '+new Date(Number(row.receivedAt)).toLocaleDateString('nb-NO')+' · '+row.id+' ',close);
  return item;
 }));
 const byTab=key=>records.filter(r=>enquiryGroup(r,today)===key);
 $('enquiryTabs').innerHTML=enquiryTabs.map(([key,title])=>{
  const group=byTab(key),due=group.filter(r=>openFollowUp(r,today,confirmationLeadDays)?.until<=0).length;
  return `<button type="button" data-tab="${key}" class="${activeTab===key?'active':''}" aria-pressed="${activeTab===key}">${title} (${group.length})${due?' · '+due+' til oppfølging':''}</button>`;
 }).join('');
 const dueOrder=r=>{const until=openFollowUp(r,today,confirmationLeadDays)?.until;return until<=0?until:Infinity;};
 $('list').innerHTML=byTab(activeTab).filter(r=>([r.id,r.email,r.project?.title,r.manualCustomer?.company,r.manualCustomer?.contact].join(' ')).toLowerCase().includes(q))
  .sort((a,b)=>dueOrder(a)-dueOrder(b)||b.receivedAt.localeCompare(a.receivedAt))
  .map(r=>enquiryListRow(r,activeTab,mail,today,confirmationLeadDays)).join('')||'<p>Ingen henvendelser.</p>';
}
let displayedDay=osloToday();
function refreshFollowUpDay(){
 const today=osloToday();
 if(today===displayedDay)return;
 displayedDay=today;list();
 if(record){const hint=$('editor').querySelector('.enquiry-follow-up');if(hint)hint.outerHTML=followUpMarkup(record,today,confirmationLeadDays);}
}
setInterval(refreshFollowUpDay,60000);
document.addEventListener('visibilitychange',refreshFollowUpDay);
function priceAttributes(gross){
 return `step="0.01" min="0" data-gross="${gross??''}" value="${offerAmount(gross,offerPriceMode(record))??''}"`;
}
function grossInput(field){
 const original=field.dataset.gross;
 return storedOfferAmount(field.value,original===''?null:Number(original),offerPriceMode(record));
}
function updateOfferTotal(draft){
 const output=$('offerTotal');
 if(!output)return;
 updateOverview($('editor'),record,draft,mail);
 const {total,label,rental,calculated}=offerTotals(draft,offerPriceMode(record));
 if(draft.project){
  const money=v=>v==null?'Avklares':v.toLocaleString('nb-NO',{maximumFractionDigits:2})+' kr';
  const p=draft.project;
  $('calculation').textContent='Leie '+money(rental)+' · Arbeid '+money(p.hours*p.rate)+' · Beregnet pakkepris '+money(calculated)+' · Til kunden '+money(total);
 }
 if(hasChoices(draft)){
  const range=choicePrices({...record,...draft});
  output.textContent=label+' · '+range.display;
  if(draft.project)$('calculation').textContent='Pakkepris etter valg · '+range.display;
  return;
 }
 output.textContent=label+' · '+(total===null?'Avklares':total.toLocaleString('nb-NO',{maximumFractionDigits:2})+' kr');
}
function renderPurchase(r){
 if(r.status==='completed'){
  document.querySelector('h1').textContent='Kjøp fullført';
  document.title='Kjøp fullført · Konseptuell';
  $('editor').innerHTML=completedPurchase(r,mail);
  return;
 }
 const locked=['confirmed','cancelled','accepted'].includes(r.status);
 const field=(id,title,value,number=false)=>`<label>${title}<input id="${id}" ${number?'type="number" min="0" step="0.01"':''} value="${esc(value)}"></label>`;
 $('editor').innerHTML=`${purchaseHeading(r,mail)}
 ${overviewBar(true)}
 <fieldset class="case-purchase" aria-label="Levering, varer og priser inkl. mva." ${locked?'disabled':''}>
 ${deliveryBlock(`<div class="case-grid">${field('logistics','Leveringsmåte',r.logistics)}${field('deliveryAddress','Leveringsadresse eller hentested',r.deliveryAddress)}${field('deliveryTime','Felles leveringstid',r.deliveryTime)}
 <label>Leveringsvalg<select id="deliveryPlan">${['together','split'].map(deliveryPlan=>`<option value="${deliveryPlan}" ${r.deliveryPlan===deliveryPlan?'selected':''}>${planLabel({...r,deliveryPlan})}</option>`).join('')}</select></label></div>
 <p>Felles tid gjelder med mindre du angir en egen tid på produktet. Ved samlet levering eller henting må alle varene være klare.</p>`,true)}
 ${productHeader}
 <small class="purchase-pricing">Varer og priser inkl. mva.</small>
 ${r.lines.map((l,i)=>`<details class="case-line">
 ${lineSummary(l.image?`<img src="${esc(l.image)}" alt="">`:'<span></span>','<strong class="product-name">'+esc(l.name)+'</strong>')}
 <div class="case-fields"><div class="case-grid">${field('item'+i,'Produkt og variant',l.name)}${field('qty'+i,'Antall',l.quantity,true)}${field('sum'+i,'Linjesum i kr',l.total,true)}
 <label>Egen leveringstid<input id="lineDeliveryTime${i}" maxlength="150" placeholder="Bruk felles tid" value="${esc(l.deliveryTime||'')}"></label></div>
 <p>Endrer du antallet, beregnes linjesummen på nytt fra lagret stykkpris. Kontroller summen før sending.</p>
 <button type="button" class="text-button" data-finish>Ferdig</button></div></details>`).join('')}
 ${editBlock('Frakt og rabatt',`<div class="case-grid">${field('transport','Frakt i kr',r.transport,true)}${field('discount','Rabatt i kr',r.discount,true)}</div>`,'costSummary')}
 ${editBlock('Spesifikasjon og vilkår',field('specification','Sofaoppsett og spesifikasjon',r.specification)+field('returnCost','Anslått returkostnad ved angrerett',r.returnCost)+field('payment','Betalingsvilkår',r.payment))}
 </fieldset>
 ${purchaseNextStep(r,mail)}${activityMarkup(r,mail)}`;
 updatePurchase();
 if(locked){
  $('editor').querySelectorAll('.case-action').forEach(action=>action.classList.add('read-only'));
  $('reviewNext').hidden=true;
  for(const b of $('editor').querySelectorAll('[data-finish]'))b.hidden=true;
 }
}
function purchaseData(){
 const num=id=>$(id).value===''?null:Number($(id).value);
 return {revision:record.revision,lines:record.lines.map((l,i)=>({key:l.key,name:$('item'+i).value,quantity:num('qty'+i),total:num('sum'+i),deliveryTime:$('lineDeliveryTime'+i).value})),transport:num('transport'),discount:num('discount'),...Object.fromEntries(['logistics','deliveryAddress','deliveryTime','deliveryPlan','returnCost','payment','specification'].map(id=>[id,$(id).value]))};
}
function updatePurchase(){
 const d=purchaseData();
 if(!record.deliveryPlan&&$('deliveryPlan').disabled)d.deliveryPlan='';
 for(const option of $('deliveryPlan').options){
  const label=planLabel({...d,deliveryPlan:option.value});
  if(option.textContent!==label)option.textContent=label;
 }
 if($('purchaseRequirements'))$('purchaseRequirements').textContent=purchaseRequirements(d);
 updateOverview($('editor'),record,d,mail);$('buyTotal').textContent=[d.transport,d.discount,...d.lines.map(l=>l.total)].includes(null)?'Fyll ut alle beløp':'Totalt inkl. mva. · '+(d.lines.reduce((a,l)=>a+l.total,0)+d.transport-d.discount).toLocaleString('nb-NO',{maximumFractionDigits:2})+' kr';
}
function renderCompletedRental(r){
 document.querySelector('h1').textContent='Avsluttet leieforhold';
 document.title='Avsluttet leieforhold · Konseptuell';
 $('backToList').href='/admin/enquiries.html?tab=closed';
 $('editor').innerHTML=rentalSummary(r,mail);
 const target=$('jobSummary');
 if(target)api('/api/styling/job-returns/'+linkedJob(r))
  .then(data=>{target.innerHTML=jobSummary(data);})
  .catch(()=>{target.textContent='Kunne ikke hente lagerhistorikk. Prøv å åpne oppdraget.';});
}
function documentFields(r){
 const order=['accepted','confirmed'].includes(r.status);
 const titles={intro:'Innledning i tilbud',confirmationIntro:'Innledning i ordrebekreftelse',logistics:'Levering og henting – tidsrom og avtaler',payment:'Betalingsvilkår',changeReason:'Kommentar til endringene (valgfritt)'};
 const field=k=>`<label>${titles[k]}<textarea id="${k}">${esc(r[k])}</textarea>${k==='intro'?'<button type="button" id="resetOfferIntro" class="text-button">Bruk standardtekst</button>':''}</label>`;
 const secondary=order?'intro':'confirmationIntro';
 return editBlock(order?'Ordrebekreftelse og vilkår':'Tilbudstekst og vilkår',
  field(order?'confirmationIntro':'intro')+field('logistics')+field('payment')+field('changeReason')+
  `<details><summary>${titles[secondary]}</summary>${field(secondary)}</details>`);
}

function render(){
 const r=record;
 const help=$('enquiryHelp');
 if(!help.closest('details')){
  const info=document.createElement('details');
  info.className='case-help';
  info.innerHTML='<summary>Om kundedata og oppbevaring</summary>';
  $('backToList').after(info);info.append(help);
 }
 help.closest('details').hidden=r.status==='completed';
 document.querySelector('h1').textContent='Henvendelse';document.title='Henvendelse · Konseptuell';$('overview').hidden=true;$('backToList').hidden=false;$('backToList').href='/admin/enquiries.html?tab='+activeTab;$('editor').hidden=false;if(r.kind==='purchase'){document.querySelector('h1').textContent='Kjøpshenvendelse';return renderPurchase(r);}if(completedRental(r))return renderCompletedRental(r);const input=(key,title,type='text')=>type==='date'?adminDateFieldMarkup(key,title,r[key]):`<label>${title}<input id="${key}" type="${type}" ${type==='number'?priceAttributes(r[key]):'value="'+esc(r[key])+'"'}></label>`;
 $('editor').innerHTML=`<h2>${esc(r.email)}</h2>${r.submittedPrice?`<p><strong>Sum ved innsending: ${esc(r.submittedPrice)}</strong></p>`: ''}${progressMarkup(r,mail)}${progressPanel(r)}${r.status==='offered'&&r.history?.findLast(h=>h.type==='offer')?.followUpEnabled&&r.offerFollowUpStoppedFor!==r.offerAcceptance?.offerId?'<p><button id="stopOfferFollowUp" type="button" class="button">Stopp automatisk oppfølging</button></p>':''}<div class="enquiry-status-row"><span class="enquiry-status-tag">${esc(r.status==='cancelled'&&r.closureReason==='declined'?'Avslått av administrator':labels[r.status]||r.status)}</span><span>${r.reserved?'Produkter reservert':r.returnedAt?'Reservasjon frigitt':'Ingen lagerreservasjon'}</span>${followUpMarkup(r,osloToday(),confirmationLeadDays)}</div><details class="enquiry-help"><summary>Detaljer om henvendelsen</summary><p class="enquiry-reference">Referanse: ${esc(r.id)}</p>${r.requestType==='proposal'?'<p>Få et forslag: Les beskrivelsen, ønsket sted, periode og budsjett i den mottatte e-posten. Legg til produkter og avklar datoer, leveringsmåte og eventuell adresse før du sender tilbud.</p>':''}${r.appointments?.length?`<p>Reserverte tidspunkter: ${r.appointments.map(a=>`${a.kind==='pickupTime'?'Uthenting':'Retur'} ${dateLabel(a.date)} kl. ${esc(a.time)}`).join(' · ')}</p>`:''}</details>
 ${r.hasProposalAttachment?`<p><a href="/api/admin/enquiries/${encodeURIComponent(r.id)}/attachment">Last ned vedlegg (JPG)</a> · Tilgjengelig i 30 dager fra innsending</p>`:''}
 ${selectedMarkup(r)}
 ${projectMarkup(r)}
 ${overviewBar(false)}
 ${deliveryBlock(`<div class="dates">${input('start','Leie fra','date')}${input('end','Leie til','date')}${input('deliveryDate','Levering / uthenting','date')}${input('pickupDate','Henting / retur','date')}</div><label>Leveringsmåte<select id="deliveryMode">${transportModes.map(([v,t])=>`<option value="${v}" ${v===(r.deliveryMode||'delivery')?'selected':''}>${t}</option>`).join('')}</select></label><div id="addressFields">${input('deliveryAddress','Leverings-/henteadresse')}${input('pickupAddress','Annen henteadresse ved leieslutt (valgfritt)')}</div><div id="pickupSchedule" class="dates"><label id="pickupTimeLabel">Uthenting på Strømmen<select id="pickupTime"><option value="">Kunden velger ved aksept / avklares</option>${r.pickupTime?`<option selected>${esc(r.pickupTime)}</option>`:''}</select></label><label id="returnTimeLabel">Retur på Strømmen<select id="returnTime"><option value="">Kunden velger ved aksept / avklares</option>${r.returnTime?`<option selected>${esc(r.returnTime)}</option>`:''}</select></label></div><p>Selvhenting og retur: Segelckes vei 15, 2010 Strømmen. Én kunde per tidspunkt, hverdager 08.00–15.45.</p><label>Prisgrunnlag<select id="scope"><option value="standard">Boligfoto og visning</option><option value="messe">Arrangementer og annen bruk</option></select></label><p>Pris beregnes når du velger produkt, antall og leieperiode. Lagre endringene for å bekrefte beregningen. Øvrige priser beholdes fra forespørselen. Beløpene i tilbudsfeltene nedenfor er ${offerPriceMode(r)==='excl'?'ekskl.':'inkl.'} mva.</p>`)}
 ${productHeader}
 <p id="linePricingHint" class="hint" hidden>Velg «Leie fra» og «Leie til» for å beregne automatisk leiepris.</p><div id="lines">${r.lines.map(l=>`<details class="enquiry-line case-line" data-original-id="${esc(l.originalId)}" data-original-name="${esc(l.originalName)}" data-key="${esc(l.key)}" data-original-missing="${l.originalMissing===true}">
 ${lineSummary(l.image?`<img src="${esc(l.image)}" alt="">`:'<img alt="" hidden>',`<strong class="product-name">${esc(l.name)}</strong><small class="availability"></small>`)}
 <div class="case-fields">
 <input class="product" type="hidden" value="${esc(l.id)}">
 <small>Opprinnelig: ${esc(l.originalName)}</small><small class="stock-info"></small>
 <div class="case-grid"><label class="quantity-field"><span class="line-label">Antall</span><input class="quantity" type="number" min="1" max="99" value="${l.quantity}"></label><label class="review-field"><span class="line-label">Kontroll</span><select class="review">${[['pending','Ikke kontrollert'],['ok','OK'],['missing','Mangler'],['alternative','Alternativ']].map(([v,t])=>`<option value="${v}" ${v===(l.choices?.length?'alternative':l.originalMissing&&l.id!==l.originalId?'missing':l.review)?'selected':''}>${t}</option>`).join('')}</select></label><label class="total-field"><span class="line-label">Linjesum</span><input class="total" type="number" ${priceAttributes(l.total)} data-edited="${l.priceEdited===true}"></label></div>
 ${choiceEditor(r,l,priceAttributes)}
 <div class="case-tools"><button type="button" class="replaceLine button button-outline">Bytt vare</button>
 <button type="button" class="removeLine text-button">Fjern vare</button>
 <button type="button" class="text-button" data-finish>Ferdig</button>
 <button type="button" class="button dark" data-approve hidden>Godkjenn varelinje</button></div>
 </div></details>`).join('')}</div>
 <button type="button" id="addLine" class="button button-outline">Legg til produkt</button>
 ${extraMarkup(r)}
 ${editBlock('Transport og rabatt',`<div class="dates">${input('transport','Transport tur/retur','number')}${input('discount','Rabatt','number')}</div>`,'costSummary')}
 ${calculationMarkup(r)}
 ${documentFields(r)}
 <label><input type="checkbox" id="reserve" ${r.stylingJobId?'checked disabled':''} ${(r.reserve??(r.status==='confirmed'?r.reserved:true))?'checked':''}> Reserver produktene og trekk antallet fra ledig beholdning mellom levering og retur ved ordrebekreftelse</label>${nextStepMarkup(r)}${activityMarkup(r,mail)}${r.offerAcceptance&&r.status!=='cancelled'?'<button type="button" id="renewReadLink">Lag ny leselenke</button><label hidden id="readLinkLabel">Personlig leselenke (gyldig i 14 dager)<input id="readLinkValue" readonly></label>':''}`;bindAdminDateFields($('editor'));if(r.project)bindProject(r,{openOffer,saveProject,api,reportError});$('scope').value=r.scope;transportPeriod={start:r.start,end:r.end};updateTransportFields();updateLinePrices(null,true);refreshCopy();void loadPickupSlots();void availability();if(['cancelled','completed'].includes(r.status)){
  for(const b of $('editor').querySelectorAll('input,select,textarea,[data-action],.replaceLine,.removeLine,#addLine,#resetOfferIntro'))b.disabled=true;
  $('editor').querySelectorAll('.case-action').forEach(action=>action.classList.add('read-only'));
  $('reviewNext').hidden=true;
 }
}
function payload(){if(record.kind==='purchase')return purchaseData();const data={revision:record.revision,lines:[...document.querySelectorAll('.enquiry-line')].map(el=>({key:el.dataset.key,originalMissing:el.dataset.originalMissing==='true',id:el.querySelector('.product').value,quantity:Number(el.querySelector('.quantity').value),review:effectiveReview(el.querySelector('.review').value,el.dataset.originalMissing==='true',el.querySelector('.product').value,el.dataset.originalId),total:grossInput(el.querySelector('.total')),priceEdited:el.querySelector('.total').dataset.edited==='true'})),reserve:$('reserve').checked};for(const k of adminDateKeys)data[k]=dateValue(k);for(const k of ['scope','deliveryMode','deliveryAddress','pickupAddress','pickupTime','returnTime','intro','confirmationIntro','logistics','payment','changeReason'])data[k]=$(k).dataset.generated===$(k).value?'':$(k).value;for(const k of ['transport','discount'])data[k]=grossInput($(k));if(record.project)data.project=readProject();
 for(const row of document.querySelectorAll('.enquiry-line'))readAlternatives(row,data,products,grossInput,record);
 return data;}
async function act(action){const sendThanks=action==='complete-thanks';if(sendThanks)action='complete';if(busy)return;busy=true;try{checkUploads();$('status').textContent='Arbeider …';if(action==='complete'){if(record.jobProgress?.out||record.jobProgress?.assigned)throw Error('Det står fortsatt møbler på oppdraget. Åpne oppdraget og behandle dem før du bekrefter retur.');if(!canConfirmReturn(record))throw Error('Retur kan ikke bekreftes før den bekreftede leieperioden har startet.');const data={revision:record.revision,sendThanks};if(data.sendThanks){const result=await api(`/api/admin/enquiries/${record.id}/preview`,{revision:record.revision,documentType:'return'});pending={id:record.id,action:'complete',data:{...data,previewDigest:result.previewDigest}};showEmail(result.html);$('previewWarning').textContent=result.warning;$('recipient').textContent='Til: '+record.email;$('send').textContent='Bekreft retur og send takke-e-post';$('send').hidden=false;$('send').disabled=false;$('preview').showModal();}else{if(!confirm('Bekrefter du at alle varene er returnert eller hentet? Reservasjonen frigis og leieforholdet avsluttes. Ingen e-post sendes.'))return;await saveAction('complete',data);$('status').textContent='Retur er bekreftet. Leieforholdet er avsluttet og reservasjonen frigitt.';}return;}if(record.kind!=='purchase'&&action!=='cancel')collectAdminDates($('editor'),['accepted','confirmed'].includes(record.status));let data=action==='accept'?{revision:record.revision}:payload();if(action==='accept'){const choices=record.kind==='purchase'?[]:manualSelections();if(!confirm('Bekrefter du at kunden har gitt skriftlig aksept på tilbudet, på e-post eller utenfor nettsiden?'))return;if(record.status!=='accepted'){await saveAction('save',payload());data={revision:record.revision,choices};}}if(['offer','confirmation'].includes(action)){if(record.kind!=='purchase'){const saved=await api(`/api/admin/enquiries/${record.id}/save`,data);record={submittedPrice:record.submittedPrice,...saved.record,reserve:data.reserve};records=records.map(r=>r.id===record.id?record:r);render();list();}const prepared=payload();const result=await api(`/api/admin/enquiries/${record.id}/preview`,{...prepared,documentType:action});pending={id:record.id,action,data:{...prepared,previewDigest:result.previewDigest}};showEmail(result.html);$('previewWarning').textContent=result.warning||'';$('recipient').textContent='Til: '+record.email+(result.rentalTerms?' · Vedlegg: '+(result.rentalTerms.purchase?'Kjøpsvilkår og angrerettskjema':'Leiebetingelser')+' (PDF), versjon '+result.rentalTerms.version:'');$('send').textContent=action==='offer'?(record.history.some(h=>h.type==='offer')?'Send oppdatert tilbud':'Send tilbud'):(record.history.some(h=>h.type==='confirmation')?'Send oppdatert ordrebekreftelse':'Send ordrebekreftelse');$('send').hidden=false;$('send').disabled=result.canSend===false;$('preview').showModal();}else{if(action==='cancel'&&!confirm(record.status==='confirmed'?'Avbestille leieforholdet og frigi reservasjonen? Bruk Bekreft retur dersom varene er returnert eller hentet.':['new','waiting'].includes(record.status)?'Avslå forespørselen uten bestilling? Den beholdes i historikken. Ingen e-post sendes.':'Avslutte henvendelsen uten bestilling? Den beholdes i historikken.'))return;await saveAction(action,data);} $('status').textContent=action==='accept'?'Skriftlig aksept er registrert. Stylingoppdraget er opprettet med en reservert plukkliste.':action==='save'?record.kind==='purchase'?'Kjøpsutkast lagret.':(record.start&&record.end?'Endringene er lagret. Leieperiode: '+dateLabel(record.start)+' – '+dateLabel(record.end)+'.':'Utkastet er lagret uten fullstendig leieperiode. Velg datoer for å beregne pris.'):'';if(action==='accept')$('status').scrollIntoView({block:'center'});}catch(e){reportError(e.message);}finally{busy=false;}}
async function saveAction(action,data,id=record.id){const result=await api(`/api/admin/enquiries/${id}/${action}`,data);if(action==='save'&&adminDateKeys.some(key=>data[key]&&data[key]!==result.record[key]))throw Error('Datoene i serversvaret stemmer ikke med datoene du lagret. Last inn henvendelsen på nytt.');record={submittedPrice:record.submittedPrice,...result.record,reserve:data.reserve};records=records.map(r=>r.id===record.id?record:r);activeTab=enquiryGroup(record);list();render();if(record.stylingJobId&&['accepted','confirmed'].includes(record.status))setTimeout(refreshActivity,0);}
$('enquiryTabs').onclick=async e=>{if(busy)return;const b=e.target.closest('[data-tab]');if(!b)return;activeTab=b.dataset.tab;$('editor').hidden=true;record=null;list();try{const result=await api('/api/admin/enquiries');records=result.records;mail=result.mail;manual=result.manual||[];list();}catch(error){reportError(error.message);}};
$('search').oninput=list;
$('editor').onclick=async e=>{if(busy)return;
 if(e.target.matches('.alt-add')){openPicker({alternative:e.target.closest('.enquiry-line')});return;}
 if(e.target.matches('.alt-remove')){
  const row=e.target.closest('.enquiry-line');
  e.target.closest('.alt-card').remove();
  if(!row.querySelector('.alt-card'))row.querySelector('.review').value='pending';
  refreshCopy();$('editor').querySelector('.case-dirty').hidden=false;return;}
 if(e.target.hasAttribute('data-approve')){
  const row=e.target.closest('.case-line');
  const review=row.querySelector('.review');
  if(review.value!=='pending'||row.classList.contains('case-shortage'))return;
  review.value='ok';
  refreshCopy();
  row.open=false;
  row.querySelector('summary').focus();
  return;
 }
 if(e.target.id==='finishPurchase'){
  if(!confirm('Er kjøpet levert og nødvendig dokumentasjon arkivert? Saken slettes etter 30 dager.'))return;
  busy=true;try{await saveAction('complete',{revision:record.revision});$('status').textContent='Kjøpet er fullført.';}catch(error){reportError(error.message);}finally{busy=false;}return;
 }
 if(e.target.id==='stopOfferFollowUp'){busy=true;try{await saveAction('stop-follow-up',{revision:record.revision});$('status').textContent='Automatisk tilbudsoppfølging stoppet.';}catch(error){reportError(error.message);}finally{busy=false;}return;}
 if(e.target.id==='renewReadLink'){
  const button=e.target,order=record;button.disabled=true;
  try{const result=await api('/api/admin/enquiries/'+order.id+'/read-link',{revision:order.revision});
   if(record===order){$('readLinkLabel').hidden=false;$('readLinkValue').value=result.url;$('readLinkValue').select();}
  }catch(error){$('status').textContent=error.message;}finally{button.disabled=false;}return;
 }
 if(e.target.id==='resetOfferIntro'){$('intro').value='';delete $('intro').dataset.generated;refreshCopy();$('status').textContent='Standardinnledningen er oppdatert. Lagre endringene eller åpne forhåndsvisningen.';return;}if(e.target.closest('.removeLine')){e.target.closest('.enquiry-line').remove();refreshCopy();return;}if(e.target.id==='addLine'){try{checkUploads();}catch(error){return reportError(error.message);}openPicker(null);return;}if(e.target.closest('.replaceLine')){openPicker(e.target.closest('.enquiry-line').dataset.key);return;}const b=e.target.closest('[data-action]');if(b)return act(b.dataset.action);const h=e.target.closest('[data-history]');if(h){const doc=record.history[Number(h.dataset.history)];try{const v=await api(`/api/admin/enquiries/${record.id}/document`,{historyId:doc.id});showEmail(v.html);$('previewWarning').textContent='';$('recipient').textContent='Sendt dokument · '+record.email;$('send').hidden=true;$('preview').showModal();}catch(err){reportError(err.message);}}};
$('close').onclick=()=>$('preview').close();$('send').onclick=async()=>{if(busy||!pending)return;busy=true;$('send').disabled=true;try{await saveAction(pending.action,pending.data,pending.id);$('preview').close();$('status').textContent=pending.action==='complete'?'Retur er bekreftet. Reservasjonen er frigitt og takke-e-posten er lagt i sendekø.':record.kind==='purchase'?'Kjøpsdokumentet er lagt i e-postkø.':'Dokumentet er lagt i e-postkø. Reservasjonsstatus er lagret. Se e-poststatus for levering.';pending=null;}catch(e){$('preview').close();reportError(e.message);}finally{busy=false;$('send').disabled=false;}};
try{const [a,b]=await Promise.all([api('/api/admin/enquiries'),api('/api/admin/catalog')]);records=a.records;mail=a.mail;manual=a.manual||[];products=b.products;configureSiteSettings(b.settings);confirmationLeadDays=b.settings?.confirmationLeadDays;list();const id=new URLSearchParams(location.search).get('id');if(id){record=records.find(r=>r.id===id);if(record){activeTab=enquiryGroup(record);render();}else reportError('Henvendelsen finnes ikke.');}}catch(e){reportError(e.message);}

async function availability(){const id=record.id,start=dateValue('deliveryDate'),end=dateValue('pickupDate');
 if(!start||!end||end<start){for(const row of document.querySelectorAll('.enquiry-line')){row.classList.remove('case-shortage');for(const card of row.querySelectorAll('.alt-stock'))card.textContent='Velg datoer for å sjekke lager';row.querySelector('.availability').textContent='Velg datoer for å sjekke lager';row.querySelector('.availability').dataset.available='';row.querySelector('.stock-info').textContent='';}return;}
 try{const v=await api('/api/admin/availability',{start,end,exclude:id});
 if(record?.id!==id||completedRental(record)||dateValue('deliveryDate')!==start||dateValue('pickupDate')!==end)return;for(const row of document.querySelectorAll('.enquiry-line')){for(const card of row.querySelectorAll('.alt-card')){
  const free=v.products.find(p=>p.id===card.dataset.id)?.available;
  card.querySelector('.alt-stock').textContent=free==null?'Antall avklares':free+' ledige i transportperioden';
 }
 const p=v.products.find(p=>p.id===row.querySelector('.product').value);row.classList.toggle('case-shortage',p?.available!=null&&p.available<Number(row.querySelector('.quantity').value));
 row.querySelector('.availability').dataset.available=p?.available??'';
 row.querySelector('.availability').textContent=p?.available==null?'Antall avklares':p.available+' ledige i transportperioden';
 row.querySelector('.stock-info').textContent=p?.available==null?'':'Ledig antall er beregnet uten denne reservasjonen.';}}catch{/* Invalid dates are explained when saved. */}}
$('editor').addEventListener('input',event=>{if(record.kind==='purchase'){
  if(/^qty[0-9]+$/.test(event.target.id)){
   const i=event.target.id.slice(3),l=record.lines[i];
   $('sum'+i).value=l.total==null?'':Math.round(l.total*Number(event.target.value)/l.quantity*100)/100;
  }
  return updatePurchase();
 }if(event.target.matches('.quantity'))updateLinePrices(event.target.closest('.enquiry-line'));
 if(event.target.matches('.total'))event.target.dataset.edited='true';try{const draft=payload();updateOfferTotal(draft);updateNextStep(draft);}catch{}});
$('editor').addEventListener('change',e=>{if(record.kind==='purchase')return;
 if(e.target.matches('.alt-rec')&&e.target.checked)for(const other of e.target.closest('.alt-list').querySelectorAll('.alt-rec'))other.checked=other===e.target;
 if(e.target.matches('#start,#end,#scope,#deliveryDate,#pickupDate,#deliveryMode'))updateLinePrices();if(e.target.matches('.review')){const row=e.target.closest('.enquiry-line'),original=record.lines.find(l=>l.key===row.dataset.key);row.dataset.originalMissing=String(e.target.value==='missing'&&row.querySelector('.product').value!==original.originalId);updateLinePrices(row);}if(e.target.matches('#start,#end')){const next={start:dateValue('start'),end:dateValue('end'),deliveryDate:dateValue('deliveryDate'),pickupDate:dateValue('pickupDate')},defaults=transportDatesAfterPeriodChange(transportPeriod||next,next);setDate('deliveryDate',defaults.deliveryDate);setDate('pickupDate',defaults.pickupDate);transportPeriod={start:next.start,end:next.end};$('pickupTime').value='';$('returnTime').value='';void availability();void loadPickupSlots();}else if(e.target.matches('.product,#deliveryDate,#pickupDate')){void availability();if(e.target.matches('#deliveryDate,#pickupDate'))void loadPickupSlots();}if(e.target.id==='deliveryMode'){updateTransportFields();if(e.target.value==='pickup')$('transport').value=0;void loadPickupSlots();}refreshCopy();});

function openPicker(key){pickerKey=key;$('productSearch').value='';pickerResults();$('productPicker').showModal();$('productSearch').focus();}
function pickerResults(){const q=$('productSearch').value.trim().toLocaleLowerCase('nb-NO');const matches=products.filter(p=>p.active&&!p.deletedAt&&p.rentalEnabled!==false&&(!pickerKey?.alternative||!p.addonOnly)&&(!q||[p.name,p.category].join(' ').toLocaleLowerCase('nb-NO').includes(q)));$('productResults').innerHTML=matches.map(p=>`<button type="button" data-product="${esc(p.id)}"><img src="${esc(p.image||'')}" alt=""><span>${esc(p.name)}<small>${esc(p.category||'')}</small></span></button>`).join('')||'<p>Ingen produkter funnet.</p>';}
$('productSearch').oninput=pickerResults;$('closePicker').onclick=()=>$('productPicker').close();
$('productResults').onclick=e=>{const button=e.target.closest('[data-product]');if(!button||busy)return;const p=products.find(p=>p.id===button.dataset.product);if(!p)return;
 if(pickerKey?.alternative){
  const row=pickerKey.alternative;
  if(p.addonOnly||row.querySelector('.product').value===p.id||[...row.querySelectorAll('.alt-card')].some(el=>el.dataset.id===p.id)){alert('Velg et annet leieprodukt.');return;}
  row.querySelector('.alt-list').insertAdjacentHTML('beforeend',choiceCard({id:p.id,name:p.name,image:p.image,pricing:'same'},priceAttributes));
  row.querySelector('.review').value='alternative';
  refreshCopy();void availability();
 }
 else if(pickerKey!==null){const row=[...document.querySelectorAll('.enquiry-line')].find(el=>el.dataset.key===pickerKey);if(!row)return;const old=record.lines.find(l=>l.key===pickerKey);if(row.querySelector('.review').value==='missing')row.dataset.originalMissing='true';row.querySelector('.product').value=p.id;row.querySelector('.product-name').textContent=p.name;row.querySelector('img').hidden=!p.image;row.querySelector('img').src=p.image||'';row.querySelector('.review').value=p.id!==old.originalId?(row.dataset.originalMissing==='true'?'missing':'alternative'):'pending';row.querySelector('.total').value='';updateLinePrices(row);if(p.id===old.originalId)row.dataset.originalMissing='false';refreshCopy();void availability();}
 else{const data=payload();record={...record,...data,lines:[...data.lines.map(l=>({...record.lines.find(x=>x.key===l.key),...l,name:products.find(p=>p.id===l.id)?.name??record.lines.find(x=>x.key===l.key)?.name,image:products.find(p=>p.id===l.id)?.image??record.lines.find(x=>x.key===l.key)?.image})),{key:'new-'+crypto.randomUUID(),id:p.id,name:p.name,image:p.image,quantity:1,originalId:p.id,originalName:p.name,review:'pending',total:enquiryLineTotal(p,{...data,quantity:1},products)}]};render();const added=$('lines').lastElementChild;added.open=true;added.scrollIntoView({block:'center'});}
 $('editor').querySelector('.case-dirty').hidden=false;
 $('productPicker').close();$('status').textContent='Produktvalget er endret. Kontroller prisene og lagre endringene.';
};

function updateLinePrices(target=null,onlyMissing=false){
 const period={start:dateValue('start'),end:dateValue('end'),scope:$('scope').value,deliveryDate:dateValue('deliveryDate'),pickupDate:dateValue('pickupDate'),deliveryMode:$('deliveryMode').value};
 for(const row of target?[target]:document.querySelectorAll('.enquiry-line')){const field=row.querySelector('.total');if(onlyMissing&&field.value!=='')continue;const product=products.find(p=>p.id===row.querySelector('.product').value),raw=enquiryLineTotal(product,{...period,quantity:Number(row.querySelector('.quantity').value)},products),total=shortageReplacementPrice({...record,...period},{key:row.dataset.key,id:product?.id,quantity:Number(row.querySelector('.quantity').value),originalMissing:row.dataset.originalMissing==='true'},raw);field.dataset.gross=total??'';field.dataset.edited='false';field.value=offerAmount(total,offerPriceMode(record))??'';}
 const hint=$('linePricingHint');if(hint)hint.hidden=!document.querySelector('.enquiry-line')||!!(period.start&&period.end&&period.end>=period.start);
}
function refreshCopy(){
 for(const row of document.querySelectorAll('.enquiry-line')){const original=record.lines.find(l=>l.key===row.dataset.key),replaced=row.querySelector('.product').value!==original?.originalId;row.querySelector('.review option[value="missing"]').textContent=replaced?'Erstatning – opprinnelig vare mangler':'Mangler';}
 const draft=payload();draft.lines=draft.lines.map(l=>({...record.lines.find(x=>x.key===l.key),...l,name:products.find(p=>p.id===l.id)?.name||'',originalId:record.lines.find(x=>x.key===l.key)?.originalId}));
 for(const key of ['intro','confirmationIntro','logistics','payment']){const field=$(key);if(field.dataset.generated===field.value||!field.value||(key==='intro'&&(isLegacyGeneratedOfferIntro(record,field.value)||isLegacyGeneratedOfferIntro({...record,...draft},field.value)))||field.value==='Takk for forespørselen. Her er vårt tilbud.'||field.value==='Faktura sendes på e-post med 7 dagers betalingsfrist.'||field.value==='Faktura sendes på e-post i forbindelse med levering, med 7 dagers betalingsfrist.')draft[key]='';}
 updateOfferTotal(draft);
 updateNextStep(draft);
 const introField=$('intro');
 if(introField.dataset.adjusted!==introField.value){
  delete introField.dataset.previousIntro;
  delete introField.dataset.adjusted;
 }else if(introField.dataset.previousIntro){
  draft.intro=introField.dataset.previousIntro;
 }
 const copy=workflowCopy({...record,...draft},offerPriceMode(record));
 if(draft.intro&&copy.intro!==introField.value){
  introField.dataset.previousIntro=draft.intro;
  introField.dataset.adjusted=copy.intro;
  introField.value=copy.intro;
 }
 for(const key of ['intro','confirmationIntro','logistics','payment']){const field=$(key);if(draft[key]===''){field.value=copy[key];field.dataset.generated=copy[key];}field.style.height='auto';field.style.height=Math.max(96,field.scrollHeight+2)+'px';}
}

function updateTransportFields(){const defaults=defaultTransportDates(dateValue('start'),dateValue('end'));for(const key of ['deliveryDate','pickupDate'])if(!$(key).value.trim())setDate(key,defaults[key]);const mode=$('deliveryMode').value;$('addressFields').hidden=mode==='pickup';$('pickupAddress').closest('label').hidden=mode!=='delivery';const visits=customerVisits({deliveryMode:mode});$('pickupSchedule').hidden=!visits.length;for(const key of ['pickupTime','returnTime']){$(key+'Label').hidden=!visits.some(v=>v.field===key);if($(key+'Label').hidden)$(key).value='';}}
async function loadPickupSlots(){const id=record?.id,dates=[dateValue('deliveryDate'),dateValue('pickupDate')];if(!id||!customerVisits({deliveryMode:$('deliveryMode').value}).length)return;try{const value=await api('/api/admin/pickup-slots',{dates,exclude:id});if(record?.id!==id||completedRental(record)||dates[0]!==dateValue('deliveryDate')||dates[1]!==dateValue('pickupDate'))return;for(const [i,key]of ['pickupTime','returnTime'].entries()){const field=$(key),selected=field.value,times=value.slots[dates[i]]||[];field.innerHTML='<option value="">Kunden velger ved aksept / avklares</option>'+[...new Set([...times,...(selected?[selected]:[])])].sort().map(t=>`<option value="${esc(t)}" ${t===selected?'selected':''}>${esc(t)}${!times.includes(t)?' (må kontrolleres)':''}</option>`).join('');}}catch(error){$('status').textContent=error.message;}}



$('editor').addEventListener('input',event=>{if(event.target.matches('.admin-date-value')){updateLinePrices();updateOfferTotal(payload());}});

async function refreshActivity(){
 if(busy||document.hidden)return;
 const id=record?.id;
 try{
  const result=await api('/api/admin/enquiries');
  if(!id){if(!record&&!busy){records=result.records;mail=result.mail;manual=result.manual||[];list();}return;}
  if(record?.id!==id||busy)return;
  const latest=result.records.find(r=>r.id===id);
  if(!latest)return;
  mail=result.mail;
  if(latest.kind==='purchase'){
   if(latest.status!==record.status){
    if($('editor').querySelector('.case-dirty:not([hidden])')){
     $('status').textContent='Kjøpssaken har fått ny status. Ta vare på endringene og last siden på nytt.';
     return;
    }
    record=latest;activeTab=enquiryGroup(record);render();return;
   }
   if($('purchaseStatus'))$('purchaseStatus').textContent=enquiryListStatus(latest,mail);
   if($('purchaseHelp'))$('purchaseHelp').textContent=purchaseHelp(latest,mail);
  }else if(completedRental(latest)&&!completedRental(record)){record=latest;render();return;}
  record.history=latest.history;
  record.jobProgress=latest.jobProgress;
  const panel=$('editor').querySelector('.rental-job-panel');
  if(panel)panel.outerHTML=progressPanel(latest);
  if($('offerTotal')&&latest.revision===record.revision)updateOverview($('editor'),record,payload(),mail);
  if($('thanksStatus'))$('thanksStatus').textContent=thanksStatus(latest,mail);
  const progress=$('editor').querySelector('.enquiry-progress');
  const activity=$('editor').querySelector('.activity-history');
  if(progress)progress.outerHTML=progressMarkup(latest,mail);
  if(activity){
   const open=activity.open;
   activity.outerHTML=activityMarkup(latest,mail);
   $('editor').querySelector('.activity-history').open=open;
  }
 }catch{/* Keep the current history visible while offline. */}
}
setInterval(refreshActivity,30000);
document.addEventListener('visibilitychange',refreshActivity);

function updateNextStep(draft){
 for(const control of $('editor').querySelectorAll('[data-action="complete"],[data-action="complete-thanks"]')){control.disabled=!canConfirmReturn(record);control.title=control.disabled?'Retur kan bekreftes fra leieperiodens start.':'';}
 const hint=$('nextStepRequirements');if(!hint)return;const changed=record.status==='confirmed'&&hasConfirmationChanges(record,draft);
 for(const button of $('editor').querySelectorAll('[data-action="confirmation"]'))button.disabled=record.status==='confirmed'&&!changed;
 const reason=$('changeReason')?.closest('label');if(reason&&record.status==='confirmed')reason.hidden=!changed;
 if(nextStep(record).action==='complete'){hint.textContent='Bekreft bare faktisk retur – ikke kun at leieperioden er utløpt.';return;}
 if(record.status==='confirmed'&&!changed){$('nextStepHelp').textContent='Ordren er bekreftet. Ingen nye endringer.';hint.textContent='Endre bestillingen ovenfor dersom du trenger å sende en oppdatert ordrebekreftelse.';}
 else{$('nextStepHelp').textContent=nextStep(record).help;hint.textContent=nextStepRequirements({...record,...draft});}
}
