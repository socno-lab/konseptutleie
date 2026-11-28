import {productPeriodMarkup} from './product-period-markup.js?v=sitefirst20261106';
import {validateRentalPeriod} from './rental-dates.js?v=launch20261024';

import {getSiteSettings} from './site-settings.js?v=produktvalg2';
import {purposeForOccasion} from './rental-scope-markup.js?v=purposemodal20261122';
import {advanceNotice} from './rental-follow-up.js';

export function productPeriodState(start,end,options={}) {
 if(!start&&!end)return {days:null,message:'Velg leieperiode for å se beregnet leiesum.'};
 try{return {...validateRentalPeriod(start,end,options),message:''};}
 catch(error){return {days:null,message:error.message};}
}
export function periodChangeNotice(start,end,previousStart,previousEnd,hasRentalItems) {
 return hasRentalItems&&(start!==previousStart||end!==previousEnd)?'Felles leieperiode: Endringen gjelder alle leievarer i forespørselen. Beregnede leiesummer oppdateres for alle varene.':'';
}
const linkedPeriods=new WeakSet();
// Reuse the request form's existing authoritative fields and range picker.
// No second date state, pricing engine, or product-specific period is introduced.
export function mountProductRentalPeriod(host,{before=null,isPurchase=()=>false}={}) {
 if(!host)return;
 let section=host.querySelector('[data-product-rental-period]');
 if(!section){
  section=document.querySelector('#initialProductOverview [data-product-rental-period]')||document.createElement('section');section.dataset.productRentalPeriod='';section.className='rental-options';section.setAttribute('aria-label','Leieperiode for produktet');
  if(!section.childNodes.length)section.innerHTML=productPeriodMarkup();
  if(before)before.before(section);else host.append(section);
 }
 if(!linkedPeriods.has(section)){linkedPeriods.add(section);
  section.addEventListener('click',event=>{const button=event.target.closest('[data-period-field]');if(!button)return;const field=document.getElementById(button.dataset.periodField);if(field){field.disabled=false;field.click();}});
 }
 section.hidden=isPurchase();
 const start=document.getElementById('start')?.value||'',end=document.getElementById('end')?.value||'',state=productPeriodState(start,end);
 for(const name of ['start','end']){const value=name==='start'?start:end;const button=section.querySelector('[data-period-field="'+name+'"]');button.textContent=value?value.split('-').reverse().join('.'):'Velg dato';button.dataset.selected=String(!!value);button.setAttribute('aria-label',(name==='start'?'Fra dato: ':'Til dato: ')+button.textContent);}
 section.querySelector('[data-period-message]').textContent=state.message;
 const message=advanceNotice(start,getSiteSettings().confirmationLeadDays,purposeForOccasion(document.getElementById('occasion')?.value));
 let info=section.querySelector('[data-advance-notice]');
 if(message&&!info){
  info=document.createElement('p');info.className='hint';info.dataset.advanceNotice='';
  const heading=document.createElement('strong');heading.textContent='Planlegger du frem i tid?';
  info.append(heading,document.createElement('br'),document.createElement('span'));section.append(info);
 }
 if(info){info.hidden=!message;info.querySelector('span').textContent=message;}
 return section;
}
