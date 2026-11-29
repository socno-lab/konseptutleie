import {stableFormUpdate} from './stable-form-update.js?v=focusstable20261122';
import {osloToday,parseDateOnly,addDateDays,validateRentalPeriod,MAX_RENTAL_DAYS} from './rental-dates.js?v=launch20261024';
import {getSiteSettings} from './site-settings.js?v=produktvalg2';
import {purposeForOccasion} from './rental-scope-markup.js?v=purposemodal20261122';
import {advanceNotice} from './rental-follow-up.js';
let periodImpact=()=>'';
export function setRentalPeriodImpact(callback){periodImpact=callback;}
// One shared range picker avoids competing native/custom calendars on iPhone.
export function rentalPickerPeriod(start,end,{today=osloToday()}={}){try{return {valid:true,...validateRentalPeriod(start,end,{today}),message:''};}catch(error){return {valid:false,days:null,message:error.message};}}
export function mountMobileRentalDates(form){
 const start=form.querySelector('#start'),end=form.querySelector('#end');if(!start||!end||form.dataset.rentalDatesMounted)return;form.dataset.rentalDatesMounted='yes';
 const iso=date=>date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
 const parse=value=>new Date(value+'T12:00:00');
 const format=value=>value?parse(value).toLocaleDateString('nb-NO',{day:'numeric',month:'short',year:'numeric'}):'Velg dato';
 const calendar=document.createElement('dialog');calendar.className='rental-date-picker';calendar.setAttribute('aria-labelledby','rentalDateHeading');
 calendar.innerHTML='<div class="date-picker-body"><header><h2 id="rentalDateHeading">Velg leieperiode</h2><button type="button" data-date-close aria-label="Lukk datovelger">×</button></header><div class="date-range-summary"><button type="button" data-date-target="start"><span>Fra dato</span><strong></strong></button><button type="button" data-date-target="end"><span>Til dato</span><strong></strong></button></div><p class="date-instruction" role="status"></p><nav aria-label="Velg måned"><button type="button" data-date-month="-1" aria-label="Forrige måned">‹</button><strong id="rentalDateMonth" aria-live="polite"></strong><button type="button" data-date-month="1" aria-label="Neste måned">›</button></nav><div class="date-weekdays" aria-hidden="true"><span>Ma</span><span>Ti</span><span>On</span><span>To</span><span>Fr</span><span>Lø</span><span>Sø</span></div><div class="date-days"></div><p class="hint" data-advance-notice aria-live="polite" hidden><strong>Planlegger du frem i tid?</strong><br><span></span></p></div><div class="date-picker-actions"><div class="date-range-footer"><p class="date-duration" aria-live="polite"></p><button type="button" data-date-reset>Nullstill</button></div><p class="hint" data-date-impact role="status" hidden></p><button type="button" data-date-confirm>Bekreft leieperiode</button><p class="date-availability">Tilgjengelighet bekreftes i tilbudet.</p></div>';
 document.body.append(calendar);
 const style=document.createElement('style');style.textContent=`
 .rental-date-picker{box-sizing:border-box;width:440px;max-width:calc(100vw - 24px);max-height:calc(100dvh - 24px);overflow:auto;padding:24px;background:var(--paper);color:var(--ink);border:1px solid var(--line)}
 .rental-date-picker::backdrop{background:#2d332a88}.rental-date-picker header{position:static;height:auto;margin:0 0 20px;padding:0;display:flex;align-items:center;justify-content:space-between;border:0;gap:12px;background:transparent}
 .rental-date-picker h2{font-size:26px;letter-spacing:-.5px;margin:0}.rental-date-picker button,.rental-date-trigger{font:inherit;cursor:pointer;min-height:44px;border:1px solid var(--line);background:transparent;color:inherit}
 .rental-date-picker button:focus-visible,.rental-date-trigger:focus-visible{outline:2px solid var(--olive);outline-offset:2px}.rental-date-picker header button{width:40px;font-size:24px;flex-shrink:0}
 .rental-date-picker[data-pointer=true] button:focus{outline:none}.rental-date-trigger[data-pointer=true]:focus{outline:none}
 .date-range-summary{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.date-range-summary button{text-align:left;padding:10px;min-width:0}.date-range-summary span,.date-range-summary strong{display:block}.date-range-summary span{font-size:12px;margin-bottom:4px}.date-range-summary strong{font-size:15px}.date-range-summary button[aria-pressed=true]{background:#ecefe5;border-color:var(--olive)}
 .date-instruction{font-size:14px;margin:12px 0 20px;min-height:20px}.rental-date-picker nav{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;gap:8px}.rental-date-picker nav button{width:40px;font-size:24px}.rental-date-picker nav strong{font-size:16px;text-transform:capitalize}
 .date-weekdays,.date-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));text-align:center;row-gap:5px}.date-weekdays{font-size:12px;margin-bottom:6px;color:var(--muted)}
 .date-days button{padding:4px 0;min-width:0;min-height:40px;font-size:16px;border:0;border-radius:0}.date-days button.date-outside{color:var(--muted)}.date-days button:disabled{opacity:.3;cursor:default}.date-days button.date-in-range{background:#dfe5d5;color:var(--ink)}.date-days button.date-endpoint{background:var(--olive);color:white;border-radius:50%}.date-days button.date-start{border-radius:22px 0 0 22px}.date-days button.date-end{border-radius:0 22px 22px 0}.date-days button.date-single{border-radius:22px}
 .rental-date-picker [data-advance-notice]{margin-top:12px}
 .date-range-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:16px 0}.date-duration{font-size:14px;margin:0}.rental-date-picker [data-date-reset]{border:0;text-decoration:underline;font-size:13px}.rental-date-picker [data-date-confirm]{width:100%;background:var(--olive);color:white;border-color:var(--olive);font-weight:600}.rental-date-picker [data-date-confirm]:disabled{opacity:.45;cursor:default}.date-availability{font-size:12px;margin:10px 0 0;color:var(--muted)}
 .rental-date-trigger{display:block;box-sizing:border-box;width:100%;min-width:0;padding:12px;text-align:left;font-size:13px;font-weight:400;height:48px;min-height:48px;background:#faf9f5}.rental-date-trigger[data-selected=true]{border-color:var(--olive);background:#ecefe5}
 @media(max-width:640px){
 .rental-date-trigger{font-size:16px}
 .rental-date-picker[open]{display:flex;flex-direction:column;width:380px;max-height:calc(100dvh - 16px);padding:14px;gap:0}
 .date-picker-body{min-height:0;overflow:auto;overscroll-behavior:contain}.date-picker-actions{flex-shrink:0;background:var(--paper);padding-top:8px}
 .rental-date-picker header{margin-bottom:10px;min-height:0}.rental-date-picker h2{font-size:23px}.rental-date-picker header button{min-height:36px;width:36px}
 .date-range-summary button{padding:7px 9px}.date-range-summary span{margin-bottom:2px}.date-range-summary strong{font-size:14px}
 .date-instruction{font-size:13px;line-height:1.35;margin:8px 0 10px;min-height:18px}.rental-date-picker nav{margin-bottom:6px}.rental-date-picker nav button{min-height:36px;width:36px}
 .date-days{row-gap:2px}.date-days button{min-height:36px;padding:2px 0}.date-weekdays{margin-bottom:3px}
 .date-range-footer{margin:0 0 6px;gap:8px}.date-duration{font-size:12px;line-height:1.4}.rental-date-picker [data-date-reset]{min-height:32px}.rental-date-picker [data-date-confirm]{min-height:44px}.date-availability{font-size:11px;line-height:1.4;margin:6px 0 0}
 }
 `;document.head.append(style);
 let target='start',month=new Date(),draftStart='',draftEnd='',returnFocus;
 const triggers=new Map();
 function sync(){for(const field of [start,end]){const trigger=triggers.get(field);trigger.textContent=format(field.value);trigger.dataset.selected=String(!!field.value);trigger.disabled=field.disabled;trigger.setAttribute('aria-label',(field===start?'Fra dato':'Til dato')+': '+format(field.value));}}
 function render(){
  const advance=calendar.querySelector('[data-advance-notice]'),message=advanceNotice(draftStart,getSiteSettings().confirmationLeadDays,purposeForOccasion(form.querySelector('#occasion')?.value));
  advance.hidden=!message;
  advance.querySelector('span').textContent=message;
  for(const name of ['start','end']){const button=calendar.querySelector('[data-date-target='+name+']');button.querySelector('strong').textContent=format(name==='start'?draftStart:draftEnd);button.setAttribute('aria-pressed',String(target===name));}
  const period=rentalPickerPeriod(draftStart,draftEnd),min=osloToday(),max=target==='end'&&draftStart?addDateDays(draftStart,MAX_RENTAL_DAYS-1):'';
  calendar.querySelector('.date-instruction').textContent=draftStart&&draftEnd&&!period.valid?period.message:target==='complete'?'Perioden er valgt. Bekreft eller velg nye datoer.':target==='start'?'Velg første dag i leieperioden.':'Velg siste dag i leieperioden.';
  calendar.querySelector('#rentalDateMonth').textContent=month.toLocaleDateString('nb-NO',{month:'long',year:'numeric'});
  const grid=calendar.querySelector('.date-days');grid.replaceChildren();const first=new Date(month.getFullYear(),month.getMonth(),1),offset=(first.getDay()+6)%7,last=new Date(month.getFullYear(),month.getMonth()+1,0).getDate(),cells=Math.ceil((offset+last)/7)*7;
  for(let i=0;i<cells;i++){const date=new Date(month.getFullYear(),month.getMonth(),i-offset+1),value=iso(date),button=document.createElement('button'),selected=value===draftStart||value===draftEnd,inRange=!!draftStart&&!!draftEnd&&value>=draftStart&&value<=draftEnd;button.type='button';button.dataset.date=value;button.textContent=date.getDate();button.disabled=value<min||!!max&&value>max;button.className=[date.getMonth()!==month.getMonth()?'date-outside':'',inRange?'date-in-range':'',selected?'date-endpoint':'',selected&&(!draftEnd||draftStart===draftEnd)?'date-single':value===draftStart?'date-start':value===draftEnd?'date-end':''].filter(Boolean).join(' ');button.setAttribute('aria-label',date.toLocaleDateString('nb-NO',{day:'numeric',month:'long',year:'numeric'})+(value===draftStart?' · fra-dato':'')+(value===draftEnd?' · til-dato':''));button.setAttribute('aria-pressed',String(selected||inRange));grid.append(button);}
  const valid=period.valid,days=period.days;
  calendar.querySelector('.date-duration').textContent=valid?days+' '+(days===1?'dag':'dager')+' · '+format(draftStart)+' – '+format(draftEnd):draftStart?'Velg også til-dato.':'Ingen datoer valgt.';
  const impact=periodImpact(draftStart,draftEnd,start.value,end.value),notice=calendar.querySelector('[data-date-impact]');notice.hidden=!impact;notice.textContent=impact;calendar.querySelector('[data-date-confirm]').textContent=impact?'Bekreft perioden for alle leievarer':'Bekreft leieperiode';
  calendar.querySelector('[data-date-confirm]').disabled=!valid;
  const previous=new Date(month.getFullYear(),month.getMonth(),0);calendar.querySelector('[data-date-month="-1"]').disabled=iso(previous)<min;
  const next=new Date(month.getFullYear(),month.getMonth()+1,1);calendar.querySelector('[data-date-month="1"]').disabled=!!max&&iso(next)>max;
 }
 function open(field,opener){returnFocus=opener;const today=osloToday();start.min=today;end.min=start.value>=today?start.value:today;draftStart=parseDateOnly(start.value)!==null?start.value:'';draftEnd=parseDateOnly(end.value)!==null?end.value:'';target=field===start||!draftStart||draftStart<today?'start':'end';const selected=field.value||draftStart,value=parseDateOnly(selected)!==null&&selected>=today?selected:today;month=parse(value);month.setDate(1);render();if(!calendar.open)calendar.showModal();calendar.querySelector('[data-date-target='+target+']').focus({preventScroll:true});}
 for(const field of [start,end]){field.type='text';field.readOnly=true;field.hidden=true;field.inputMode='none';const trigger=document.createElement('button');trigger.type='button';trigger.className='rental-date-trigger';trigger.setAttribute('aria-haspopup','dialog');field.after(trigger);triggers.set(field,trigger);trigger.addEventListener('click',event=>{trigger.dataset.pointer=calendar.dataset.pointer=String(event.detail>0);open(field);});field.addEventListener('click',()=>open(field));field.addEventListener('change',sync);field.addEventListener('input',sync);}
 form.addEventListener('rental-period-edit',event=>{
  if(start.disabled)return;
  calendar.dataset.pointer=String(event.detail.pointer);
  open(start,event.detail.opener);
 });
 sync();form.addEventListener('reset',()=>setTimeout(sync,0));
 form.addEventListener('submit',event=>{if(start.disabled&&end.disabled)return;try{validateRentalPeriod(start.value,end.value,{required:start.required||end.required});}catch(error){event.preventDefault();event.stopImmediatePropagation();open(!start.value||start.value<osloToday()?start:end);calendar.querySelector('.date-instruction').textContent=error.message;}},true);
 function applyPeriod(){
  start.value=draftStart;
  end.value=draftEnd;
  end.min=draftStart||start.min;
  for(const field of [start,end]){
   field.dispatchEvent(new Event('input',{bubbles:true}));
   field.dispatchEvent(new Event('change',{bubbles:true}));
  }
  sync();
 }
 calendar.addEventListener('click',event=>{const button=event.target.closest('button');if(!button||button.disabled)return;if(button.hasAttribute('data-date-close')){calendar.close();return;}if(button.dataset.dateMonth){month.setMonth(month.getMonth()+Number(button.dataset.dateMonth));render();return;}if(button.dataset.dateTarget){target=button.dataset.dateTarget;render();return;}if(button.hasAttribute('data-date-reset')){draftStart='';draftEnd='';target='start';applyPeriod();render();return;}if(button.hasAttribute('data-date-confirm')){try{validateRentalPeriod(draftStart,draftEnd);}catch(error){render();calendar.querySelector('.date-instruction').textContent=error.message;return;}stableFormUpdate(()=>{calendar.close();applyPeriod();const trigger=returnFocus||triggers.get(end);trigger.focus({preventScroll:true});if(calendar.dataset.pointer==='true')trigger.blur?.();});return;}if(!button.dataset.date)return;
  const value=button.dataset.date;if(target!=='end'||!draftStart||value<draftStart){draftStart=value;draftEnd='';target='end';}else{draftEnd=value;target='complete';}render();calendar.querySelector('[data-date="'+value+'"]')?.focus({preventScroll:true});
 });
}
