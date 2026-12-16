import {enquiryLineTotal} from './enquiry-line-pricing.js?v=purposemodal20261122';
import {offerPriceMode,offerAmount} from './offer-prices.js?v=extras2';
import {currency,choiceDifference} from './choice-prices.js?v=choices2';

const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function choiceCard(c,attrs){
 return `<div class="alt-card" data-id="${esc(c.id)}">
 <div class="alt-item">${c.image?'<img width="52" src="'+esc(c.image)+'" alt="">':''}<strong>${esc(c.name)}</strong></div>
 <small class="alt-stock"></small>
 <label>Pris for hele linjen<select class="alt-pricing">${[['same','Samme som varelinjen'],['catalog','Beregnet leiepris'],['custom','Egen linjesum']].map(([k,v])=>`<option value="${k}" ${c.pricing===k?'selected':''}>${v}</option>`).join('')}</select></label>
 <input aria-label="Egen linjesum" class="alt-price" type="number" ${attrs(c.total)} ${c.pricing==='custom'?'':'hidden'}>
 <output></output>
 <label><input type="checkbox" class="alt-rec" ${c.recommended?'checked':''}> Vår anbefaling</label>
 <button type="button" class="text-button alt-remove">Fjern alternativ</button></div>`;
}
export function choiceEditor(r,l,attrs){
 if(['accepted','confirmed','completed','cancelled'].includes(r.status))return '';
 const allowSkip=r.lines.length>1&&l.allowSkip!==false;
 return `<div class="alt-area"><button type="button" class="button button-outline alt-add">Legg til alternativ</button>
 <div class="alt-list">${(l.choices||[]).map(c=>choiceCard(c,attrs)).join('')}</div>
 <div class="alt-settings"><p>Kunden velger ett av alternativene i stedet for ${esc(l.originalName||l.name)}.${l.originalId&&l.id!==l.originalId?' Det tidligere forslaget «'+esc(l.name)+'» er ikke med i valget.':''} Antallet følger varelinjen.</p>
 <label><input type="checkbox" class="alt-skip" ${allowSkip?'checked':''}> Kunden kan utelate varen hvis andre varer er med</label>
 <label>Ved skriftlig aksept utenfor nettsiden<select class="alt-manual"><option value="">Kunden velger på nettsiden</option></select></label></div></div>`;
}
export function readAlternatives(row,draft,products,grossInput,record){
 const cards=[...row.querySelectorAll('.alt-card')];
 const line=draft.lines.find(l=>l.key===row.dataset.key);
 line.choices=cards.map(card=>{
  const id=card.dataset.id,p=products.find(p=>p.id===id);
  const pricing=card.querySelector('.alt-pricing').value,field=card.querySelector('.alt-price');
  field.hidden=pricing!=='custom';
  const total=pricing==='same'?line.total:pricing==='custom'?grossInput(field):enquiryLineTotal(p,{...draft,quantity:line.quantity},products);
  const mode=offerPriceMode(record),source=record.lines.find(x=>x.key===line.key);
  const difference=record.project?.fixed!=null?'':choiceDifference({...source,...line},total,mode);
  card.querySelector('output').textContent=[currency(offerAmount(total,mode)),difference].filter(Boolean).join(' · ');
  return {id,name:p?.name||'Ukjent produkt',image:p?.image,pricing,total,recommended:card.querySelector('.alt-rec').checked};
 });
 row.querySelector('.replaceLine').disabled=!!cards.length||record.status==='cancelled';
 if(!cards.length)return;
 const skip=row.querySelector('.alt-skip');
 skip.disabled=draft.lines.length===1||record.status==='cancelled';
 if(draft.lines.length===1)skip.checked=false;
 // A lone line cannot be skipped. Leave the preference unset until another line is added.
 line.allowSkip=draft.lines.length>1?skip.checked:undefined;
 const select=row.querySelector('.alt-manual'),old=select.value;
 select.length=1;
 for(const c of line.choices)select.add(new Option(c.name,c.id));
 if(line.allowSkip)select.add(new Option('Utelat varen','-'));
 if([...select.options].some(o=>o.value===old))select.value=old;
}
export function manualSelections(){
 return [...document.querySelectorAll('.alt-manual')].filter(s=>s.options.length>1).map(s=>{
  if(!s.value){s.closest('details').open=true;s.focus();throw Error('Registrer kundens valg under hvert alternativ før skriftlig aksept.');}
  return s.value==='-'?-1:s.selectedIndex-1;
 });
}
export function selectedMarkup(r){
 if(!r.selected?.length)return '';
 return '<section class="project-form"><strong>Kundens valg ved aksept</strong>'+r.selected.map(c=>'<div>'+esc(c.original)+' → '+(c.index<0?'Utelatt':'Alternativ '+(c.index+1)+' · '+c.quantity+' × '+esc(c.name))+'</div>').join('')+'</section>';
}
