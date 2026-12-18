import {receiptPriceDisplay} from './receipt-price-display.js';
import {enquiryAcquisition,enquiryCopy} from './enquiry-copy.js?v=launch20261024';
import {receiptEntries,receiptFacts,deliveryReceiptLine,receiptGroupLabel} from './receipt-layout.js?v=transportreceipt20261122';
import {acceptedEnquiryTerms} from './enquiry-terms.js?v=launch20261024';
import {newsletterConsentText} from './newsletter-consent.js';
const submissions=new WeakMap();
export async function submitEnquiry(form,{attachment,kind,basket,customRequest=false,requestType='',language='',lines,businessChoices={},packageGroups=[],cartLinks={},purchaseSofas=[],rentalSofas=[],deliveryToken='',discountCode=''}){
 const fields=Object.fromEntries(new FormData(form)),payload={kind,name:fields.name||'',email:fields.email||'',terms:acceptedEnquiryTerms(fields),website:fields.website||'',basket,purchaseSofas,rentalSofas,customRequest,businessChoices,packageGroups,cartLinks,details:{phone:fields.phone||'',company:fields.company||'',address:fields.address||'',deliveryAddress:fields.deliveryAddress||'',pickupAddress:fields.pickupAddress||'',notes:fields.notes||'',occasion:fields.occasion||'',delivery:fields.delivery||fields.shipping||'',start:fields.start||'',end:fields.end||'',deliveryDate:fields.deliveryDate||'',pickupDate:fields.pickupDate||'',stylist:fields.stylist||'',stylingNotes:fields.stylingNotes||'',customRequest:fields.customRequest||'',deliveryToken,discountCode}};
 if(document.documentElement?.lang==='en')payload.language='en';
 if(fields.newsletterConsent==='yes')payload.newsletterConsent=true;
 if(requestType==='proposal'){payload.requestType='proposal';if(language==='en'){payload.language='en';payload.details.guests=fields.guests||'';}payload.details.period=fields.period||'';payload.details.place=fields.place||'';payload.details.budget=fields.budget||'';}
 const signature=JSON.stringify({...payload,attachmentDigest:attachment?.digest,details:{...payload.details,deliveryToken:''}}).replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z/g,'[tidspunkt]');
 let record=submissions.get(form);if(!record||record.signature!==signature){const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(signature)))].map(b=>b.toString(16).padStart(2,'0')).join('');let saved;try{saved=JSON.parse(sessionStorage.getItem('konsept-enquiry-'+kind)||'null');}catch{}record={signature,id:saved?.digest===digest?saved.id:crypto.randomUUID(),payload};try{sessionStorage.setItem('konsept-enquiry-'+kind,JSON.stringify({digest,id:record.id}));}catch{}submissions.set(form,record);}
 if(record.result)return record.result;
 if(record.busy)throw Error('Forespørselen sendes allerede. Vent på bekreftelsen.');
 record.busy=true;
 try{
  let result;
  const json=JSON.stringify({...record.payload,id:record.id});
  const headers={'Content-Type':'application/json','Accept':'application/json'};
  let body=json;
  if(attachment){
   const prefix=new TextEncoder().encode(json);
   headers['Content-Type']='application/octet-stream';
   headers['X-Proposal-Length']=String(prefix.length);
   body=new Blob([prefix,attachment.blob]);
  }
  for(let attempt=0;attempt<2;attempt++){
   const response=await fetch(attachment?'/api/proposal-upload':'/api/submissions',{method:'POST',headers,body,signal:AbortSignal.timeout(25000)});
   if(attachment&&[413,415,422,429].includes(response.status)&&document.documentElement.lang==='en')
    throw Error(response.status===429?'Too many requests. Please try again later or remove the attachment.':'Unable to read this attachment. Choose another file or remove it.');
   const text=await response.text();
   try{result=JSON.parse(text);}catch{
    // A hosting restart/proxy can return HTML or no body. Reuse the same id,
    // so a registered request is recovered without sending duplicate mail.
    if(attempt===0&&(response.ok||[502,503,504].includes(response.status)))continue;
    throw Error('Serveren ga ikke en gyldig bekreftelse (HTTP '+response.status+'). Kurven er beholdt. Prøv igjen; samme referanse brukes for å unngå dobbel innsending. Referanse: '+record.id);
   }
   if(!response.ok||!result?.ok)throw Error(result?.error||'Sendingen kunne ikke bekreftes. Kontakt post@konseptuell.no med referanse '+record.id+'.');
   break;
  }
  record.result=result;return result;
 }catch(error){if(error.name==='TimeoutError'||error.name==='AbortError')throw Error('Sendingen tok for lang tid. Opplysningene og valgene dine er beholdt. Prøv igjen; samme referanse brukes for å unngå dobbel innsending. Referanse: '+record.id);if(error instanceof TypeError)throw Error('Vi fikk ikke kontakt med serveren. Opplysningene og valgene dine er beholdt. Sjekk nettforbindelsen og prøv igjen. Referanse: '+record.id);throw error;}finally{record.busy=false;}
}
for(const form of document.querySelectorAll('#requestForm, #saleRequestForm')){
 const trap=document.createElement('input');trap.type='text';trap.name='website';trap.tabIndex=-1;trap.autocomplete='off';trap.hidden=true;trap.setAttribute('aria-hidden','true');form.append(trap);
 const notice=form.querySelector('.demo-info')||[...form.querySelectorAll('p')].find(p=>p.textContent.includes('Prototypen laster ned'));
 if(notice)notice.textContent='Du får en mottaksbekreftelse på e-post når forespørselen er registrert. Vi svarer normalt innen én virkedag. Vi følger opp med en avklaring før endelig bekreftelse og betalingslenke. Innsendingen er uforpliktende.';
 const button=form.querySelector('[type="submit"], #saleExport');if(button)button.textContent=form.id==='requestForm'?'Send leieforespørsel ↗':'Send kjøpsforespørsel ↗';
}

const newsletterForms=document.querySelectorAll('#requestForm, #saleRequestForm, #proposalForm');
for(const form of newsletterForms){
 const button=form.querySelector('[type="submit"], #saleExport');
 if(!button)continue;
 const notice=document.createElement('p');
 notice.className='enquiry-privacy-notice';
 const link=document.createElement('a');
 link.href='/kundeinfo.html#personvern';
 link.textContent='Les personvernerklæringen vår.';
 link.style.textDecoration='underline';
 notice.append('Vi bruker opplysningene dine til å svare på og følge opp forespørselen din. ',link);
 const terms=form.querySelectorAll('#rentalTermsLabel, #purchaseTermsLabel, a[href="/kundeinfo.html#kjopsvilkar"]');
 const lastTerms=terms[terms.length-1];
 if(lastTerms)(lastTerms.closest('p')||lastTerms).after(notice);
 else button.before(notice);
}
if(newsletterForms.length)fetch('/api/submissions',{cache:'no-store'}).then(response=>response.ok?response.json():null).then(settings=>{
 if(!settings?.newsletterEnabled)return;
 for(const form of newsletterForms){
  const notice=form.querySelector('.enquiry-privacy-notice');
  if(!notice)continue;
  const label=document.createElement('label');
  const input=document.createElement('input');
  input.type='checkbox';input.name='newsletterConsent';input.value='yes';
  const copy=document.createElement('span');
  copy.textContent=newsletterConsentText;
  label.append(input,copy);
  if(form.querySelector('#rentalTermsLabel, #purchaseTermsLabel, a[href="/kundeinfo.html#kjopsvilkar"]')){
   label.className='check-label customer-acceptance';
  }else{
   label.style.cssText='display:flex;align-items:flex-start;gap:10px;margin:12px 0;font-weight:400';
   input.style.cssText='width:auto;min-height:0;margin-top:0.3em;flex:none';
  }
  notice.after(label);
 }
}).catch(()=>{});

// The server has persisted the enquiry before this screen replaces the form.
export function showEnquiryConfirmation({reference,kind,email,receipt}){
 const copy=enquiryCopy(enquiryAcquisition({kind,acquisition:receipt?.acquisition}));
 const main=document.createElement('main');
 main.style.cssText='max-width:720px;margin:clamp(24px,8vw,80px) auto;padding:24px;box-sizing:border-box;overflow-wrap:anywhere';
 const logo=document.createElement('a');logo.href='/';logo.textContent='KONSEPTUELL';logo.style.cssText='font-family:Georgia,serif;font-size:28px;color:inherit;text-decoration:none';main.append(logo);
 const label=document.createElement('p');label.className='eyebrow';label.style.marginTop='48px';label.textContent='FORESPØRSEL MOTTATT';main.append(label);
 const heading=document.createElement('h1');heading.textContent='Takk for forespørselen din!';heading.style.cssText='font-size:clamp(30px,6vw,48px);line-height:1.15;outline:none';main.append(heading);
 const add=(text)=>{const p=document.createElement('p');p.textContent=text;p.style.lineHeight='1.7';main.append(p);};
 add('Din '+copy.noun+' er sendt inn og registrert.');
 add('Referanse: '+reference);
 const info=document.createElement('div');info.style.cssText='background:#ecefe5;padding:20px;margin:24px 0;line-height:1.7';info.textContent='En kopi av forespørselen sendes til '+email+'. Sjekk gjerne søppelpost hvis du ikke finner e-posten. Vi svarer normalt innen én virkedag.';main.append(info);
 if(receipt)main.append(enquiryReceipt(receipt));
 const next=document.createElement('h2');next.textContent='Hva skjer videre?';main.append(next);
 add('Vi sjekker tilgjengelighet og kommer tilbake med en avklaring. Når vi har avklart at vi kan levere, sender vi en egen bekreftelse med leveringsinformasjon og betalingslenke til Vipps.');
 add('Forespørselen er uforpliktende. Varene og leveringstidspunktet er foreløpig ikke bekreftet. Du skal ikke betale noe nå.');
 add('Handlekurven er tømt. Har du spørsmål, kan du svare på e-postbekreftelsen og oppgi referansen.');
 const link=document.createElement('a');link.className='button dark';link.href=kind==='purchase'?'/kjop.html':'/utvalg.html?bruk=alle#utvalg';link.textContent='Tilbake til produktene';main.append(link);
 document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
 document.body.style.cssText='margin:0;overflow:auto;position:static;width:auto;height:auto';document.documentElement.style.overflow='auto';
 document.body.className='enquiry-confirmation-page';document.body.replaceChildren(main);document.title='Forespørsel mottatt · Konseptuell';heading.tabIndex=-1;heading.focus();window.scrollTo(0,0);requestAnimationFrame(()=>window.scrollTo(0,0));
}

// Render only the server-confirmed snapshot, using textContent for customer content.
export function enquiryReceipt(receipt){
 const section=document.createElement('section');section.style.cssText='margin:28px 0;min-width:0';
 const node=(tag,text,parent=section)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;};
 const {money,basis,totalLabel,vatNote}=receiptPriceDisplay(receipt);
 node('h2','Dette har du sendt inn');
 const period=receipt.facts?.find(([label])=>label==='Ønsket leieperiode')?.[1];
 if(period){const box=node('div','');box.style.cssText='background:#ecefe5;padding:16px;margin:16px 0;border-left:3px solid #414b38';node('small','ØNSKET LEIEPERIODE',box);node('strong',period.replace(/(\d{4})-(\d{2})-(\d{2})/g,'$3.$2.$1').replace(/ til /g,' – '),box).style.cssText='display:block;margin-top:6px';}
 const entries=receiptEntries(receipt.lines||[]);const transport=deliveryReceiptLine(receipt.delivery);if(transport)entries.push({type:'line',line:transport});
 for(const entry of entries){if(entry.type==='group'){node('h3',receiptGroupLabel(entry.group));if(entry.group.type==='sofa'&&entry.group.description)node('small',entry.group.description);continue;}if(entry.type==='subtotal'){node('p','Delsum '+entry.group.name+': '+(entry.total===null?'Avklares':money(entry.total))).style.fontWeight='bold';continue;}const line=entry.line;const row=node('div','');row.style.cssText='display:flex;gap:14px;padding:16px 0;border-bottom:1px solid #d9dbcf;align-items:flex-start;min-width:0';if(line.addonFor?.length)row.style.cssText+=';padding:8px 0;gap:14px;font-size:13px';
 if(typeof line.image==='string'&&/^\/(assets|media)\//.test(line.image)&&!line.image.includes('..')){const img=document.createElement('img');img.src=line.image;img.alt=line.name;img.width=line.addonFor?.length?24:56;img.height=img.width;img.style.cssText='width:'+img.width+'px;height:'+img.height+'px;flex-shrink:0;object-fit:contain;background:transparent';const imageBox=document.createElement('span');imageBox.style.cssText='display:flex;justify-content:center;width:56px;min-width:56px';if(line.addonFor?.length)imageBox.style.alignSelf='center';imageBox.append(img);row.append(imageBox);}
 const copy=node('div','',row);copy.style.cssText='flex:1;min-width:0;overflow-wrap:anywhere';node('strong',(line.addonFor?.length?'+ ':'')+line.name,copy).style.cssText='display:block;'+(line.addonFor?.length?'font-size:13px;font-weight:500':'');node('div',(line.transport?'':line.quantity+' stk. · ')+basis(line),copy).style.cssText='font-size:13px;line-height:1.6';if(line.contents?.length)node('small',line.contents.join('; '),copy);node('div',line.total===null?(line.unpricedLabel||'Pris på forespørsel'):money(line.total),copy).style.marginTop='6px';}
 if(receipt.discount)node('p','Rabatt ('+receipt.discount.code+'): −'+money(receipt.discount.discount));
 node('strong',receipt.total===null?'Samlet pris avklares i tilbudet.':totalLabel+': '+money(receipt.total)).style.cssText='display:block;margin:20px 0 8px';
 node('small',vatNote).style.cssText='display:block;margin-bottom:24px';
 for(const [label,value] of [...receiptFacts(receipt.facts).filter(([label])=>label!=='Ønsket leieperiode'),['Leveringsmåte',receipt.delivery?.label],[receipt.acquisition==='proposal'?'Adresse':'Fakturaadresse',receipt.address],['Din kommentar',receipt.comment]])if(value){const p=node('p','');node('strong',label,p);node('span',value,p).style.cssText='display:block;white-space:pre-line;line-height:1.7';}
 return section;
}
