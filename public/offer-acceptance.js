let choiceGroups=[];
function selectedChoices(){
 return choiceGroups.map(group=>group.rows.find(row=>row.input.checked)?.option.index??null);
}
const money=n=>Number.isFinite(n)?n.toLocaleString('nb-NO',{maximumFractionDigits:2})+' kr':'Avklares';
function renderPrice(review,chosen=[],fixed=false){
 const prices=document.getElementById('priceReview');
 prices.replaceChildren();
 function row(name,amount){
  const line=document.createElement('div'),title=document.createElement('span'),value=document.createElement('strong');
  title.textContent=name;value.textContent=amount;line.append(title,value);prices.append(line);
 }
 if(review.rental!=null){
  if(review.items.length)row(chosen.length?'Øvrige produkter':'Leie',money(review.rental));
  if(review.transport)row('Transport',money(review.transport));
  if(review.discount)row('Rabatt',money(-review.discount));
 }else if(chosen.length&&!fixed)row('Pakke før valg',money(review.total));
 for(const option of chosen){
  if(option)row(option.index===-1?'Varen utelatt':option.name,fixed?(option.index===-1?'Uendret pris':'Inkludert'):money(option.amount));
 }
 const complete=chosen.every(Boolean);
 const cents=chosen.reduce((sum,c)=>sum+Math.round((c?.amount||0)*100),Math.round(review.total*100));
 row(review.label,complete&&review.total!=null?money(cents/100):review.display);
}
function renderReview(review){
 const section=document.getElementById('rentalReview');
 if(!review){
  if(section.contains?.(host)){
   form.before(host,document.getElementById('termsAttachment'));
   section.hidden=true;
  }
  return;
 }
 section.hidden=false;
 const items=document.getElementById('itemReview'),list=items.querySelector('ul');
 items.hidden=!review.items.length;
 items.querySelector('summary').textContent='Se produktene i bestillingen ('+review.items.length+' varelinje'+(review.items.length===1?'':'r')+')';
 list.replaceChildren();
 for(const item of review.items){
  const li=document.createElement('li');li.textContent=item.quantity+' × '+item.name;list.append(li);
 }
 document.getElementById('deliveryReview').textContent=review.delivery;
 document.getElementById('fullReview').append(host);
 document.getElementById('reviewTerms').append(document.getElementById('termsAttachment'));
 renderPrice(review);
}
function renderChoices(data,review){
 const box=document.getElementById('offerChoices');
 if(!data){choiceGroups=[];box.hidden=true;return;}
 box.replaceChildren();
 const heading=document.createElement('h2');
 heading.textContent=data.sets.length===1?'Velg alternativ':'Velg ett alternativ per varelinje';
 box.append(heading);
 const summary=document.createElement('p');
 summary.setAttribute('aria-live','polite');
 function update(){
  const chosen=choiceGroups.map(g=>g.rows.find(row=>row.input.checked)?.option);
  const complete=chosen.every(Boolean);
  if(review){
   renderPrice(review,chosen,data.fixed);
   summary.hidden=complete;
   summary.textContent='Totalprisen oppdateres når du velger.';
   document.getElementById('agree').checked=false;
   return;
  }
  const cents=chosen.reduce((n,c)=>n+Math.round((c?.amount||0)*100),Math.round(data.base*100));
  summary.textContent=complete?data.label+' · '+(cents/100).toLocaleString('nb-NO',{maximumFractionDigits:2})+' kr':'Velg ett alternativ for hver vare for å se totalsummen.';
  document.getElementById('agree').checked=false;
 }
 choiceGroups=data.sets.map((set,i)=>{
  const group=document.createElement('fieldset'),legend=document.createElement('legend');
  legend.textContent='I stedet for '+set.name+' ('+set.quantity+' stk.)';
  group.append(legend);
  const rows=set.options.map(option=>{
   const label=document.createElement('label'),input=document.createElement('input'),description=document.createElement('span');
   input.type='radio';input.name='choice-'+i;input.value=option.index;input.required=true;
   input.addEventListener('change',update);
   label.append(input);
   if(option.image){
    const img=document.createElement('img');
    img.src=option.image;img.alt='';label.append(img);
   }
   const name=document.createElement('strong');
   name.textContent=option.label||option.name;
   description.append(name);
   if(option.measurements){
    const size=document.createElement('small');size.textContent=option.measurements;description.append(size);
   }
   description.append(document.createTextNode(data.fixed?(option.index===-1?'Uendret pakkepris':'Inkludert i pakkeprisen'):option.amount.toLocaleString('nb-NO',{maximumFractionDigits:2})+' kr'));
   if(option.difference){
    const note=document.createElement('small');note.textContent=option.difference;description.append(note);
   }
   label.append(description);group.append(label);
   return {input,option};
  });
  box.append(group);
  return {rows};
 });
 box.append(summary);
 update();
}
let purchase=null;
const legacyToken=Date.now()<Date.UTC(2027,0,7)?new URLSearchParams(location.search).get('token'):null;
const token=new URLSearchParams((location.hash||'').slice(1)).get('token')||legacyToken;
if(location.search&&globalThis.history)history.replaceState(null,'',location.pathname+'#token='+encodeURIComponent(token||''));
const offerHeaders={Authorization:'Bearer '+(token||'')};
const status=document.getElementById('acceptanceStatus'),form=document.getElementById('acceptanceForm'),host=document.getElementById('offerDocument');
async function request(accept=false){const response=await fetch('/api/offer-acceptance',{method:accept?'POST':'GET',headers:accept?{'Content-Type':'application/json'}:offerHeaders,body:accept?JSON.stringify({token,choices:selectedChoices(),...(purchase?{paymentObligation:document.getElementById('agree').checked,termsHash:purchase.rentalTerms.sha256}:{}),agreement:document.getElementById('agree').checked===true,decision:document.getElementById('replyDecision').value,message:document.getElementById('replyMessage').value,pickupTime:document.getElementById('pickupTime')?.value||'',returnTime:document.getElementById('returnTime')?.value||'',earlyStartConsent:document.getElementById('earlyStartConsent').checked===true}):undefined,cache:'no-store'});const value=await response.json();if(!response.ok)throw Error(value.error||'Kunne ikke åpne tilbudet.');return value;}
async function downloadTerms(event){
 event.preventDefault();
 try{
  const response=await fetch('/api/offer-terms',{headers:offerHeaders,cache:'no-store'});
  if(!response.ok)throw Error('Kunne ikke hente vilkårene.');
  const href=URL.createObjectURL(await response.blob()),link=document.createElement('a');
  link.href=href;link.download=purchase?'Kjopsvilkar.pdf':'Leiebetingelser.pdf';document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(href),60000);
 }catch(error){status.textContent=error.message;}
}
function show(value){
 renderReview(value.summary);
 renderChoices(value.choiceForm,value.summary);
 if(value.purchase){
  purchase=value;
  document.querySelector('h1').textContent='Ditt kjøpstilbud';
  document.getElementById('termsDownload').textContent='Last ned kjøpsvilkår og angrerettskjema (PDF)';
  const label=document.getElementById('agreementLabel');
  label.lastChild.textContent=' Jeg godtar kjøpsvilkårene og forplikter meg til å betale totalbeløpet.';
  label.nextElementSibling.textContent='Du mottar en ordrebekreftelse på e-post etter godkjenning.';
  let summary=document.getElementById('purchaseSummary');
  if(!summary){summary=document.createElement('p');summary.id='purchaseSummary';label.before(summary);}
  summary.textContent=value.items.join(' · ')+' — Totalt inkl. mva. og frakt: '+value.total.toLocaleString('nb-NO',{minimumFractionDigits:2})+' kr';
 }
 const early=document.getElementById('earlyStartConsent');early.dataset.required=String(value.earlyStart?.required===true);document.getElementById('earlyStartText').textContent=value.earlyStart?.text||'';document.getElementById('termsAttachment').hidden=!value.rentalTerms;if(value.rentalTerms){document.getElementById('termsDownload').href='#';document.getElementById('termsDownload').onclick=downloadTerms;document.getElementById('termsVersion').textContent='Versjon '+value.rentalTerms.version;}showSlots(value.slots||[]);{const parsed=new DOMParser().parseFromString(value.html,'text/html');(host.shadowRoot||host.attachShadow({mode:'open'})).replaceChildren(parsed.body);host.hidden=false;}form.hidden=!!value.readOnly||!!value.response||value.accepted;updateJumpVisibility();status.textContent=value.response==='change'?'Endringsønsket er sendt til oss. Tilbudet er ikke akseptert. Vi følger opp med et oppdatert tilbud.':value.response==='decline'?'Tilbudet er avslått, og vi har fått beskjed.':value.accepted?'Takk! Aksepten din er registrert, og vi har fått beskjed. Vi følger opp med ordrebekreftelse.':value.readOnly?'Dette er en lesekopi. Kontakt oss hvis du ønsker et nytt tilbud.':value.summary?[value.summary.start,value.summary.end].filter(Boolean).map(d=>d.split('-').reverse().join('.')).join(' – '):'Se gjennom tilbudet og velg om du vil akseptere, avslå eller be om endring.';}
try{show(await request());}catch(error){status.textContent=error.message;}
form.addEventListener('submit',async event=>{event.preventDefault();if(!form.reportValidity())return;const button=form.querySelector('button');button.disabled=true;try{show(await request(true));status.scrollIntoView({block:'center'});}catch(error){status.textContent=error.message;try{const fresh=await request();showSlots(fresh.slots||[]);}catch{}status.scrollIntoView({block:'center'});button.disabled=false;}});

function showSlots(slots){
 const container=document.getElementById('timeSlots');
 const previous=Object.fromEntries([...container.querySelectorAll('select')].map(s=>[s.id,s.value]));
 container.replaceChildren();
 for(const slot of slots){
  const label=document.createElement('label');
  label.className='time-choice';
  const date=new Date(slot.date+'T00:00:00Z').toLocaleDateString('nb-NO',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
  label.textContent=(slot.field==='pickupTime'?'Uthenting':'Retur')+' – '+date;
  const select=document.createElement('select');
  select.id=slot.field;
  select.required=true;
  select.append(new Option(slot.times.length?'Velg ledig tidspunkt':'Ingen ledige tider – kontakt oss',''));
  for(const time of slot.times)select.append(new Option(time,time));
  if(slot.times.includes(previous[slot.field]))select.value=previous[slot.field];
  label.append(select);
  container.append(label);
 }
 if(slots.length){
  const note=document.createElement('p');
  note.textContent=(slots.length===1?'Tiden reserveres':'Tidene reserveres')+' når du aksepterer tilbudet.';
  container.append(note);
 }
 updateReply();
}

function updateReply(){const accept=document.getElementById('replyDecision').value==='accept',early=document.getElementById('earlyStartConsent');document.getElementById('offerChoices').hidden=!choiceGroups.length;
 for(const group of choiceGroups)for(const row of group.rows)row.input.disabled=!accept;
 if(purchase){document.getElementById('purchaseSummary').hidden=!accept;document.getElementById('agreementLabel').nextElementSibling.hidden=!accept;}early.required=accept&&early.dataset.required==='true';document.getElementById('earlyStartLabel').hidden=!early.required;document.getElementById('agreementLabel').hidden=!accept;document.getElementById('agree').required=accept;document.getElementById('timeSlots').hidden=!accept;for(const select of document.querySelectorAll('#timeSlots select'))select.required=accept;document.getElementById('replyMessage').required=document.getElementById('replyDecision').value==='change';form.querySelector('button').textContent=accept?purchase?'Godkjenn og bestill med betalingsplikt':'Bekreft aksept av tilbudet':document.getElementById('replyDecision').value==='change'?'Send endringsønske':'Avslå tilbud';}
document.getElementById('replyDecision').addEventListener('change',updateReply);

document.getElementById('replyJump').addEventListener('click',event=>{event.preventDefault();form.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});if(event.detail===0)form.focus({preventScroll:true});});

function updateJumpVisibility(){const rect=form.getBoundingClientRect(),visible=rect.top<innerHeight-80&&rect.bottom>0;document.getElementById('replyJump').hidden=form.hidden||(matchMedia('(max-width:600px)').matches&&scrollY<96)||visible;}
let jumpFrame=false;
function queueJumpUpdate(){if(jumpFrame)return;jumpFrame=true;requestAnimationFrame(()=>{jumpFrame=false;updateJumpVisibility();});}
addEventListener('scroll',queueJumpUpdate,{passive:true});
addEventListener('resize',queueJumpUpdate);
if('IntersectionObserver' in window)new IntersectionObserver(queueJumpUpdate).observe(form);
updateJumpVisibility();
