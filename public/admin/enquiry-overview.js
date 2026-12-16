import {lineTime,planLabel} from './purchase-delivery.js';
import {offerPriceMode,offerAmount,offerTotals} from './offer-prices.js?v=extras2';
import {warehouseAddress,customerVisits} from './transport-model.js';
import {parseDateOnly,rentalDayCount} from '../rental-dates.js?v=launch20261024';

const money=n=>Number.isFinite(n)?n.toLocaleString('nb-NO',{maximumFractionDigits:2})+' kr':'Avklares';
const date=s=>s?s.split('-').reverse().join('.'):'Ikke valgt';
const text=(el,s)=>{if(el.textContent!==s)el.textContent=s;};
const fieldNames={confirmationIntro:'Innledning i ordrebekreftelse',start:'Leie fra',end:'Leie til',deliveryDate:'Levering / uthenting',pickupDate:'Henting / retur',deliveryMode:'Leveringsmåte',deliveryAddress:'Leveringsadresse',pickupAddress:'Henteadresse',pickupTime:'Uthenting',returnTime:'Returtid',scope:'Prisgrunnlag',transport:'Transport',discount:'Rabatt',payment:'Betalingsvilkår',logistics:'Praktiske avtaler'};
// Match the saved workflow. A missing original and a selected replacement
// are distinct facts. Keep the reason for the price cap and customer copy.
export function effectiveReview(review,originalMissing,id,originalId){
 return review==='missing'&&originalMissing&&originalId&&id!==originalId?'alternative':review;
}

export function agreementBaseline(r,mail){
 if(!['accepted','confirmed'].includes(r.status)||r.kind==='purchase')return null;
 const sent=r.history.findLast(h=>h.type==='confirmation'&&h.document?.workflow&&(h.sentAt||mail.some(m=>m.reference===h.id&&m.channel==='customer'&&m.status==='sent')));
 const offer=r.history.find(h=>h.type==='offer'&&h.id===r.acceptedOfferId);
 const source=sent||offer;
 return source?.document?.workflow?{title:sent?'siste sendte ordrebekreftelse':'akseptert tilbud',data:source.document.workflow}:null;
}

export function agreementChanges(before,draft,mode){
 const changes=[],remaining=new Set(before.lines);
 if(JSON.stringify(before.project?.extraLines||[])!==JSON.stringify(draft.project?.extraLines||[]))changes.push('Varer uten lager er endret');
 const amount=v=>money(offerAmount(v,mode));
 for(const line of draft.lines){
  const old=[...remaining].find(x=>x.key!=null&&x.key===line.key)||[...remaining].find(x=>x.id===line.id&&x.key==null);
  if(!old){changes.push('Lagt til '+line.quantity+' × '+line.name);continue;}
  remaining.delete(old);
  if(old.id!==line.id)changes.push(old.name+' → '+line.name);
  if(old.quantity!==line.quantity)changes.push(line.name+' · '+old.quantity+' → '+line.quantity+' stk.');
  if(old.total!==line.total)changes.push(line.name+' · '+amount(old.total)+' → '+amount(line.total));
 }
 for(const old of remaining)changes.push('Fjernet '+old.quantity+' × '+old.name);
 for(const [key,label] of Object.entries(fieldNames)){
  const a=before[key]??(key==='discount'?0:''),b=draft[key]??(key==='discount'?0:'');
  if(a===b)continue;
  const fmt=['transport','discount'].includes(key)?amount:['start','end','deliveryDate','pickupDate'].includes(key)?date:null;
  changes.push(fmt?label+' · '+fmt(a)+' → '+fmt(b):label+' endret');
 }
 return changes;
}

export const overviewBar=buy=>`<div class="case-bar">
 <span id="lineCount"></span><span class="case-dirty" hidden>Ikke lagret</span><strong id="${buy?'buyTotal':'offerTotal'}" aria-live="polite"></strong>
 </div><details id="caseChanges" class="case-changes" hidden><summary></summary><ul></ul></details>`;

const icon=path=>`<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;

const caseAction=`<span class="case-action">
 <span class="action-change">${icon('M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4M4 16l4 4')}<span class="case-edit">Endre</span></span>
 <span class="action-view">${icon('M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0')}Vis</span>
 <span class="action-close">${icon('M6 6l12 12M18 6 6 18')}Lukk</span>
</span>`;

export const editBlock=(title,content,id='')=>`<details class="case-block">
 <summary><span><strong>${title}</strong>${id?'<small id="'+id+'"></small>':''}</span>${caseAction}</summary>
 <div class="case-fields">${content}<button type="button" class="text-button" data-finish>Ferdig</button></div></details>`;

export const productHeader=`<div class="case-heading"><h3>Produkter</h3><button type="button" class="text-button" id="reviewNext" hidden></button></div>`;
export function lineSummary(image,name){
 return `<summary>${image}<span class="case-product">${name}<small class="case-state"></small></span>
 <span class="case-quantity"></span><strong class="case-price"></strong>${caseAction}</summary>`;
}

export function updateOverview(editor,r,d,mail){
 const buy=r.kind==='purchase',mode=buy?'incl':offerPriceMode(r);
 const value=id=>editor.querySelector('#'+id);
 const totals=offerTotals(d,mode);
 text(value('costSummary'),(buy?'Frakt ':'Transport ')+money(totals.transport)+' · Rabatt '+money(totals.discount));
 const facts=buy?purchaseDeliveryFacts(d):rentalDeliveryFacts(d);
 value('deliverySummary').querySelectorAll('.delivery-fact').forEach((el,i)=>{
  const [label,main,note]=facts[i];
  text(el.querySelector('.fact-label'),label);
  text(el.querySelector('strong'),main);
  text(el.querySelector('small'),note);
 });
 const rows=editor.querySelectorAll('.case-line');
 let count=0;
 rows.forEach((row,i)=>{
  const line=d.lines[i],get=sel=>row.querySelector(sel);
  if(!buy){
   const available=get('.availability').dataset.available;
   get('[data-approve]').hidden=line.review!=='pending'||!line.quantity||line.total==null||r.status==='cancelled'||!get('.quantity').validity.valid||!get('.total').validity.valid;
   row.classList.toggle('case-shortage',!!available&&Number(available)<line.quantity);
  }
  const check=line.choices?.length?line.choices.some(c=>c.total==null):buy?(!line.name.trim()||!line.quantity||line.total==null):(!['ok','alternative'].includes(line.review)||line.total==null||!line.quantity);
  if(buy)text(get('.product-name'),line.name||'Produktnavn mangler');
  text(get('.case-quantity'),line.quantity?line.quantity+' stk.':'Antall mangler');
  text(get('.case-price'),money(offerAmount(line.total,mode)));
  const replacement=line.originalMissing&&line.review==='alternative';
  text(get('.case-state'),buy?(check?'Mangler opplysninger':lineTime(d,line)):replacement?
   'Erstatter '+(row.dataset.originalName||'opprinnelig vare'):get('.review').selectedOptions[0].textContent);
  if(line.choices?.length){
   text(get('.case-state'),line.choices.length+' alternativer · kunden velger');
   text(get('.case-price'),'Etter valg');
  }
  text(get('.case-edit'),check?'Kontroller':'Endre');
  row.classList.toggle('needs-review',check);
  if(check)count++;
 });
 const qty=rows.length+(d.project?.extraLines?.length||0);
 text(value('lineCount'),qty+' varelinje'+(qty===1?'':'r'));
 const next=value('reviewNext');
 next.hidden=!count;
 text(next,'Kontroller '+count+' varelinje'+(count===1?'':'r')+' →');
 const baseline=agreementBaseline(r,mail),box=value('caseChanges');
 if(baseline){
  const changes=agreementChanges(baseline.data,{...d,lines:d.lines.map((l,i)=>({...l,name:rows[i].querySelector('.product-name').textContent}))},mode);
  box.hidden=!changes.length;
  text(box.querySelector('summary'),'Endringer fra '+baseline.title+' ('+changes.length+')');
  box.querySelector('ul').replaceChildren(...changes.map(s=>{const li=document.createElement('li');li.textContent=s;return li;}));
 }else box.hidden=true;
}

export function bindOverview(editor){
 const dirty=()=>{
  const flag=editor.querySelector('.case-dirty');
  if(flag)flag.hidden=false;
 };
 editor.addEventListener('input',dirty);
 editor.addEventListener('change',dirty);
 editor.addEventListener('click',event=>{
  if(event.target.closest('[data-approve],.removeLine,#resetOfferIntro'))dirty();
  if(event.target.closest('[data-finish]')){
   const section=event.target.closest('details');
   section.open=false;
   section.querySelector('summary').focus();
  }
  if(event.target.id==='reviewNext'){
   const row=editor.querySelector('.needs-review');
   if(row){row.open=true;row.querySelector('summary').focus();row.scrollIntoView({block:'center'});}
  }
 });
 editor.addEventListener('toggle',event=>{
  if(event.target.open&&event.target.closest('.case-block')){
   for(const area of event.target.querySelectorAll('textarea')){
    area.style.height='auto';area.style.height=Math.max(96,area.scrollHeight+2)+'px';
   }
  }
 },true);
 editor.addEventListener('invalid',event=>{
  const section=event.target.closest('details');
  if(section)section.open=true;
 },true);
}

const dayFormat=new Intl.DateTimeFormat('nb-NO',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long'});
const monthFormat=new Intl.DateTimeFormat('nb-NO',{timeZone:'UTC',day:'numeric',month:'long'});
function weekday(value){
 const time=parseDateOnly(value);
 if(time===null)return 'Dato ikke avtalt';
 const day=dayFormat.format(time);
 return day[0].toUpperCase()+day.slice(1);
}
function periodFact(start,end){
 const days=rentalDayCount(start,end);
 if(!days)return ['Leieperiode',start||end?date(start)+' – '+date(end):'Ikke valgt',''];
 const last=monthFormat.format(parseDateOnly(end))+' '+end.slice(0,4);
 const first=start.slice(0,7)===end.slice(0,7)?Number(start.slice(8))+'.':
  monthFormat.format(parseDateOnly(start))+(start.slice(0,4)===end.slice(0,4)?'':' '+start.slice(0,4));
 return ['Leieperiode',days===1?last:first+'–'+last,days===1?'1 kalenderdag':days+' kalenderdager'];
}
function addressFact(label,address){
 const parts=address.match(/^(.+?)[,\s]+(\d{4}\s+.+)$/);
 return [label,parts?.[1]||address||'Må avtales',parts?.[2]||''];
}
export function purchaseDeliveryFacts(d){
 return [
  ['Leveringsmåte',d.logistics?.trim()||'Må avklares',''],
  ['Avtalt leveringstid',d.deliveryTime?.trim()||'Tid ikke avtalt',planLabel(d)],
  addressFact('Leveringsadresse eller hentested',d.deliveryAddress?.trim()||'')
 ];
}
export function rentalDeliveryFacts(d){
 const mode=d.deliveryMode||'delivery',visits=customerVisits(d);
 const selfPickup=visits.some(v=>v.field==='pickupTime'),selfReturn=visits.some(v=>v.field==='returnTime');
 const timing=(self,time)=>mode==='undecided'?'Transport avklares':(self&&time?'Kl. '+time:'Tid ikke avtalt')+(self&&mode!=='pickup'?' · '+warehouseAddress:'');
 const address=(mode==='pickup'?warehouseAddress:d.deliveryAddress||'').trim();
 const other=mode==='delivery'&&d.pickupAddress?.trim()!==address&&d.pickupAddress?.trim();
 const label={pickup:'Hente- og returadresse',deliveryOnly:'Leveringsadresse',collectionOnly:'Henteadresse',undecided:'Adresse'}[mode]||'Leverings- og henteadresse';
 return [
  periodFact(d.start,d.end),
  [selfPickup?'Uthenting':mode==='undecided'?'Levering / uthenting':'Levering',weekday(d.deliveryDate),timing(selfPickup,d.pickupTime)],
  [selfReturn?'Retur':mode==='undecided'?'Henting / retur':'Henting',weekday(d.pickupDate),timing(selfReturn,d.returnTime)],
  other?['Leveringsadresse',address||'Må avtales','Henteadresse: '+other]:addressFact(label,address)
 ];
}

const [calendar,truck,returnArrow,pin]=[
 'M3 5h18v16H3z M7 3v4m10-4v4M3 10h18',
 'M3 17H1V4h14v13H8m7-10h5l3 5v5h-2m-4 0h-2m4-10v5h4M8 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0m13 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 'M8 3 3 8l5 5M3 8h12a6 6 0 0 1 0 12H5',
 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
];
export const deliveryBlock=(content,buy=false)=>`<details class="case-block case-delivery ${buy?'purchase-delivery':'rental-delivery'}">
 <summary><span id="deliverySummary">${(buy?[truck,calendar,pin]:[calendar,truck,returnArrow,pin]).map(path=>`<span class="delivery-fact">${icon(path)}<span><span class="fact-label"></span><strong></strong><small></small></span></span>`).join('')}</span>
 ${caseAction}</summary>
 <div class="case-fields">${content}<button type="button" class="text-button" data-finish>Ferdig</button></div></details>`;
