let purchase=null;
const legacyToken=Date.now()<Date.UTC(2027,0,7)?new URLSearchParams(location.search).get('token'):null;
const token=new URLSearchParams((location.hash||'').slice(1)).get('token')||legacyToken;
if(location.search&&globalThis.history)history.replaceState(null,'',location.pathname+'#token='+encodeURIComponent(token||''));
const offerHeaders={Authorization:'Bearer '+(token||'')};
const status=document.getElementById('acceptanceStatus'),form=document.getElementById('acceptanceForm'),host=document.getElementById('offerDocument');
async function request(accept=false){const response=await fetch('/api/offer-acceptance',{method:accept?'POST':'GET',headers:accept?{'Content-Type':'application/json'}:offerHeaders,body:accept?JSON.stringify({token,...(purchase?{paymentObligation:document.getElementById('agree').checked,termsHash:purchase.rentalTerms.sha256}:{}),agreement:document.getElementById('agree').checked===true,decision:document.getElementById('replyDecision').value,message:document.getElementById('replyMessage').value,pickupTime:document.getElementById('pickupTime')?.value||'',returnTime:document.getElementById('returnTime')?.value||'',earlyStartConsent:document.getElementById('earlyStartConsent').checked===true}):undefined,cache:'no-store'});const value=await response.json();if(!response.ok)throw Error(value.error||'Kunne ikke åpne tilbudet.');return value;}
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
 const early=document.getElementById('earlyStartConsent');early.dataset.required=String(value.earlyStart?.required===true);document.getElementById('earlyStartText').textContent=value.earlyStart?.text||'';document.getElementById('termsAttachment').hidden=!value.rentalTerms;if(value.rentalTerms){document.getElementById('termsDownload').href='#';document.getElementById('termsDownload').onclick=downloadTerms;document.getElementById('termsVersion').textContent='Versjon '+value.rentalTerms.version;}showSlots(value.slots||[]);{const parsed=new DOMParser().parseFromString(value.html,'text/html');(host.shadowRoot||host.attachShadow({mode:'open'})).replaceChildren(parsed.body);host.hidden=false;}form.hidden=!!value.readOnly||!!value.response||value.accepted;updateJumpVisibility();status.textContent=value.response==='change'?'Endringsønsket er sendt til oss. Tilbudet er ikke akseptert. Vi følger opp med et oppdatert tilbud.':value.response==='decline'?'Tilbudet er avslått, og vi har fått beskjed.':value.accepted?'Takk! Aksepten din er registrert, og vi har fått beskjed. Vi følger opp med ordrebekreftelse.':value.readOnly?'Dette er en lesekopi. Kontakt oss hvis du ønsker et nytt tilbud.':'Se gjennom tilbudet og velg om du vil akseptere, avslå eller be om endring.';}
try{show(await request());}catch(error){status.textContent=error.message;}
form.addEventListener('submit',async event=>{event.preventDefault();if(!form.reportValidity())return;const button=form.querySelector('button');button.disabled=true;try{show(await request(true));status.scrollIntoView({block:'center'});}catch(error){status.textContent=error.message;try{const fresh=await request();showSlots(fresh.slots||[]);}catch{}status.scrollIntoView({block:'center'});button.disabled=false;}});

function showSlots(slots){const container=document.getElementById('timeSlots');const previous=Object.fromEntries([...container.querySelectorAll('select')].map(s=>[s.id,s.value]));container.replaceChildren();for(const slot of slots){const label=document.createElement('label');label.className='time-choice';label.textContent=slot.label+' · '+slot.date.split('-').reverse().join('.');const select=document.createElement('select');select.id=slot.field;select.required=true;select.append(new Option(slot.times.length?'Velg ledig tidspunkt':'Ingen ledige tider – kontakt oss',''));for(const time of slot.times)select.append(new Option(time,time));if(slot.times.includes(previous[slot.field]))select.value=previous[slot.field];label.append(select);container.append(label);}if(slots.length){const note=document.createElement('p');note.textContent='Hverdager 08.00–15.45 på Segelckes vei 15, 2010 Strømmen. Tidene reserveres når du bekrefter aksepten. Opptatte tider vises ikke.';container.append(note);}updateReply();}

function updateReply(){const accept=document.getElementById('replyDecision').value==='accept',early=document.getElementById('earlyStartConsent');if(purchase){document.getElementById('purchaseSummary').hidden=!accept;document.getElementById('agreementLabel').nextElementSibling.hidden=!accept;}early.required=accept&&early.dataset.required==='true';document.getElementById('earlyStartLabel').hidden=!early.required;document.getElementById('agreementLabel').hidden=!accept;document.getElementById('agree').required=accept;document.getElementById('timeSlots').hidden=!accept;for(const select of document.querySelectorAll('#timeSlots select'))select.required=accept;document.getElementById('replyMessage').required=document.getElementById('replyDecision').value==='change';form.querySelector('button').textContent=accept?purchase?'Godkjenn og bestill med betalingsplikt':'Bekreft aksept av tilbudet':document.getElementById('replyDecision').value==='change'?'Send endringsønske':'Avslå tilbud';}
document.getElementById('replyDecision').addEventListener('change',updateReply);

document.getElementById('replyJump').addEventListener('click',event=>{event.preventDefault();form.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});if(event.detail===0)form.focus({preventScroll:true});});

function updateJumpVisibility(){const rect=form.getBoundingClientRect(),visible=rect.top<innerHeight-80&&rect.bottom>0;document.getElementById('replyJump').hidden=form.hidden||(matchMedia('(max-width:600px)').matches&&scrollY<96)||visible;}
let jumpFrame=false;
function queueJumpUpdate(){if(jumpFrame)return;jumpFrame=true;requestAnimationFrame(()=>{jumpFrame=false;updateJumpVisibility();});}
addEventListener('scroll',queueJumpUpdate,{passive:true});
addEventListener('resize',queueJumpUpdate);
if('IntersectionObserver' in window)new IntersectionObserver(queueJumpUpdate).observe(form);
updateJumpVisibility();
