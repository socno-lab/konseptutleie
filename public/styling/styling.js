import {completeUnits,fixedSofaParts,moduleNames as sideNames} from './sofa-sets.js';
import {dimensionFields} from '../product-dimensions.js?v=optionimages20261108';
import {reasons,transitionTable,countingReport} from './inventory-control.js?v=images20261215joins2';
import {esc as escape,states,stockRows,sofaAvailability,stockControls,stockResults,jobResults,reservationProgress,jobTimelines,defaults,jobDefaults,photo} from './workspace.js?v=images20261215joins2';
import {foldProductSearch,inferProductBrand} from '../product-brand.js';
const screen=document.querySelector('#screen'),nav=document.querySelector('#nav'),status=document.querySelector('#status'),stylistMenu=document.querySelector('#stylistMenu');
const exceptionLabels={scrapped:'Kassert',lost:'Tapt',repair:'Til reparasjon'};
let exceptions=[],exceptionFilter='';
let sessions=[],countSession=null;
const historyLabels={...states,...reasons,damaged:'Skadet',missing:'Meldt savnet','pick-undone':'Plukk angret · 0 leietid',returned:'Returnert til lager',transferred:'Flyttet til annet oppdrag','transferred-in':'Flyttet hit fra annet oppdrag',unassigned:'Fjernet fra oppdrag'};
const itemPattern=/^K-[0-9A-F]{16}$/;
const button=(label,action,value='',primary=false)=>'<button type="button" class="button '+(primary?'dark':'button-outline')+'" data-action="'+action+'" data-value="'+escape(value)+'">'+escape(label)+'</button>';
const submit=label=>'<button class="button dark">'+label+'</button>';
const previewRequested=new URLSearchParams(location.search).get('visning')==='stylist';
const isPreview=()=>previewRequested&&data?.admin;
const isAdminView=()=>data?.admin&&!isPreview();
const landingPage=()=>isAdminView()?'jobs':'stylist-home';
const params=new URLSearchParams(location.hash.slice(1));
let invitation=params.get('invite'),itemId=new URLSearchParams(location.search).get('item'),page=itemId?'item':'stylist-home';
let data,jobId='',labels=[],selectedProduct='',history=[],inviteUrl='',stream,scanSession=0,working=false;
const item=()=>data.items.find(i=>i.id===itemId);
const itemPhoto=i=>photo(data.products.find(p=>p.id===i.product));
const jobName=id=>data.jobs.find(j=>j.id===id)?.address||'';
function productName(i){
  const name=data.products.find(p=>p.id===i.product)?.name||i.name;
  if(i.side&&fixedSofaParts(i.product))return sideNames[i.side]+' · '+name.replace(/\s*[–-]\s*\d+ moduler$/i,'');
  return i.side?name.replace(/grunnsofa med begge ender/i,'').replace(/–\s*,/g,',').replace(/\s+,/g,',')+' · '+sideNames[i.side]:name;
}
const date=t=>new Date(Number(t)).toLocaleString('nb-NO');
let usagePeriod='90',usageOrder='most',usageProducts=[];
const usageNumber=new Intl.NumberFormat('nb-NO',{maximumFractionDigits:1});
async function loadUsage(){usageProducts=(await api('usage/'+usagePeriod)).products;}
function usageView(){
 const products=usageProducts.filter(p=>usageOrder==='never'?!p.everUsed:p.everUsed);
 const compare=(a,b)=>a.jobs-b.jobs||a.checkouts-b.checkouts||a.days-b.days;
 products.sort((a,b)=>(usageOrder==='least'?compare(a,b):compare(b,a))||a.name.localeCompare(b.name,'nb'));
 const options=(values,selected)=>values.map(([value,label])=>'<option value="'+value+'" '+(value===selected?'selected':'')+'>'+label+'</option>').join('');
 return '<h1>Bruksstatistikk</h1><div class="filters usage-filters"><label>Periode<select data-usage="period">'+options([['30','Siste 30 dager'],['90','Siste 90 dager'],['365','Siste 365 dager'],['all','Hele historikken']],usagePeriod)+'</select></label><label>Visning<select data-usage="order">'+options([['most','Mest brukt'],['least','Minst brukt'],['never','Aldri brukt']],usageOrder)+'</select></label></div>'
  +'<p>Oppdrag og utsjekkinger telles i valgt periode. Dager ute omfatter også pågående oppdrag i perioden. Dager per enhet fordeles på enheter som har vært godkjent for lager.</p>'
  +(usageOrder==='never'?'<p>Aldri brukt betyr ingen utsjekking i hele QR-historikken etter at produktet ble tilgjengelig.</p>':'')
  +(products.length?'<div class="usage-table" tabindex="0" role="region" aria-label="Bruksstatistikk per produkt"><table><thead><tr><th scope="col">Produkt</th><th scope="col">Oppdrag</th><th scope="col">Enheter brukt</th><th scope="col">Utsjekkinger</th><th scope="col">Dager ute</th><th scope="col">Dager per enhet</th><th scope="col">Først tilgjengelig</th></tr></thead><tbody>'+products.map(p=>'<tr><th scope="row">'+escape(p.name)+'</th><td>'+p.jobs+'</td><td>'+p.unitsUsed+'</td><td>'+p.checkouts+'</td><td>'+usageNumber.format(p.days)+'</td><td>'+usageNumber.format(p.daysPerUnit)+'</td><td>'+new Date(p.first).toLocaleDateString('nb-NO')+'</td></tr>').join('')+'</tbody></table></div>':'<p>Ingen produkter i denne visningen ennå.</p>');
}
const stockFilter={...defaults},pickFilter={...defaults},jobFilter={...jobDefaults};
let manualSearch='';
let source='stock',productId='',itemOrigin='',rows=[];
const archivedJobs=()=>data.jobs.filter(job=>job.closed);
function activeFilter(){return ['jobs','archive'].includes(page)?jobFilter:page==='pick'?pickFilter:stockFilter;}
function stopCamera(){scanSession++;stream?.getTracks().forEach(track=>track.stop());stream=null;}
window.addEventListener('pagehide',stopCamera);
async function api(route,body){
  const response=await fetch('/api/styling/'+route,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
  const result=await response.json();
  if(!response.ok)throw Object.assign(Error(result.error||'Kunne ikke kontakte lageret.'),{status:response.status,confirmationRequired:result.confirmationRequired});
  return result;
}
async function load(){
  data=await api('overview');
  rows=stockRows(data);
  restoreQueue();
  if(isAdminView()&&!document.querySelector('.admin-shell nav')){
    const {mountAdminNavigation}=await import('/admin/navigation.js?v=mobilmeny2');
    const shell=document.querySelector('.admin-shell');
    const css=document.createElement('link');
    css.rel='stylesheet';
    css.href='/admin/navigation.css?v=mobilmeny1';
    const loaded=new Promise(resolve=>{css.onload=css.onerror=resolve;});
    document.head.append(css);
    await loaded;
    mountAdminNavigation(shell);
  }
}
let scanProduct='',scanUnit='';
function go(next){if(next!=='out'){scanProduct='';scanUnit='';}if(next!=='labels')reprintId='';stopCamera();page=next;status.textContent='';render();}
async function sendStylistInvite(email,replace=false){
  const invitation=await api('invite',{email,replace});
  inviteUrl=invitation.sent?'':invitation.url;
  await load();
  go('staff');
  status.textContent=invitation.sent?'Invitasjon sendt til '+email+'.':'E-posten kunne ikke bekreftes sendt. Kopier invitasjonslenken nedenfor eller prøv å sende på nytt.';
}
async function showItem(id){
  itemId=id;history=await api('history/'+encodeURIComponent(id));go('item');
}
const openJobs=()=>data.jobs.filter(job=>!job.closed);
function jobOptions(){return openJobs().map(j=>'<option value="'+escape(j.id)+'" '+(j.id===jobId?'selected':'')+'>'+escape(j.address)+'</option>').join('');}
function productFactCard(p){
  const info=[p.brand,p.category,p.subcategory,p.articleNumber&&'Art.nr. '+p.articleNumber].filter(Boolean);
  const facts=[];
  const add=(label,value)=>{if(value)facts.push('<dt>'+escape(label)+'</dt><dd>'+escape(value)+'</dd>');};
  const dims=p.dimensions||{};
  const material=dims.width&&dims.height&&dims.depth?p.material?.split(/\s+·\s+(?=[BHD]\s*\d.*×)/i)[0]:p.material;
  add('Materialer',material);
  const axis={width:'B',depth:'D',height:'H',diameter:'Ø',length:'L'};
  const measured=dimensionFields.filter(([key])=>Number.isFinite(dims[key])&&dims[key]>0);
  const main=measured.filter(([key])=>axis[key]);
  const cm=n=>n.toLocaleString('nb-NO',{maximumFractionDigits:2});
  if(main.length)add('Mål ('+main.map(([key])=>axis[key]).join(' × ')+')',main.map(([key])=>cm(dims[key])).join(' × ')+' cm');
  for(const [key,label] of measured.filter(([key])=>!axis[key]))add(label,cm(dims[key])+' cm');
  add('Øvrige mål',dims.other);
  add('Beholdning',p.completeSets!==undefined?sofaAvailability(p):p.items.length+' registrerte · '+p.available+' ledige på lager');
  if(p.stock!=null&&p.stock!==p.items.length)add('Antall i katalogen',String(p.stock));
  const held=p.items.filter(unit=>unit.state==='held').length;
  if(held)add('Holdt tilbake',String(held));
  add('På oppdrag',String(p.items.filter(unit=>unit.state==='out').length));
  return '<section class="product-facts"><h2>'+escape(p.name)+'</h2>'+(info.length?'<p class="facts-meta">'+escape(info.join(' · '))+'</p>':'')
    +'<dl>'+facts.join('')+'</dl>'+(p.description?'<p class="facts-description">'+escape(p.description)+'</p>':'')+'</section>';
}
function furnitureRow(image,name,description,actions){
  return '<section class="record"><div class="scan-identity">'+image+'<div><h2>'+escape(name)+'</h2><p>'+description+'</p></div></div><div class="actions">'+actions+'</div></section>';
}
function listItem(i,job,timeline){
  const manual=data.products.find(p=>p.id===i.product)?.manualJobPick;
  const label=manual?'BEKREFT PLUKK':'SCAN';
  const assigned=i.state==='assigned'&&!job.closed;
  const reserved=job.reservation?.some(line=>line.id===i.product);
  let actions=assigned&&reserved
    ?button(label,manual?'line-manual':'unit-scan',i.id)
    :button('ÅPNE MØBEL','item',i.id);
  if(assigned)actions+=button('Fjern fra oppdraget','unassign',i.id);
  const stateLabel=states[i.state]+(i.state==='out'?' · Plukket':'');
  return '<section class="record">'+historyRow(i,escape(i.id)+' · '+stateLabel,[timeline])+'<div class="actions">'+actions+'</div></section>';
}
let jobReturns={units:[],deviations:[]};
async function loadJobReturns(){jobReturns=await api('job-returns/'+jobId);}
const pendingReturns=()=>jobReturns.units.filter(unit=>unit.movement==='check'&&unit.is_latest&&unit.state==='check');
function historyRow(first,label,timelines){
  const details=timelines.map(({unit,events,deviations})=>{
    const reportable=unit.is_latest&&unit.state==='ready'&&['returned','pick-undone'].includes(unit.movement);
    const qr='<a href="/styling/index.html?item='+encodeURIComponent(unit.id)+'">QR-etikett '+escape(unit.id)+'</a>';
    const history=events.map(event=>'<li>'+escape(date(event.created))+' · '+escape(historyLabels[event.state]||event.state)+' · '+escape(event.actor)+'</li>').join('');
    const notes=deviations.map(d=>'<p><strong>'+(d.kind==='damage'?'Skadet':'Meldt savnet')+'</strong> · '+escape(d.note)+'</p>').join('');
    return '<div>'+qr+(history?'<ul>'+history+'</ul>':'')+notes+(reportable?button('Marker som skadet','report-damage',unit.id):'')+'</div>';
  }).join('');
  return '<details class="history-product"><summary><span class="scan-identity">'+itemPhoto(first)+'<span>'+escape(productName(first))+'<small>'+label+'</small></span></span></summary>'+details+'</details>';
}
function enquiryLink(){
  const enquiry=jobReturns.enquiry;
  if(!isAdminView()||!enquiry)return '';
  const alert=enquiry.progress?.attention?'<strong role="status">Oppdraget er avsluttet. Leiesaken må fortsatt følges opp.</strong>':'';
  return '<div class="job-enquiry">'+alert+'<a class="text-button" href="/admin/enquiries.html?id='+encodeURIComponent(enquiry.id)+'">Åpne henvendelse →</a></div>';
}
function returnOverview(job,out,assigned){
  const rental=job.reservation||job.stylist==='Konseptuell';
  const returned=jobReturns.units.filter(unit=>rental?unit.movement==='returned':['returned','check'].includes(unit.movement));
  const pending=pendingReturns();
  const transferred=jobReturns.units.filter(unit=>unit.movement==='transferred').length;
  const reportedMissing=new Set(jobReturns.deviations.filter(entry=>entry.kind==='missing').map(entry=>entry.item));
  const missing=out.filter(unit=>reportedMissing.has(unit.id));
  const unitLabel=unit=>escape(productName(unit))+' · '+escape(unit.id);
  const undone=jobReturns.units.filter(unit=>unit.movement==='pick-undone').length;
  const totals=[['Skannet ut',jobReturns.units.length],[rental?'Fortsatt ute':'Ute på styling',out.length-missing.length],['Returnert',returned.length]];
  if(undone)totals.push(['Plukk angret',undone]);
  if(missing.length)totals.push(['Mangler',missing.length]);
  const retired=jobReturns.units.filter(unit=>Object.hasOwn(reasons,unit.movement)).length;
  if(retired)totals.push(['Tatt ut av drift',retired]);
  if(transferred)totals.push(['Flyttet',transferred]);
  return '<section class="job-return-summary"><h2>Retur og avvik</h2><dl class="job-totals">'
    +totals.map(([label,count])=>'<div><dt>'+label+'</dt><dd>'+count+'</dd></div>').join('')+'</dl>'
    +(missing.length?'<h3>Mangler</h3><ul>'+missing.map(unit=>'<li>'+unitLabel(unit)+' '+button('Åpne møbel','item',unit.id)+'</li>').join('')+'</ul>':'')
    +(jobReturns.deviations.length?'<h3>Registrerte avvik</h3><ul>'+jobReturns.deviations.map(entry=>{
      const unit=jobReturns.units.find(candidate=>candidate.id===entry.item);
      return '<li>'+(unit?unitLabel(unit):escape(entry.item))+' · '+(entry.kind==='damage'?'Skadet':'Meldt savnet')+' · '+escape(entry.note)+'</li>';
    }).join('')+'</ul>':'')
    +'</section>'+(pending.length?'<details open><summary>Tidligere registrerte returer · '+pending.length+'</summary>'+pending.map(i=>'<p>'+unitLabel(i)+' '+button('Åpne møbel','item',i.id)+'</p>').join('')+'</details>':'')
    +(job.closed?'<p>Avsluttet '+escape(date(job.closed))+'</p>':out.length||assigned||pending.length?'<p>Registrer eventuelle avvik og sjekk ut resten før du avslutter oppdraget.</p>':'<form class="job-review" data-form="close-job">'+submit('Avslutt oppdrag')+'</form>');
}
function countLabel(p){
  const parts=fixedSofaParts(p?.id);
  if(parts)return 'Antall nye sofasett ('+parts.length+' etiketter per sofa)';
  return p?.pairedEnds?'Antall grunnsofaer (to etiketter per sofa)':'Antall nye eksemplarer';}
function countField(p){
  return '<label><span data-count-label>'+countLabel(p)+'</span><input name="count" type="number" inputmode="numeric" value="1" min="1" max="50" required></label>';
}
function batchForm(p){
  return '<form data-form="register"><input type="hidden" name="product" value="'+escape(p.id)+'">'+countField(p)+submit('Registrer og lag QR-etiketter')+'</form>';
}
function unusedCorrection(p){
  const unused=p.items.filter(i=>i.state==='held'&&i.revision===1).length;
  const withdrawn=(data.withdrawn||[]).filter(id=>id===p.id).length;
  if(!unused&&!withdrawn)return '';
  const form=(label,action,count)=>'<form data-form="correct-unused" data-expected="'+count+' " data-restore="'+(action==='Gjenopprett etiketter')+'">'
    +'<label>'+label+'<input type="number" name="count" min="1" max="'+Math.min(count,50)+'" value="1" required></label>'
    +submit(action)+'</form>';
  return '<details><summary>Korriger ubrukte QR-etiketter</summary>'
    +(unused?form('Antall ubrukte etiketter som skal trekkes tilbake','Trekk tilbake etiketter',unused):'')
    +(withdrawn?form('Antall etiketter som skal gjenopprettes','Gjenopprett etiketter',withdrawn):'')+'</details>';
}
const sheetCapacity=24;
let queue=new Set();
let queueSearch='';
let queueMode='waiting';
let reprintId='';
const waitingForScan=i=>pendingLabel(i)&&!i.checkedIn;
function queueEligible(i){
  if(queueMode==='waiting')return waitingForScan(i);
  if(queueMode==='requested')return Boolean(i.reprintRequested)||(pendingLabel(i)&&i.checkedIn);
  if(queueMode==='selected')return queue.has(i.id);
  return true;
}
const labelBrand=p=>(p.brand||inferProductBrand(p)||'').trim();
const labelOrder=new Intl.Collator('nb',{sensitivity:'base',numeric:true});
function orderedLabelGroups(){
  return [...rows].sort((a,b)=>{
    const left=labelBrand(a),right=labelBrand(b);
    return Number(!left)-Number(!right)||labelOrder.compare(left,right)||labelOrder.compare(a.name,b.name)||a.id.localeCompare(b.id);
  });
}
const queueKey=()=>'ku-label-selection-v3:'+data.actor;
const pendingLabel=i=>i.state==='held'&&Boolean(i.labelPending);
function activeLabelIds(ids){
  const eligible=new Set(data.items.map(i=>i.id));
  return [...ids].filter(id=>eligible.has(id));
}
function saveQueue(){
  try{localStorage.setItem(queueKey(),JSON.stringify([...queue]));}catch{}
}
function restoreQueue(){
  try{
    const saved=localStorage.getItem(queueKey());
    const legacy=flag=>JSON.parse(sessionStorage.getItem('ku-label-selection-v2:'+data.actor+':'+flag)||'[]');
    queue=new Set(activeLabelIds(saved===null?[...legacy(false),...legacy(true)]:JSON.parse(saved)));
  }catch{queue=new Set(activeLabelIds(queue));}
}
window.addEventListener('storage',event=>{
  if(!data||event.key!==queueKey())return;
  restoreQueue();
  if(page==='queue'){if(queueMode==='selected')render();else updateQueue();}
});
function productLabelPicker(product){
  const choices=product.items.map(unit=>{
    const waiting=waitingForScan(unit);
    const status=waiting?'Venter på første innskanning':states[unit.state];
    const label=[unit.id,sideNames[unit.side],status].filter(Boolean).join(' · ');
    return '<label class="queue-choice"><input type="checkbox" data-product-label value="'+escape(unit.id)+'"'
      +(waiting?' data-waiting checked':'')+'>'+escape(label)+' · '+(unit.labelPrinted?'Tidligere utskrevet':'Ikke utskrevet')+'</label>';
  });
  return '<details data-product-label-picker><summary>Velg etiketter til utskrift</summary>'
    +'<div class="actions">'+button('Velg ikke innskannede','label-selection','waiting')+button('Velg alle','label-selection','all')+button('Fjern valg','label-selection','none')+'</div>'
    +choices.join('')+'<div class="actions"><strong data-label-count role="status"></strong>'+button('Legg valgte i utskriftskøen','queue-product',product.id,true)+'</div></details>';
}
function updateProductLabelCount(){
  const count=screen.querySelectorAll('[data-product-label]:checked').length;
  screen.querySelector('[data-label-count]').textContent=count+' valgt';
  screen.querySelector('[data-action="queue-product"]').disabled=!count;
}
function queueView(){
  const groups=orderedLabelGroups().map(p=>({...p,items:p.items.filter(queueEligible)})).filter(p=>p.items.length);
  const modes=[['waiting','Venter på første innskanning'],['all','Alle eksemplarer'],['selected','Valgte etiketter']];
  if(queueMode==='requested'||data.items.some(i=>i.reprintRequested||(pendingLabel(i)&&i.checkedIn)))modes.push(['requested','Til ny utskrift']);
  return button('← Til lageret','stock')+'<h1>Utskriftskø for etiketter</h1>'
    +'<p>Registrerte eksemplarer vises her frem til første innskanning, også etter utskrift. Velg på tvers av produkter og skriv ut samlet.</p>'
    +'<div class="actions">'+modes.map(([key,name])=>button(name,'queue-mode',key,queueMode===key)).join('')+'</div>'
    +'<label class="queue-search">Søk etter produkt eller etikett-ID<input type="search" data-queue-search value="'+escape(queueSearch)+'"></label>'
    +'<div class="actions"><strong id="queue-count" role="status"></strong>'+button('Velg alle viste','queue-select-all')+button('Nullstill valg','queue-clear')+button('Vis utskrift','queue-preview','',true)+'</div>'
    +groups.map((p,index)=>(index===0||labelBrand(groups[index-1])!==labelBrand(p)?'<h2 data-label-brand>'+escape(labelBrand(p)||'Uten merke')+'</h2>':'')+'<section data-queue-product="'+escape(foldProductSearch([p.name,p.brand].join(' ')))+'"><label class="queue-choice scan-identity"><input type="checkbox" data-group="'+escape(p.id)+'">'+photo(p)+'<strong>'+escape(p.name)+' · '+p.items.length+'</strong></label><details><summary>Velg enkelte eksemplarer</summary>'
      +p.items.map(i=>'<label class="queue-choice"><input type="checkbox" data-unit="'+escape(i.id)+'">'+escape(i.id)+' · '+escape([sideNames[i.side],states[i.state],i.labelPrinted?'Tidligere utskrevet':'Ikke utskrevet'].filter(Boolean).join(' · '))+'</label>').join('')+'</details></section>').join('')
    +(groups.length?'<p data-queue-empty hidden>Ingen produkter eller etiketter passer søket.</p>':'<p>'+({waiting:'Ingen eksemplarer venter på første innskanning.',selected:'Ingen etiketter er valgt.',requested:'Ingen etiketter er lagt til for ny utskrift.',all:'Ingen registrerte eksemplarer.'}[queueMode])+'</p>');
}
function filterQueue(){
  const term=foldProductSearch(queueSearch);
  let hasMatches=false;
  for(const group of screen.querySelectorAll('[data-queue-product]')){
    const matches=group.dataset.queueProduct.includes(term)||[...group.querySelectorAll('[data-unit]')].some(unit=>unit.dataset.unit.toLowerCase().includes(term));
    group.hidden=!matches;
    hasMatches||=matches;
  }
  for(const heading of screen.querySelectorAll('[data-label-brand]')){
    let group=heading.nextElementSibling;
    heading.hidden=true;
    while(group?.hasAttribute('data-queue-product')){
      if(!group.hidden){heading.hidden=false;break;}
      group=group.nextElementSibling;
    }
  }
  const empty=screen.querySelector('[data-queue-empty]');
  if(empty)empty.hidden=hasMatches;
}
function updateQueue(){
  for(const box of screen.querySelectorAll('[data-unit]'))box.checked=queue.has(box.dataset.unit);
  for(const box of screen.querySelectorAll('[data-group]')){
    const items=rows.find(p=>p.id===box.dataset.group).items.filter(queueEligible);
    const count=items.filter(i=>queue.has(i.id)).length;
    box.checked=count===items.length;box.indeterminate=count>0&&!box.checked;
  }
  document.querySelector('#queue-count').textContent=queue.size+' valgt · '+Math.ceil(queue.size/sheetCapacity)+' ark';
  screen.querySelector('[data-action="queue-preview"]').disabled=!queue.size;
}
function sheets(ids){
  const result=[];
  const items=new Map(data.items.map(i=>[i.id,i]));
  const brands=new Map(rows.map(p=>[p.id,labelBrand(p)]));
  for(let start=0;start<ids.length;start+=sheetCapacity){
    const cells=ids.slice(start,start+sheetCapacity).map(id=>{
      const qr=window.qrcode(0,'M');qr.addData(location.origin+'/styling/index.html?item='+id);qr.make();
      const item=items.get(id),name=productName(item),brand=brands.get(item.product);
      const title=brand&&!foldProductSearch(name).includes(foldProductSearch(brand))?brand+' · '+name:name;
      return '<div class="label">'+qr.createSvgTag(4,16)+'<div><b>KONSEPTUELL</b><span>'+escape(title)+'</span><strong>'+escape(id)+'</strong></div></div>';
    });
    result.push('<div class="label-sheet">'+cells.join('')+'</div>');
  }
  return '<div class="labels">'+result.join('')+'</div>';
}
function render(){
  document.querySelector('.admin-shell').hidden=!isAdminView();
  document.querySelector('.styling-header').hidden=Boolean(isAdminView());
  nav.innerHTML='';
  stylistMenu.innerHTML='';
  let html='';
  if(!data){
    html=invitation?'<h1>Aktiver stylistkonto</h1><form data-form="claim"><label>Velg passord<input name="password" type="password" minlength="12" maxlength="128" required autocomplete="new-password"></label>'+submit('Aktiver konto')+'</form>':'<h1>Logg inn som stylist</h1><form data-form="login"><label>E-post<input name="email" type="email" required autocomplete="username"></label><label>Passord<input name="password" type="password" required autocomplete="current-password"></label>'+submit('Logg inn')+'</form><a href="/admin/login?to=styling'+(itemPattern.test(itemId)?'&amp;item='+itemId:'')+'">Administratorinnlogging</a>';
  }else{
    if(!isAdminView()){
      if(['jobs','new','archive'].includes(page))nav.innerHTML=button('← Tilbake','stylist-home');
      if(page==='job')nav.innerHTML=button('← Til oppdragslisten',data.jobs.find(job=>job.id===jobId)?.closed?'archive':'jobs');
      const inJob=['job','scan-job','in','out'].includes(page)&&data.jobs.some(job=>job.id===jobId);
      stylistMenu.innerHTML='<details><summary aria-label="Meny"><span aria-hidden="true">☰</span> Meny</summary><div class="stylist-menu-options">'
        +button('Startside','stylist-home')+(inJob?button('Returkontroll og oppdrag','job',jobId):'')
        +button('Lager','stock')+(isPreview()?'<a class="button" href="/admin/">Til administrasjon</a>':button('Logg ut','logout'))+'</div></details>';
    }else{
      nav.innerHTML=button('Oppdrag','jobs')+button('Lager','stock')+button('Avsluttede oppdrag','archive')
        +button('Bruksstatistikk','usage')+button('Stylister','staff')+'<a href="/styling/index.html?visning=stylist" target="_blank" rel="noopener">Forhåndsvis stylistvisning</a>';
      const tab=['stock','register','labels','queue','counts','count','transition','retire-scan','stock-exceptions'].includes(page)||(page==='product'&&source==='stock')?'stock':
        ['usage','staff','archive'].includes(page)?page:'jobs';
      nav.querySelector('[data-action="'+tab+'"]')?.setAttribute('aria-current','page');
    }
    if(page==='stylist-home'){
      const options=[['Velg oppdrag','jobs'],['Nytt oppdrag','new']];
      html='<div class="styling-home stylist-start stylist-landing"><div class="styling-menu">'
        +options.map(([label,action],index)=>'<button type="button" class="button '+(index===0?'dark':'button-outline')
          +'" data-action="'+action+'"><span>'+label+'</span></button>').join('')+'</div></div>';
    }else if(page==='jobs'||page==='archive'){
      html='<div class="page-heading job-list-heading"><h1>'+(page==='jobs'?'Velg oppdrag':'Avsluttede oppdrag')+'</h1>'+(isAdminView()&&page==='jobs'?button('Nytt oppdrag','new','',true):'')+'</div>'
        +'<div class="filters jobs"><label>Søk etter navn eller adresse<input type="search" data-field="term" value="'+escape(jobFilter.term)+'"></label></div><div id="results"></div>';
    }else if(page==='new'){
      html='<h1>Nytt stylingoppdrag</h1><form data-form="job"><label>Navn eller adresse<input name="address" maxlength="200" required></label><p>Ansvarlig stylist · '+escape(data.actor)+'</p>'+submit('Opprett oppdrag')+'</form>';
    }else if(page==='job'){
      const job=data.jobs.find(j=>j.id===jobId);
      const items=data.items.filter(i=>i.job===jobId);
      if(!job){screen.innerHTML='<h1>Oppdraget finnes ikke lenger</h1>';return;}
      const assigned=items.filter(i=>i.state==='assigned');
      const out=items.filter(i=>i.state==='out');
      html='<div class="job-detail"><h1>'+escape(job.address)+'</h1>'+enquiryLink()
        +'<div class="actions job-scan-primary">'+jobScanActions(job)+(!job.closed&&(items.length||pendingReturns().length)?button('Sjekk ut alle fra oppdraget','return-all'):'')+'</div>'
        +(isAdminView()&&!job.closed&&!job.reservation&&data.unlinkedRentals?.length?'<form data-form="link-rental"><label>Koble til eksisterende leiereservasjon<select name="rental" required><option value="">Velg reservasjon</option>'+data.unlinkedRentals.map(r=>'<option value="'+escape(r.id)+'">'+escape([r.address,r.start,r.id.slice(0,8)].filter(Boolean).join(' · '))+'</option>').join('')+'</select></label>'+submit('Koble reservasjonen til oppdraget')+'</form>':'')
        +jobFurniture(job,items)
        +'<details><summary>Flere valg</summary><div class="actions job-actions">'
          +(!job.closed?button('Registrer møbler','register')
            +(assigned.length||out.length?button('Flytt til annen adresse','transfer-all'):'<button type="button" class="button button-outline" disabled>Flytt til annen adresse</button>')
            +(isAdminView()?button('Velg fra lager','pick'):''):'')
          +(isAdminView()&&items.length===0?button('Slett oppdrag','delete-job',jobId):'')+'</div></details>'
        +returnOverview(job,out,assigned.length)+'</div>';
    }else if(page==='manual-pick'){
      html=button('← Til oppdraget','job',jobId)+'<h1>Finn produkt uten QR</h1><p>'+escape(jobName(jobId))+'</p>'
        +'<label>Søk etter produkt, merke eller kategori<input type="search" id="manualSearch" value="'+escape(manualSearch)+'"></label><div id="manualResults"></div>';
    }else if(page==='transfer-all'){
      const items=data.items.filter(i=>i.job===jobId&&['assigned','out'].includes(i.state));
      const outCount=items.filter(i=>i.state==='out').length;
      html=button('← Til oppdraget','job',jobId)+'<h1>Flytt til annen adresse</h1>'
        +'<p>Fra '+escape(jobName(jobId))+' · '+items.length+' møbler ('+outCount+' ute og '+(items.length-outCount)+' klargjort).</p>'
        +(items.length?'<form data-form="transfer-all" data-count="'+items.length+'" data-out-count="'+outCount+'"><label>Flytt til<select name="destination" required>'
          +'<option value="">Velg oppdrag</option>'+openJobs().filter(j=>j.id!==jobId).map(j=>'<option value="'+escape(j.id)+'">'+escape(j.address)+'</option>').join('')
          +'<option value="new">Opprett oppdrag på ny adresse</option></select></label>'
          +'<label hidden>Ny adresse<input name="address" maxlength="200" disabled></label>'+submit('Flytt alle møblene')+'</form>':'<p>Det er ingen møbler igjen å flytte.</p>');
    }else if(['in','out','scan-job'].includes(page)){
      const title=scanProduct&&page==='out'?'SCAN · '+(data.products.find(p=>p.id===scanProduct)?.name||scanProduct):page==='in'?'Skann retur':page==='out'?'Skann ut':'Skann QR';
      html='<h1>'+escape(title)+'</h1><p>'+escape(jobName(jobId))+'</p>'
        +(page==='scan-job'?'<p>Skann for å legge møbelet på oppdraget. Skann samme etikett igjen for å returnere møbelet til lager.</p>':'')
        +'<div class="actions">'+button('Start kamera','camera','',true)+button('Til oppdraget','job',jobId)+'</div><video muted playsinline hidden></video><form data-form="scan"><label>Etikett-ID<input name="id" required autocomplete="off" autocapitalize="characters"></label>'+submit('Registrer ID')+'</form>'
        +'<div id="rentalPicks"></div>'
        +(!isAdminView()?'<details class="scanner-items"><summary>Møbler på oppdraget</summary><div id="scannerItems"></div></details>':'');
    }else if(page==='stock'||page==='pick'){
      const picking=page==='pick';
      const toolsMenu=isAdminView()?'<details class="stock-tools"><summary class="button button-outline">Lagerverktøy</summary><div class="stock-tools-options">'
        +button('Varetelling','counts')+button('Status for QR-lager','transition')+button('Ta eksemplar ut av drift','retire-scan')+'</div></details>':'';
      html=(picking?button('← Til oppdraget','job',jobId):'')+'<div class="page-heading"><h1>'+(picking?'Velg fra lager':'Lagerbeholdning')+'</h1>'+(!picking?'<div class="actions stock-actions">'+(isAdminView()?button('Lageravvik','stock-exceptions'):'')+toolsMenu+button('Utskriftskø for etiketter','queue')+(isAdminView()?'<a class="button button-outline" href="/admin/?new=warehouse">Nytt produkt</a>':'')+button('Registrer møbler','register','',true)+'</div>':'')+'</div>'
         +(picking?'<p>'+escape(jobName(jobId))+'</p>':'')+stockControls(rows,activeFilter(),button)+'<div id="results"></div>';
    }else if(isAdminView()&&page==='stock-exceptions'){
      const entries=exceptions.filter(r=>!exceptionFilter||r.reason===exceptionFilter);
      html=button('← Til lageret','stock')+'<h1>Kassert, tapt og til reparasjon</h1>'
        +'<label>Status<select id="exceptionFilter"><option value="">Alle statuser</option>'+Object.entries(exceptionLabels).map(([key,label])=>'<option value="'+key+'" '+(key===exceptionFilter?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'
        +(entries.length?'<div class="usage-table"><table><thead><tr><th>Møbel</th><th>Status</th><th>Registrert av</th><th>Tidspunkt</th></tr></thead><tbody>'
          +entries.map(r=>'<tr><td><strong>'+escape(data.products.find(p=>p.id===r.product)?.name||r.name)+'</strong><br>'+button(r.id,'item',r.id)+'</td><td>'+escape(exceptionLabels[r.reason])+'</td><td>'+escape(r.actor)+'</td><td>'+escape(date(r.created))+'</td></tr>').join('')
          +'</tbody></table></div>':'<p>Ingen registrerte eksemplarer med valgt status.</p>');
    }else if(isAdminView()&&page==='transition'){
      html=button('← Til lageret','stock')+transitionTable(data.products,data.items,data.baselines);
    }else if(isAdminView()&&page==='counts'){
      const categories=new Map(data.products.filter(p=>p.rentalStock).map(p=>[p.categoryId,p.category]));
      const categoryName=id=>categories.get(id)||id||'Hele lageret';
      html=button('← Til lageret','stock')+'<h1>Varetelling</h1><form data-form="count-start"><label>Kategori<select name="category"><option value="">Hele lageret</option>'+[...categories].sort((a,b)=>a[1].localeCompare(b[1],'nb')).map(([id,name])=>'<option value="'+escape(id)+'">'+escape(name)+'</option>').join('')+'</select></label>'+submit('Start ny telling')+'</form><h2>Tellinger</h2>'+sessions.map(c=>'<p>'+button(categoryName(c.category)+' · '+date(c.started)+' · '+(c.closed?'Avsluttet':'Pågår'),'open-count',c.id)+'</p>').join('');
    }else if(isAdminView()&&page==='count'&&countSession){
      html=button('← Til tellinger','counts')+'<h1>Varetelling</h1><p>Forventet beholdning ved tellestart '+escape(date(countSession.started))+'. En observasjon endrer ingen lagerstatus.</p>'
        +(countSession.closed?'':scannerForm())+'<section id="countReport">'+countingReport(countSession,[...data.items,...data.retired],button)+'</section>'
        +(countSession.closed?'':button('Avslutt telling','count-close'));
    }else if(isAdminView()&&page==='retire-scan'){
      html=button('← Til lageret','stock')+'<h1>Ta eksemplar ut av drift</h1><p>Skann etiketten for å velge møbelet og bekrefte årsaken.</p>'+scannerForm();
    }else if(page==='product'){
      const p=rows.find(r=>r.id===productId);
      html=button(source==='pick'?'← Til produktvalget':'← Til lageret',source);
      if(p){
        html+='<div class="product-head">'+photo(p)+'<div><p>'+escape([p.category,p.subcategory].filter(Boolean).join(' · '))+'</p><h1>'+escape(p.name)+'</h1>'+(p.articleNumber?'<p>Artikkelnummer · '+escape(p.articleNumber)+'</p>':'')+'</div></div>'
          +'<div class="job-meta"><span>Ledige på lager<strong>'+(p.completeSets===undefined?p.available+' av '+p.items.length+' registrerte':sofaAvailability(p))+'</strong></span><span>'+(p.qrStock?'Beholdning på Konseptuell.no (QR-lager)':'Manuelt antall på Konseptuell.no')+'<strong>'+escape(p.stock??'–')+'</strong></span></div>'
          +(source==='stock'&&data.products.some(entry=>entry.id===p.id)?batchForm(p)+(isAdminView()?unusedCorrection(p):''):'')
          +'<div class="list-heading"><h2>Eksemplarer</h2></div>'
          +(source==='stock'&&p.items.length?productLabelPicker(p):'')
          +p.items.map(i=>'<section class="record"><div><h2>'+escape(sideNames[i.side]||i.id)+'</h2><p>'+(i.side?escape(i.id)+' · ':'')+states[i.state]+' '+escape(jobName(i.job))+'</p></div><div class="actions">'+button(source==='pick'&&i.state==='ready'?'Velg eksemplar':'Åpne møbel','item',i.id)+(source==='stock'?button('Skriv ut etikett på nytt','label',i.id):'')+(source==='stock'&&fixedSofaParts(p.id)&&!i.side&&!i.job&&['ready','held'].includes(i.state)?button('Lag én etikett per modul','split',i.id):'')+(p.pairedEnds&&!i.side&&i.state==='ready'?button('Del i to endemoduler','split',i.id):'')+'</div></section>').join('')
          +(!p.items.length?'<p>Ingen aktive QR-eksemplarer.</p>':'');
        const retired=data.retired.filter(i=>i.product===p.id);
        if(isAdminView()&&retired.length)html+='<details><summary>Tatt ut av drift · '+retired.length+'</summary>'+retired.map(i=>'<p>'+button(i.id+' · '+reasons[i.retiredReason],'item',i.id)+'</p>').join('')+'</details>';
      }
    }else if(page==='register'){
      html='<h1>Registrer møbler</h1><form data-form="register"><label>Produkt i katalogen<select name="product" required><option value="">Velg produkt</option>'+data.products.map(p=>'<option value="'+escape(p.id)+'" '+(p.id===selectedProduct?'selected':'')+'>'+escape(p.name)+'</option>').join('')+'</select></label>'+countField(data.products.find(p=>p.id===selectedProduct))+submit('Opprett eksemplarer og etiketter')+'</form>'+(isAdminView()?'<p><a href="/admin/?new=warehouse">Opprett nytt produkt og QR-etiketter</a></p>':'<p>Be en administrator opprette produktet hvis det mangler.</p>')+'';
    }else if(page==='queue'){
      html=queueView();
    }else if(page==='labels'){
      html='<h1>'+labels.length+(labels.length===1?' etikett':' etiketter')+'</h1><p>Hama 70 × 37 mm · A4 · 24 etiketter per ark. Skriv ut i 100 % størrelse uten topp- og bunntekst.</p><div class="actions">'+button('Skriv ut på A4','print','',true)+button('Bekreft utskrevet','confirm-printed')+button('Samle flere etiketter','extend-queue')+(jobId?button('Skann ut på oppdrag','out'):'')+'</div>'+sheets(labels);
    }else if(page==='item'){
      const i=item();html=i?'<h1>'+escape(productName(i))+'</h1><section><div class="scan-identity">'+itemPhoto(i)+'<div><h2>'+states[i.state]+'</h2><p>'+escape(i.id)+' '+escape(jobName(i.job))+'</p></div></div>'+'<div class="item-actions">'+(i.state==='out'?button('Sjekk ut fra oppdraget','return'):'')+button('Skriv ut etikett','label',i.id)+'</div></section>':'<h1>Ukjent etikett</h1>';
      if(itemOrigin==='product')html=button('← Til produktet','product',productId)+html;
      const holdButton=button('Hold tilbake','hold');
      if(i?.state==='ready'){
        const checkout=submit(source==='pick'&&itemOrigin==='product'?'Legg til på oppdrag':'Sjekk ut på oppdrag');
        html+=openJobs().length
          ? '<form data-form="checkout"><label>Stylingoppdrag<select name="job">'+jobOptions()+'</select></label><div class="actions">'+checkout+holdButton+'</div></form>'
          : '<div class="actions">'+button('Nytt stylingoppdrag','new')+holdButton+'</div>';
      }
      const deviationForm=i?.job&&['assigned','out'].includes(i.state)?'<form data-form="item-deviation"><label>Avvik<select name="kind"><option value="damage">Skadet</option><option value="missing">Savnet</option></select></label><label>Merknad<input name="note" required maxlength="500"></label>'+submit('Registrer avvik og hold tilbake')+'</form>':'';
      if(data.admin&&i?.state==='held'&&(!pendingLabel(i)||i.labelPrinted))html+=button('Legg i utskriftskøen','label-requeue',i.id);
      if(i&&['check','held'].includes(i.state))html+=button('Godkjenn for lager','ready');
      if(i?.state==='check')html+=holdButton;
      const retired=data.retired?.find(unit=>unit.id===itemId);
      if(retired)html='<h1>'+escape(productName(retired))+'</h1><p>'+escape(itemId)+' · Tatt ut av drift · '+escape(reasons[retired.retiredReason])+'</p>';
      if(i&&!isAdminView())html+=deviationForm;
      if(i&&isAdminView())html+='<details><summary>Skade, tap og uttak av drift</summary>'+deviationForm+'<form data-form="retire"><label>Ta ut av drift<select name="reason" required><option value="">Velg årsak</option>'+Object.entries(reasons).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label>'+submit('Ta dette eksemplaret ut av drift')+'</form></details>';
      const product=rows.find(p=>p.id===(i||retired)?.product);
      if(product)html+=productFactCard(product);
      if(itemOrigin==='stock-exceptions')html=button('← Til oversikten','stock-exceptions')+html;
      if(itemOrigin==='count'&&countSession)html+=button('← Til tellingen','open-count',countSession.id);
      if(i||retired)html+='<details><summary>Historikk</summary>'+history.map(h=>'<p>'+escape(date(h.created))+' · '+escape(historyLabels[h.state])+' · '+escape(h.actor)+' '+escape(jobName(h.job))+'</p>').join('')+'</details>';
    }else if(page==='usage'&&isAdminView()){
      html=usageView();
    }else if(page==='staff' && isAdminView()){
      html='<div class="page-heading"><h1>Stylister</h1></div><form data-form="invite"><label>Stylistens e-post<input type="email" name="email" required></label>'+submit('Send invitasjon')+'</form>';
      if(inviteUrl)html+='<label>Del med stylisten · gyldig i 24 timer<input readonly value="'+escape(inviteUrl)+'"></label>';
      html+='<div class="list-heading"><h2>Stylistkontoer <span class="count">'+data.staff.length+'</span></h2></div>'+data.staff.map(s=>'<section class="record"><div><h2>'+escape(s.email)+'</h2><p>'+(!s.active?'Deaktivert':s.registered?'Aktiv':'Invitert')+'</p></div><div class="actions">'
        +(!s.active?button('Aktiver og send invitasjon','resend-invite',s.email):!s.registered?button('Send ny invitasjon','resend-invite',s.email):'')
        +(s.active?button('Deaktiver','disable',s.email):'')+'</div></section>').join('');
    }
  }
  screen.innerHTML=(isPreview()?'<p class="stylist-preview">Forhåndsvisning som stylist. Registreringer lagres i det aktive lageret.</p>':'')+html;refreshResults();refreshScannerItems();
  if(screen.querySelector('[data-product-label-picker]'))updateProductLabelCount();
  if(data&&page==='queue'){updateQueue();filterQueue();}
}
function refreshManualResults(){
  const results=screen.querySelector('#manualResults');
  if(!results)return;
  const terms=foldProductSearch(manualSearch).split(/\s+/).filter(Boolean);
  const job=data.jobs.find(j=>j.id===jobId);
  if(!job||job.closed){results.textContent='Oppdraget er ikke aktivt.';return;}
  const reserved=new Map(reservationProgress(job,data.items).map(line=>[line.id,line]));
  const products=rows.filter(p=>p.manualJobPick&&terms.every(t=>foldProductSearch([p.name,p.brand,p.category,p.subcategory,p.articleNumber].join(' ')).includes(t)))
    .sort((a,b)=>Number(reserved.has(b.id))-Number(reserved.has(a.id))||a.name.localeCompare(b.name,'nb'));
  results.innerHTML=products.map(p=>{
    const units=p.items.filter(i=>!i.side);
    const available=units.filter(i=>i.state==='ready');
    const assigned=units.filter(i=>i.job===jobId&&i.state==='assigned');
    const out=units.filter(i=>i.job===jobId&&i.state==='out');
    const next=assigned[0]||available[0];
    const line=reserved.get(p.id);
    return '<section class="record"><div class="scan-identity">'+photo(p)+'<div><h2>'+escape(p.name)+'</h2><p>'+available.length+' på lager · '+out.length+' på oppdraget'
      +(line?' · '+line.picked+' av '+line.quantity+' reserverte plukket':'')+'</p></div></div><div class="actions">'
      +(next?button('Registrer 1 på oppdraget','manual-out',next.id,true):'')
      +(out.length?button('Registrer retur av 1','manual-in',out[0].id):'')+'</div></section>';
  }).join('')||'<p>Ingen treff blant produkter merket for registrering uten QR-kode.</p>';
}
function refreshResults(){
  if(page==='manual-pick'){refreshManualResults();return;}
  const results=screen.querySelector('#results');if(!results||!data)return;
  results.innerHTML=['jobs','archive'].includes(page)?jobResults(page==='jobs'?openJobs():archivedJobs(),jobFilter,button,data.items):stockResults(rows,activeFilter(),button);
}
screen.oninput=e=>{
  if(e.target.id==='exceptionFilter'){exceptionFilter=e.target.value;render();screen.querySelector('#exceptionFilter').focus();return;}
  if(e.target.id==='manualSearch'){manualSearch=e.target.value;refreshManualResults();return;}
  if(e.target.id==='transitionSearch'){
    const term=foldProductSearch(e.target.value);
    for(const row of screen.querySelectorAll('#transitionRows tr'))row.hidden=!foldProductSearch(row.cells[0].textContent).includes(term);
    return;
  }
  if(e.target.matches('[data-queue-search]')){
    queueSearch=e.target.value;
    filterQueue();
    return;
  }
  if(e.target.name==='destination'&&e.target.form?.dataset.form==='transfer-all'){
    const address=e.target.form.elements.address;
    const create=e.target.value==='new';
    address.closest('label').hidden=!create;
    address.disabled=!create;
    address.required=create;
    return;
  }
  const usage=e.target.dataset.usage;
  if(usage){
    const value=e.target.value;
    run(async()=>{
      if(usage==='period'){usagePeriod=value;await loadUsage();}else usageOrder=value;
      render();screen.querySelector('[data-usage="'+usage+'"]').focus();
    });
    return;
  }
  if(e.target.matches('[data-product-label]')){updateProductLabelCount();return;}
  if(e.target.matches('[data-group],[data-unit]')){
    const ids=e.target.dataset.group?rows.find(p=>p.id===e.target.dataset.group).items.filter(queueEligible).map(i=>i.id):[e.target.dataset.unit];
    for(const id of ids){if(e.target.checked)queue.add(id);else queue.delete(id);}
    saveQueue();
    if(queueMode==='selected')render();else updateQueue();return;
  }
  if(e.target.name==='product'&&e.target.form?.dataset.form==='register'){
    e.target.form.querySelector('[data-count-label]').textContent=countLabel(data.products.find(p=>p.id===e.target.value));
  }
  const key=e.target.dataset.field;if(!key)return;
  const f=activeFilter();f[key]=e.target.value;
  if(key==='category'){f.sub='';render();screen.querySelector('[data-field="category"]').focus();}
  else refreshResults();
};
async function move(i,action,job){
  await api('move',{id:i.id,revision:i.revision,action,job});await load();
}
function paramsFromQr(){return new URLSearchParams(location.search).get('item')===itemId;}
function jobScanActions(job){
  return button('Skann QR','start-job-scan','scan-job')+(!job.closed?button('Finn produkt uten QR','manual-pick'):'');
}
function jobFurniture(job,items){
  const {active,used,other}=jobTimelines(jobReturns,items);
  const records=active.map(t=>listItem(t.unit,job,t));
  const history=used.length?'<details open><summary>Møbler brukt på oppdraget · '+used.reduce((n,g)=>n+g.length,0)+'</summary>'
    +used.map(group=>historyRow(group[0].unit,group.length+' stk. returnert',group)).join('')+'</details>':'';
  const extra=other.length?'<details><summary>Annen historikk</summary>'+other.map(t=>{
    const state=t.unit.movement||t.events[0]?.state;
    return historyRow(t.unit,escape(historyLabels[state]||state),[t]);
  }).join('')+'</details>':'';
  if(history||job.closed)return (records.length?'<details open><summary>Fortsatt på oppdraget · '+records.length+'</summary>'+records.join('')+'</details>':'')+history+extra;
  for(const line of reservationProgress(job,data.items)){
    const product=rows.find(p=>p.id===line.id);
    const units=items.filter(i=>i.product===line.id);
    const represented=completeUnits(line.id,units);
    const bedding=line.manualPicked!==undefined;
    if(!bedding&&represented>=line.quantity)continue;
    let actions='';
    if(!job.closed&&line.picked<line.quantity){
      if(bedding)actions=button('BEKREFT PLUKK','bedding-pick',line.id);
      else if(product?.manualJobPick){
        actions=button('BEKREFT PLUKK','available-manual',line.id);
      }else actions=button('SCAN','line-scan',line.id);
    }
    if(!job.closed&&line.manualPicked>0)actions+=button('Angre 1 plukk','bedding-undo',line.id);
    records.push(furnitureRow(photo(product),product?.name||line.id,line.picked+' av '+line.quantity+' plukket',actions));
  }
  return '<details open><summary>Møbler på oppdraget · '+records.length+'</summary>'+records.join('')+'</details>'+extra;
}
function rentalPickList(job){
  if(job?.reservation&&job.returnedCount){
    const out=data.items.filter(i=>i.job===job.id&&i.state==='out').length;
    return '<p>Returnert: '+job.returnedCount+' · Fortsatt ute: '+out+'</p>';
  }
  return job?.reservation?'<h2>Reservert til oppdraget</h2><ul>'+reservationProgress(job,data.items).map(line=>{
          const name=data.products.find(p=>p.id===line.id)?.name||line.id;
          let controls='';
          if(!job.closed && line.manualPicked!==undefined){
            if(line.picked<line.quantity)controls+=button('Bekreft 1 plukket','bedding-pick',line.id);
            if(line.manualPicked>0)controls+=button('Angre 1 plukk','bedding-undo',line.id);
          }
          return '<li>'+escape(name)+' · '+line.picked+' av '+line.quantity+' plukket'+(controls?'<div class="actions">'+controls+'</div>':'')+'</li>';
        }).join('')+'</ul>':'';
}
function refreshScannerItems(){
  const picks=screen.querySelector('#rentalPicks');
  if(picks)picks.innerHTML=rentalPickList(data.jobs.find(j=>j.id===jobId));
  const list=screen.querySelector('#scannerItems');
  if(!list||!data)return;
  const items=data.items.filter(unit=>unit.job===jobId);
  list.parentElement.querySelector('summary').textContent='Møbler på oppdraget · '+items.length;
  list.innerHTML=items.length?'<ul>'+items.map(unit=>'<li><div class="scan-identity">'+itemPhoto(unit)+'<span>'+escape(productName(unit))+' · '+escape(states[unit.state])+'</span></div></li>').join('')+'</ul>':'<p>Ingen møbler lagt til ennå.</p>';
}
async function openScanner(mode){
  go(mode);
  if(navigator.mediaDevices?.getUserMedia)await camera();
}
function scannerForm(){
  return '<div class="actions">'+button('Start kamera','camera','',true)+'</div><video muted playsinline hidden></video><form data-form="scan"><label>Etikett-ID<input name="id" required autocomplete="off" autocapitalize="characters"></label>'+submit('Registrer ID')+'</form>';
}
let scanAudio;
function enableScanAudio(){
  try{
    const AudioContext=window.AudioContext||window.webkitAudioContext;
    if(!AudioContext)return;
    scanAudio??=new AudioContext();
    if(scanAudio.state!=='running')scanAudio.resume().catch(()=>{});
  }catch{/* The visual confirmation works without audio. */}
}
function playScanTone(returned){
  if(scanAudio?.state!=='running')return;
  try{
    const now=scanAudio.currentTime, tone=scanAudio.createOscillator(), volume=scanAudio.createGain();
    tone.frequency.setValueAtTime(returned?680:880,now);
    tone.frequency.setValueAtTime(returned?480:1100,now+0.075);
    volume.gain.setValueAtTime(0.12,now);
    volume.gain.exponentialRampToValueAtTime(0.001,now+0.16);
    tone.connect(volume).connect(scanAudio.destination);
    tone.start(now);
    tone.stop(now+0.17);
  }catch{/* Audio must never affect the registration. */}
}
async function scan(raw){
  let id=raw.trim().toUpperCase();
  if(!itemPattern.test(id)){try{const url=new URL(raw);if(url.origin===location.origin&&url.pathname==='/styling/index.html')id=url.searchParams.get('item');}catch{}}
  const i=data.items.find(i=>i.id===id);
  const retired=data.retired?.find(unit=>unit.id===id);
  if(retired)throw Error(productName(retired)+' er tatt ut av drift · '+reasons[retired.retiredReason]+'.');
  if(!i)throw Error('Ukjent etikett. Kontroller ID-en.');
  if(page==='retire-scan'){itemOrigin=page;return showItem(id);}
  if(page==='count'){
    const result=await api('count-scan',{id:countSession.id,item:id});
    if(!countSession.seen.includes(id))countSession.seen.push(id);
    screen.querySelector('#countReport').innerHTML=countingReport(countSession,[...data.items,...data.retired],button);
    status.textContent=productName(i)+(result.already?' · allerede telt':' · registrert i tellingen');return;
  }
  const request={id:i.id,revision:i.revision,job:jobId};
  if(page==='out'&&scanProduct){
    if(scanUnit&&i.id!==scanUnit)throw Error('Skann etiketten til eksemplaret du valgte.');
    if(i.product!==scanProduct)throw Error('Etiketten tilhører et annet produkt. Skann produktet du valgte.');
    request.pickLine=scanProduct;
  }
  let route='move',action=page==='scan-job'?'scan':page==='out'?'qr-out':page;
  if(page==='scan-job'&&i.job&&i.job!==jobId&&['assigned','out'].includes(i.state)){
    if(data.jobs.find(job=>job.id===jobId)?.closed)throw Error('Oppdraget er avsluttet.');
    if(!await stockDialog('Flytt møbel',productName(i)+' står på «'+(jobName(i.job)||'et annet oppdrag')+'» med status «'+states[i.state]+'». Flytt hit til «'+jobName(jobId)+'»?')){
      status.textContent='Møbelet ble ikke flyttet.';
      return;
    }
    route='transfer';
    request.fromJob=i.job;
  }
  let result;
  try{
    result=await api(route,{...request,action});
  }catch(error){
    if(error.confirmationRequired!=='recent-job-return')throw error;
    if(!await stockDialog('Returner møbel',productName(i)+' ('+i.id+') ble registrert på «'+jobName(request.job)+'» i løpet av de siste 24 timene. Vil du ta enheten av oppdraget og returnere den til lager?')){
      status.textContent=productName(i)+' står fortsatt på «'+jobName(request.job)+'».';
      return;
    }
    result=await api(route,{...request,action,confirmRecentReturn:true});
  }
  if(request.pickLine){
    await load();await loadJobReturns();go('job');playScanTone(false);
    status.textContent=productName(i)+' er plukket.';
    return;
  }
  const scanningJob=data.jobs.find(j=>j.id===request.job);
  if(scanningJob?.reservation&&(scanningJob.returnedCount||result.state==='ready')){
    await load();await loadJobReturns();
  }else Object.assign(i,result,{revision:i.revision+1});
  rows=stockRows(data);
  refreshScannerItems();
  const resultLabel=result.movement==='pick-undone'?historyLabels[result.movement]:route==='transfer'?'flyttet hit':({assigned:'lagt til på oppdraget',out:'lagt til på oppdraget',ready:'tilbake på lager',check:'retur registrert, venter på lagergodkjenning'}[result.state]||states[result.state]);
  const count=data.items.filter(unit=>unit.product===i.product&&unit.job===request.job&&unit.state==='out').length;
  status.innerHTML='<span class="scan-identity">'+itemPhoto(i)+'<span><strong>'+escape(productName(i))+'</strong><br>'
    +escape(resultLabel)+' · '+escape(i.id)+'<br><strong>'+count+' skannet ut på oppdraget</strong></span></span>'
    +'<span class="actions">'
    +(result.state==='ready'?button('Marker som skadet','report-damage',i.id):'')
    +(result.state==='check'?button('Åpne returkontroll','job',jobId):'')+'</span>';
  playScanTone(result.state==='ready'||result.state==='check');
}
async function camera(){
  if(['in','out','scan-job'].includes(page))enableScanAudio();
  stopCamera();const session=scanSession,video=screen.querySelector('video');
  const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
  if(session!==scanSession){media.getTracks().forEach(t=>t.stop());return;}
  stream=media;video.srcObject=media;video.hidden=false;await video.play();
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
  let previous='',absentSince=0;
  async function frame(){
    if(session!==scanSession)return;
    try{
      if(video.readyState>=2&&!working&&!stylistMenu.querySelector("details[open]")){
        canvas.width=Math.min(video.videoWidth,720);canvas.height=Math.round(video.videoHeight*canvas.width/video.videoWidth);
        ctx.drawImage(video,0,0,canvas.width,canvas.height);
        const img=ctx.getImageData(0,0,canvas.width,canvas.height),code=window.jsQR(img.data,img.width,img.height)?.data;
        if(code){
          absentSince=0;
          if(code!==previous){previous=code;await run(()=>scan(code));}
        }else{
          absentSince||=Date.now();
          if(Date.now()-absentSince>=1500)previous='';
        }
      }
    }finally{if(session===scanSession)setTimeout(frame,180);}
  }
  frame();
}
const adminPages=['jobs','stock','queue','stock-exceptions','archive','usage','staff'];
function adminPageFromUrl(){
 const next=new URL(location.href).searchParams.get('tab');
 return adminPages.includes(next)?next:'jobs';
}
let pendingAdminPage=null;
function openAdminPage(next, record=true){
  if(working){pendingAdminPage={next,record};return;}
  return run(async()=>{
    if(next==='queue'){queueMode='waiting';queueSearch='';await load();}
    if(next==='stock-exceptions')exceptions=await api('stock-exceptions');
    if(next==='usage')await loadUsage();
    if(record&&page!==next){
      const url=new URL(location.href);
      for(const key of ['item','produkt','labelsFor','job'])url.searchParams.delete(key);
      if(next==='jobs')url.searchParams.delete('tab');else url.searchParams.set('tab',next);
      window.history.pushState({styling:true,page:next},'',url);
    }
    go(next);
  });
}
function stockDialog(title,description,{word='',note=false,action='Bekreft',thanks=false,manual=false}={}){
  const dialog=document.createElement('dialog');
  dialog.className='stock-confirmation';
  dialog.setAttribute('aria-labelledby','stock-confirm-title');
  dialog.innerHTML='<form method="dialog"><h2 id="stock-confirm-title">'+escape(title)+'</h2><p>'+escape(description)+'</p>'
    +(word?'<label>Skriv '+escape(word)+' for å bekrefte<input autofocus autocomplete="off" autocapitalize="characters"></label>':note?'<label>Skadebeskrivelse<textarea autofocus required maxlength="500"></textarea></label>':'')
    +(manual?'<label class="return-thanks"><input type="checkbox" name="manualReturn"> Jeg bekrefter at alle varer og tilvalg er returnert, også de uten QR-skanning.</label>':'')
    +(thanks?'<label class="return-thanks"><input type="checkbox" name="thanks" checked> Send takke-e-post til kunden</label>':'')
    +'<div class="actions"><button type="button" class="button button-outline" '+(!word&&!note?'autofocus':'')+'>Avbryt</button>'
    +'<button type="submit" class="button dark">'+escape(action)+'</button></div></form>';
  const input=dialog.querySelector('input,textarea'),ok=dialog.querySelector('[type=submit]');
  if(thanks){
    const boxes=dialog.querySelector('form').elements;
    const update=()=>{
      const onlyJob=manual&&!boxes.manualReturn.checked;
      boxes.thanks.disabled=onlyJob;
      boxes.thanks.parentElement.hidden=onlyJob;
      ok.textContent=onlyJob?'Avslutt kun oppdraget':boxes.thanks.checked?'Avslutt og send e-post':'Avslutt uten e-post';
    };
    dialog.onchange=update;
    update();
  }else if(input){const validate=()=>{ok.disabled=word?input.value!==word:!input.value.trim();};input.oninput=validate;validate();}
  dialog.querySelector('[type=button]').onclick=()=>dialog.close();
  dialog.querySelector('form').onsubmit=e=>{e.preventDefault();if(!ok.disabled)dialog.close('confirmed');};
  document.body.append(dialog);
  dialog.showModal();
  return new Promise(resolve=>dialog.addEventListener('close',()=>{
    const result=dialog.returnValue==='confirmed'&&(thanks?{sendThanks:dialog.querySelector('[name=thanks]:checked:enabled')!==null,manualReturn:manual&&input.checked}:note?input.value.trim():true);
    dialog.remove();resolve(result);
  },{once:true}));
}
function confirmStockAction(word,title,description){return stockDialog(title,description,{word});}
async function run(fn){
  if(working)return;working=true;
  try{await fn();}catch(e){
    if(e.status===401){stopCamera();data=null;render();}
    if(e.status===409){await load();refreshScannerItems();if(page==='job'&&data.jobs.some(job=>job.id===jobId))await loadJobReturns();if(!['in','out','scan-job'].includes(page))render();}
    status.textContent=e.name==='NotAllowedError'?'Kameratilgang mangler. Tillat kamera eller skriv inn etikett-ID.':e.message;
  }finally{
    working=false;
    const pending=pendingAdminPage;
    pendingAdminPage=null;
    if(pending&&isAdminView())await openAdminPage(pending.next,pending.record);
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-action]');if(!b)return;
  if(isAdminView()&&(nav.contains(b)||b.dataset.action==='stock-exceptions'||b.dataset.action==='queue')){openAdminPage(b.dataset.action);return;}
  run(async()=>{
    const action=b.dataset.action,value=b.dataset.value;
    if(action==='bedding-pick'||action==='bedding-undo'){
      const line=data.jobs.find(j=>j.id===jobId)?.reservation?.find(l=>l.id===value);
      if(line?.manualPicked===undefined)return;
      await api('bedding-pick',{job:jobId,product:value,expected:line.manualPicked,delta:action==='bedding-pick'?1:-1});
      await load();
      if(page==='job')render();else refreshScannerItems();
      return;
    }
    if(action==='unit-scan'){
      const unit=data.items.find(i=>i.id===value);
      if(!unit)return;
      scanUnit=unit.id;scanProduct=unit.product;return openScanner('out');
    }
    if(action==='line-scan'){scanUnit='';scanProduct=value;return openScanner('out');}
    if(action==='available-manual'){
      const job=data.jobs.find(j=>j.id===jobId);
      const line=reservationProgress(job,data.items).find(l=>l.id===value);
      if(!line)return;
      await api('pick-available',{job:jobId,product:value,expected:line.picked});
      await load();await loadJobReturns();render();
      status.textContent=(data.products.find(p=>p.id===value)?.name||value)+' er plukket.';return;
    }
    if(action==='line-manual'){
      const unit=data.items.find(i=>i.id===value);
      if(!unit)return;
      await api('move',{id:unit.id,revision:unit.revision,job:jobId,action:'qr-out',manualProduct:unit.product,pickLine:unit.product});
      await load();await loadJobReturns();render();status.textContent=productName(unit)+' er plukket.';return;
    }
    if(action==='manual-pick'){manualSearch='';await load();return go('manual-pick');}
    if(action==='manual-out'||action==='manual-in'){
      const unit=data.items.find(i=>i.id===value);
      if(!unit)return;
      const returning=action==='manual-in';
      if(!await stockDialog('Registrer møbel',(returning?'Registrer retur av 1 ':'Registrer 1 ')+productName(unit)+(returning?' fra «':' på «')+jobName(jobId)+'»?'))return;
      await api('move',{id:unit.id,revision:unit.revision,job:jobId,action:returning?'in':'qr-out',manualProduct:unit.product});
      await load();render();
      status.textContent=productName(unit)+(returning?' er tilbake på lager.':' er registrert på oppdraget.');
      return;
    }
    if(action==='counts'){sessions=await api('counts');return go('counts');}
    if(action==='transition'){await load();return go('transition');}
    if(action==='open-count'){await load();countSession=await api('count/'+value);return go('count');}
    if(action==='count-close'){
      if(!await stockDialog('Avslutt telling','Avslutt tellingen og lagre avvikene? Beholdningen endres ikke.'))return;
      await api('count-close',{id:countSession.id});countSession=await api('count/'+countSession.id);return go('count');
    }
    if(action==='delete-job'&&isAdminView()&&page==='job'&&jobId===value){
      if(!await stockDialog('Slett oppdrag','Slett oppdraget «'+jobName(value)+'»? Dette kan ikke angres.'))return;
      await api('delete-job',{id:value});
      await load();
      go('jobs');
      status.textContent='Oppdraget er slettet.';
      return;
    }
    if(action==='reset-filters'){Object.assign(activeFilter(),page==='jobs'?jobDefaults:defaults);render();return;}
    if(action==='view'){activeFilter().view=value;refreshResults();return;}
    if(action==='product'){
      if(page==='stock'||page==='pick'){source=page;window.history.replaceState({styling:true,page,jobId},'');window.history.pushState({styling:true,page:'product',productId:value,source,jobId},'');}
      productId=value;return go('product');
    }
    if(action==='return-all'&&page==='job'){
      const units=[...data.items.filter(i=>i.job===jobId),...pendingReturns()].map(({id,revision})=>({id,revision}));
      if(!await stockDialog('Sjekk ut alle fra oppdraget','Bekreft at alle '+units.length+' eksemplarer er tilbake på lager. Registrer eventuelle skader og tap først.',{action:'Sjekk ut alle'}))return;
      const {count}=await api('return-all',{job:jobId,units});
      await load();await loadJobReturns();go('job');status.textContent=count+' eksemplarer er tilbake på lager.';return;
    }
    if(action==='transfer-all'&&page==='job')return go('transfer-all');
    if(action==='unassign'&&page==='job'){
      await move(data.items.find(i=>i.id===value),'unassign',jobId);
      await loadJobReturns();return go('job');
    }
    if(action==='report-damage'){
      const unit=data.items.find(unit=>unit.id===value);
      const note=await stockDialog('Meld skade',productName(unit),{note:true,action:'Registrer skade'});
      if(!note)return;
      await api('review-returns',{id:jobId,units:[{id:value,revision:unit.revision,note:note.trim()}]});
      await load();
      if(page==='job'){await loadJobReturns();render();}
      status.textContent=productName(unit)+' · skaden er registrert og møbelet er holdt tilbake.';
      return;
    }
    if(action==='start-job-scan')return openScanner(value);
    if(action==='camera'){if(!navigator.mediaDevices?.getUserMedia)throw Error('Bruk etikett-ID eller åpne siden med HTTPS for kamera.');return camera();}
    if(action==='queue-select-all'||action==='queue-clear'){
      if(action==='queue-clear')queue.clear();
      else for(const box of screen.querySelectorAll('[data-queue-product]:not([hidden]) [data-unit]'))queue.add(box.dataset.unit);
      saveQueue();if(queueMode==='selected')render();else updateQueue();return;
    }
    if(action==='queue-mode'){
      queueMode=value;queueSearch='';return go('queue');
    }
    if(action==='label-selection'){
      for(const box of screen.querySelectorAll('[data-product-label]')){
        box.checked=value==='all'||(value==='waiting'&&box.hasAttribute('data-waiting'));
      }
      updateProductLabelCount();return;
    }
    if(action==='queue-product'){
      const ids=[...screen.querySelectorAll('[data-product-label]:checked')].map(box=>box.value);
      if(!ids.length)return;
      await api('label-reprint',{ids});
      await load();
      queueMode='selected';queueSearch='';
      for(const id of activeLabelIds(ids))queue.add(id);
      saveQueue();
      return go('queue');
    }
    if(action==='label-requeue'){
      const unit=data.items.find(i=>i.id===value);
      await api('label-reprint',{id:unit.id});
      await load();queue.add(value);saveQueue();render();
      status.textContent='Etiketten er lagt i utskriftskøen.';return;
    }
    if(action==='confirm-printed'){
      if(!await stockDialog('Bekreft utskrift','Er alle '+labels.length+' etikettene i denne utskriften skrevet ut?'))return;
      await api('labels-printed',{ids:labels});await load();
      for(const id of labels)queue.delete(id);
      queueMode='waiting';queueSearch='';saveQueue();go('queue');
      status.textContent=labels.length+' etiketter bekreftet utskrevet.';return;
    }
    if(action==='queue'||action==='extend-queue'){
      if(action==='extend-queue'){
        if(reprintId)await api('label-reprint',{id:reprintId});
        queueSearch='';
      }
      queueMode='waiting';
      await load();
      if(action==='extend-queue'){for(const id of activeLabelIds(labels))queue.add(id);}
      saveQueue();
      return go('queue');
    }
    if(action==='queue-preview'){
      await load();
      if(!queue.size){go('queue');return;}
      labels=orderedLabelGroups().flatMap(p=>p.items.filter(i=>queue.has(i.id)).map(i=>i.id));
      return go(labels.length?'labels':'queue');
    }
    if(action==='print')return window.print();
    if(action==='item'){itemOrigin=page;return showItem(value);}
    if(action==='split'){
      const unit=data.items.find(i=>i.id===value);
      const roles=fixedSofaParts(unit.product);
      if(roles){
        if(!await stockDialog('Lag én etikett per modul','Den eksisterende QR-koden blir venstre endemodul. Sofaen får '+roles.length+' etiketter og leies fortsatt som ett sett.'))return;
      }else if(!await stockDialog('Del grunnsofa','Del grunnsofaen i to? Den eksisterende etiketten blir venstre endemodul. Høyre ende får en ny etikett.'))return;
      labels=(await api('split',{id:value,revision:unit.revision})).ids;await load();return go('labels');
    }
    if(action==='label'){reprintId=value;labels=[value];return go('labels');}
    if(action==='job'){
      jobId=value;await load();
      await loadJobReturns();
    }
    if(action==='hold'&&!await confirmStockAction('HOLD','Hold tilbake',productName(item())+' ('+itemId+'). Eksemplaret blir utilgjengelig for utleie.'))return;
    if(['ready','hold','return'].includes(action)){await move(item(),action==='return'?'in':action,item().job);return showItem(itemId);}
    if(action==='disable'){if(!await stockDialog('Deaktiver tilgang','Deaktiver tilgangen for '+value+'?'))return;await api('disable',{email:value});await load();inviteUrl='';return go('staff');}
    if(action==='resend-invite')return sendStylistInvite(value);
    if(action==='logout'){await api('logout',{});data=null;return go('home');}
    go(action);
  });
});
screen.onsubmit=e=>{
  e.preventDefault();const form=e.target,fields=Object.fromEntries(new FormData(form));
  run(async()=>{
    switch(form.dataset.form){
      case 'link-rental':await api('link-rental',{job:jobId,rental:fields.rental});await load();go('job');break;
      case 'count-start':{
        const {id}=await api('count-start',{category:fields.category});countSession=await api('count/'+id);go('count');break;
      }
      case 'item-deviation':{
        const unit=item();
        await api('item-deviation',{id:unit.id,job:unit.job,revision:unit.revision,kind:fields.kind,note:fields.note.trim()});
        jobId=unit.job;await load();await loadJobReturns();go('job');status.textContent='Avviket er registrert. Eksemplaret er holdt tilbake.';break;
      }
      case 'retire':{
        const unit=item(),reason=fields.reason;
        if(!unit||!Object.hasOwn(reasons,reason))return;
        if(!await confirmStockAction('UT','Ta ut av drift',productName(unit)+' ('+unit.id+') tas ut av drift som '+reasons[reason].toLowerCase()+'. '+(unit.job?'Enheten fjernes fra '+jobName(unit.job)+'. ':'')+'Beholdningen oppdateres og etiketten sperres.'))return;
        await api('retire',{id:unit.id,revision:unit.revision,reason});await load();await showItem(unit.id);break;
      }
      case 'claim':await api('claim',{invitation,password:fields.password});invitation=null;window.history.replaceState(null,'',location.pathname+location.search);render();status.textContent='Kontoen er aktiv. Logg inn med e-post og passord.';break;
      case 'login':await api('login',fields);await load();if(itemId)await showItem(itemId);else go(landingPage());break;
      case 'job':jobId=(await api('jobs',fields)).id;await load();await loadJobReturns();go('job');break;
      case 'draft':selectedProduct=(await api('draft',fields)).id;await load();go('register');status.textContent='Produktutkastet er valgt. Angi antall eksemplarer.';break;
      case 'register':labels=(await api('items',{product:fields.product,count:Number(fields.count)})).ids;await load();go('labels');break;
      case 'correct-unused':{
        const restore=form.dataset.restore==='true';
        const {count}=await api('correct-unused',{product:productId,count:Number(fields.count),expected:Number(form.dataset.expected),restore});
        await load();go('product');
        status.textContent=count+(restore?' etiketter gjenopprettet.':' etiketter trukket tilbake.');
        break;
      }
      case 'scan':if(['in','out','scan-job'].includes(page))enableScanAudio();await scan(fields.id);form.reset();break;
      case 'transfer-all':{
        const count=Number(form.dataset.count),outCount=Number(form.dataset.outCount);
        const create=fields.destination==='new';
        const address=create?fields.address.trim():jobName(fields.destination);
        if(!address)throw Error('Velg oppdraget eller oppgi den nye adressen.');
        if(!await stockDialog('Flytt møbler','Flytt '+count+' møbler fra «'+jobName(jobId)+'» til «'+address+'»?'))return;
        const result=await api('transfer-all',{fromJob:jobId,count,outCount,...(create?{address}:{job:fields.destination})});
        jobId=result.job;
        await load();await loadJobReturns();go('job');
        status.textContent=result.count+' møbler flyttet til '+jobName(jobId)+'.';
        break;
      }
      case 'close-job':{
        const job=data.jobs.find(j=>j.id===jobId);
        const linked=job?.reservation;
        const progress=jobReturns.enquiry?.progress;
        const thanks=!!linked&&isAdminView()&&!!progress?.canConfirm;
        const manual=thanks&&progress.needsManual;
        const message=!linked?'Avslutt dette oppdraget? Det stenges for nye utsjekkinger.':
          !thanks?'Leiesaken må behandles under Henvendelser. Ingen e-post sendes når oppdraget avsluttes.':
          manual?'Det mangler skanninger. Bekreft hele returen hvis alt er tilbake. Uten bekreftelse avsluttes bare oppdraget, og leiesaken forblir åpen uten e-post.':
          'Er alle varer og tilvalg returnert? Returen bekreftes, reservasjonen frigjøres og leiesaken avsluttes.';
        const decision=await stockDialog('Avslutt oppdrag',message,{thanks,manual});
        if(!decision)return;
        const result=await api('close-job',{id:jobId,note:fields.note||'',rentalRevision:job?.rentalRevision,sendThanks:decision.sendThanks===true,manualReturn:decision.manualReturn===true});
        await load();
        if(isAdminView()){await loadJobReturns();go('job');}
        else{jobId='';go('jobs');}
        status.textContent=result.rentalReturn==='queued'?'Retur bekreftet. Leiesaken er avsluttet og takke-eposten er lagt i sendekø.':
          result.rentalReturn==='completed'?'Retur bekreftet. Leiesaken er avsluttet uten takke-e-post.':
          result.rentalReturn==='manual'?'Oppdraget er avsluttet. Retur må behandles manuelt under Henvendelser. Ingen e-post er sendt.':'Oppdraget er avsluttet.';
        break;
      }
      case 'checkout':await move(item(),source==='pick'&&itemOrigin==='product'?'assign':!itemOrigin&&paramsFromQr()?'qr-out':'out',fields.job);await showItem(itemId);break;
      case 'invite':{
        const email=fields.email.trim().toLowerCase();
        const replace=data.staff.some(s=>s.email===email&&s.active&&s.registered);
        if(replace&&!await stockDialog('Erstatt invitasjon','Erstatt eksisterende tilgang med en ny invitasjon?'))return;
        await sendStylistInvite(email,replace);
        break;
      }
    }
  });
};
window.addEventListener('popstate',e=>{
  if(!data)return;
  if(isAdminView()&&(!e.state?.styling||adminPages.includes(e.state.page))){
    const url=new URL(location.href);
    if(!e.state?.styling&&['item','produkt','labelsFor','job'].some(key=>url.searchParams.has(key))){location.reload();return;}
    openAdminPage(e.state?.page||adminPageFromUrl(),false);return;
  }
  if(!e.state?.styling)return;
  jobId=e.state.jobId||jobId;productId=e.state.productId||productId;source=e.state.source||source;
  if(e.state.page==='job')return run(async()=>{await load();await loadJobReturns();go('job');});
  go(e.state.page);
});
if(invitation)render();else await run(async()=>{await load();const product=new URLSearchParams(location.search).get('labelsFor');if(itemId)await showItem(itemId);else if(product){labels=data.items.filter(i=>i.product===product&&pendingLabel(i)&&!i.labelPrinted).map(i=>i.id);if(labels.length)go('labels');else go('stock');}else if(isAdminView()&&new URLSearchParams(location.search).has('produkt')){
  productId=new URLSearchParams(location.search).get('produkt');
  if(rows.some(row=>row.id===productId))go('product');
  else {go('stock');status.textContent='Produktet finnes ikke i lageroversikten.';}
}else if(isAdminView()){
  const requestedJob=new URLSearchParams(location.search).get('job');
  if(requestedJob){
    if(!data.jobs.some(j=>j.id===requestedJob)){go('archive');status.textContent='Oppdraget finnes ikke lenger.';return;}
    jobId=requestedJob;await loadJobReturns();go('job');return;
  }
  const next=adminPageFromUrl();
  if(next==='stock-exceptions')exceptions=await api('stock-exceptions');
    if(next==='usage')await loadUsage();
  go(next);
}else go(landingPage());});
