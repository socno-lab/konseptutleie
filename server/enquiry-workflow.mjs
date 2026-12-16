import {editChoices,validateChoices,choiceButton,choiceBlock,selectionText} from './offer-choices.mjs';
import {hasChoices,choicePrices} from '../public/admin/choice-prices.js';
import {editProject,projectEmail} from './project-offer.mjs';
import {offerTransport} from './offer-transport.mjs';
import {productTable,productRow,offerFrame,heading,priceRow as formattedRow} from './offer-layout.mjs';
import {purchaseRecord,editPurchase,validatePurchase,purchaseEmail} from './purchase-workflow.mjs';
import {offerPriceMode,offerTotals} from '../public/admin/offer-prices.js';
import {receiptPriceDisplay} from '../public/receipt-price-display.js';
import {shortageReplacementPrice} from '../public/admin/replacement-price.js';
import {purposeForOccasion} from '../public/rental-scope-markup.js';
import {weekendRentalEnd} from '../public/weekend-rental.js';
import {invoiceReminderEmail} from './invoice-reminder.mjs';
import {parseAdminDate} from '../public/admin/date-fields.js';
import {enquiryLineTotal} from '../public/admin/enquiry-line-pricing.js';
import {rentalReturnEmail} from './rental-return-email.mjs';
import {offerFollowUpEmail} from './offer-follow-up.mjs';
import {rentalReminderEmail} from './rental-reminders.mjs';
import {osloToday} from '../public/admin/enquiries-model.js';
import {consentSummary} from './early-start-consent.mjs';
import {transportMode,transportModes,workflowTransport,customerVisits} from '../public/admin/transport-model.js';
import {pickupSlots} from './pickup-schedule.mjs';
import {defaultTransportDates} from '../public/admin/transport-dates.js';
import {workflowCopy,choiceIntro,isLegacyGeneratedOfferIntro} from '../public/admin/offer-copy.js';
export {workflowCopy} from '../public/admin/offer-copy.js';
import {createHash} from 'node:crypto';
import {rentalDayCount,parseDateOnly} from '../public/rental-dates.js';
import {demand} from '../public/catalog-model.js';
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const clean=(v,max=3000)=>typeof v==='string'?v.trim().slice(0,max):'';
const money=v=>Number.isFinite(v)&&v>=0&&v<=10000000?Math.round(v*100)/100:null;
export function workflowAddonLine(line,products=[]){
 const product=products.find(p=>p.id===line.id),addon=line.isAddon||line.addonFor?.length||product?.addonOnly||product?.requiredProductId||products.some(p=>p.relatedAddOns?.includes(line.id))||/^decor_/.test(line.id)||/^\/assets\/addon-/.test(line.image||'')||/sengeoppredning|dekorpakke|tekstilpakke/i.test(line.name||'');
 if(!addon)return line;
 const icon=/senge|oppredning|tekstil|pute|pledd/i.test(line.name)?'pillow':/dekor|blomst|vase/i.test(line.name)?'decor':'service';return {...line,isAddon:true,image:'/assets/addon-'+icon+'.png',...(line.image!=='/assets/addon-'+icon+'.png'?{imageSrc:undefined}:{})};
}
export const rentalWorkflowSource=s=>!s.documentType&&s.kind==='rental'&&[undefined,'rental','proposal'].includes(s.acquisition);
function submittedBusinessPrice(receipt){
 const display=receiptPriceDisplay(receipt);
 if(!display.business)return {};
 const price=Number.isFinite(receipt.total)?display.money(receipt.total)+' ekskl. mva.':'Avklares i tilbudet';
 return {submittedPrice:price};
}
export function workflowRecord(s){if(s.kind==='purchase'||s.acquisition==='purchase')return purchaseRecord(s);const period=s.facts?.find(f=>f[0]==='Ønsket leieperiode')?.[1]?.split(' til ')||[];return {...submittedBusinessPrice(s),id:s.id,email:s.email,receivedAt:s.receivedAt,revision:1,status:'new',kind:s.kind,...(s.acquisition==='proposal'?{requestType:'proposal'}:{}),customerType:s.company?'business':'consumer',purpose:purposeForOccasion(s.facts?.find(f=>f[0]==='Leieformål'||f[0]==='Anledning')?.[1]||''),start:period[0]||'',end:period[1]||'',...(s.delivery?.dates||defaultTransportDates(period[0],period[1])),deliveryMode:s.acquisition==='proposal'?'undecided':transportMode(s.delivery?.choice||s.delivery?.label),deliveryAddress:(s.delivery?.choice||s.delivery?.label)==='Henter og returnerer selv'?'':clean(s.delivery?.deliveryAddress||s.delivery?.pickupAddress||s.address,300),billingAddress:s.billingAddress||'',pickupAddress:s.delivery?.pickupAddress&&s.delivery?.deliveryAddress&&s.delivery.pickupAddress!==s.delivery.deliveryAddress?s.delivery.pickupAddress:'',pickupTime:'',returnTime:'',scope:/Boligfoto|Boligsalg/.test(s.facts?.find(f=>['Prisgrunnlag','Leieformål'].includes(f[0]))?.[1]||'')?'standard':'messe',intro:'',logistics:'',payment:'Faktura sendes på e-post i forbindelse med levering, med 7 dagers betalingsfrist.',transport:s.delivery?.total??null,discount:s.discount?.discount||0,reserved:false,requirements:[],history:[],lines:(s.lines||[]).filter(l=>l.id!=='custom').map((source,i)=>{const l=workflowAddonLine(source);return {key:String(i),id:l.id,name:l.name,image:/^decor_/.test(l.id)?'/assets/addon-decor.png':l.image||'',quantity:l.quantity,total:l.total,originalTotal:l.total,originalQuantity:l.quantity,originalId:l.id,originalName:l.name,review:'pending',...(l.isAddon?{isAddon:true}:{})};})};}
export function editWorkflow(current,input,products){if(current.kind==='purchase')return editPurchase(current,input,products);
 if(['cancelled','completed'].includes(current.status))fail('Henvendelsen er avsluttet.',409);const next={...current};
 for(const k of ['start','end']){const value=parseAdminDate(clean(input[k]??current[k],20));if(value===null)fail('Kontroller datoene.');next[k]=value;}
 if(['accepted','confirmed'].includes(current.status)&&!rentalDayCount(next.start,next.end))fail('Velg Leie fra og Leie til før du lagrer.');
 const defaults=defaultTransportDates(next.start,next.end);for(const k of ['deliveryDate','pickupDate']){const value=parseAdminDate(clean(input[k]??current[k],20));if(value===null)fail('Kontroller datoene.');next[k]=value||defaults[k];}
 for(const k of ['start','end','deliveryDate','pickupDate'])if(next[k]&&parseDateOnly(next[k])===null)fail('Kontroller datoene.');
 if(next.start&&next.end&&(!rentalDayCount(next.start,next.end)||rentalDayCount(next.start,next.end)>365))fail('Leieperioden må være 1–365 dager.');
 if(!['standard','messe'].includes(input.scope))fail('Velg prisgrunnlag.');next.scope=input.scope;
 for(const k of ['intro','confirmationIntro','logistics','payment','changeReason'])next[k]=clean(input[k]);next.transport=money(input.transport);next.discount=money(input.discount)||0;
 next.deliveryMode=input.deliveryMode??current.deliveryMode??'delivery';if(!transportModes.some(([mode])=>mode===next.deliveryMode))fail('Velg leveringsmåte.');next.deliveryAddress=next.deliveryMode==='pickup'?'':clean(input.deliveryAddress??current.deliveryAddress,300);next.pickupAddress=next.deliveryMode==='delivery'?clean(input.pickupAddress??current.pickupAddress,300):'';for(const key of ['pickupTime','returnTime']){next[key]=clean(input[key]??current[key],5);if(next[key]&&!pickupSlots.includes(next[key]))fail('Velg tid mellom 08.00 og 15.45.');}for(const key of ['pickupTime','returnTime'])if(!customerVisits(next).some(v=>v.field===key))next[key]='';if(next.deliveryMode==='pickup')next.transport=0;
 if(!Array.isArray(input.lines)||(!input.lines.length&&!['new','waiting'].includes(current.status))||input.lines.length>150)fail('Velg produkter.');
 next.lines=input.lines.map(l=>{let previous=current.lines.find(x=>x.key===l.key);const p=products.find(p=>p.id===l.id&&p.active&&!p.deletedAt);if(!previous&&p&&/^new-[a-z0-9-]{1,60}$/.test(l.key||''))previous={key:l.key,id:'',originalId:p.id,originalName:p.name};if(!p||!previous||!Number.isInteger(l.quantity)||l.quantity<1||l.quantity>99||!['pending','ok','missing','alternative'].includes(l.review))fail('Kontroller produktlinjene.');
 const changed=p.id!==previous.id||l.quantity!==previous.quantity||next.start!==current.start||next.end!==current.end||next.scope!==current.scope||weekendRentalEnd({...next,mode:next.deliveryMode})!==weekendRentalEnd({...current,mode:current.deliveryMode});
 const manual=offerPriceMode(next)==='excl'&&l.priceEdited===true;
 if(manual&&l.total!=null&&money(l.total)===null)fail('Kontroller linjesummen.');
 const calculate=(changed&&!manual)||l.total==null;const calculated=calculate?enquiryLineTotal(p,{...next,quantity:l.quantity},products):null;
 return workflowAddonLine({...previous,isAddon:previous.id===p.id?previous.isAddon:false,originalTotal:previous.originalTotal??(previous.id===previous.originalId?previous.total:null),originalQuantity:previous.originalQuantity??(previous.id===previous.originalId?previous.quantity:null),id:p.id,name:p.name,image:/^decor_/.test(p.id)?'/assets/addon-decor.png':p.image||'',quantity:l.quantity,review:p.id!==previous.originalId&&l.review==='missing'?'alternative':l.review,originalMissing:p.id!==previous.originalId&&(l.review==='missing'||(typeof l.originalMissing==='boolean'?l.originalMissing:previous.originalMissing===true||previous.review==='missing')),total:shortageReplacementPrice(next,{...l,originalMissing:p.id!==previous.originalId&&(l.review==='missing'||(typeof l.originalMissing==='boolean'?l.originalMissing:previous.originalMissing===true||previous.review==='missing'))},calculate?calculated:money(l.total))},products);});
 editChoices(next,input,products);
 if(current.project)editProject(next,input,products);
 if(new Set(next.lines.map(l=>l.key)).size!==next.lines.length)fail('Dupliserte produktlinjer.');if(isLegacyGeneratedOfferIntro(current,next.intro)||isLegacyGeneratedOfferIntro(next,next.intro))next.intro='';next.intro=choiceIntro(next);return next;
}
export function reservationRequirements(r,products){
 if(hasChoices(r))fail('Velg alternativ før reservasjon.');if(r.kind!=='rental')fail('Reservasjon gjelder leie.');if(!rentalDayCount(r.start,r.end)||rentalDayCount(r.start,r.end)>365||!rentalDayCount(r.deliveryDate,r.pickupDate)||r.deliveryDate>r.start||r.pickupDate<r.end)fail('Levering og henting må omslutte leieperioden.');
 const result={};for(const l of r.lines){const p=products.find(p=>p.id===l.id&&p.active&&!p.deletedAt&&p.rentalEnabled!==false);if(!p)fail('Produktet er ikke tilgjengelig.');for(const d of demand(p,l.quantity)){const item=products.find(p=>p.id===d.id);if(!item)fail('Pakkeinnhold mangler.');if(!item.isService)result[d.id]=(result[d.id]||0)+d.quantity;}}return Object.entries(result).map(([id,quantity])=>({id,quantity}));
}
export function reservedQuantity(records,id,start,end,exclude='',today=osloToday()){
 const events=new Map();for(const r of records){
 const plannedEnd=r.reservation?.end||r.pickupDate,heldEnd=r.status==='confirmed'&&plannedEnd<today?'9999-12-31':plannedEnd;
 if(!r.reserved||r.id===exclude||(r.reservation?.start||r.deliveryDate)>end||heldEnd<start)continue;
 const q=r.requirements?.find(x=>x.id===id)?.quantity||0;
 for(const [at,n]of [[Math.max(Date.parse(start),Date.parse(r.reservation?.start||r.deliveryDate)),q],[Math.min(Date.parse(end),Date.parse(heldEnd))+86400000,-q]])events.set(at,(events.get(at)||0)+n);
 }
 let used=0,peak=0;for(const [,q]of [...events].sort((a,b)=>a[0]-b[0])){used+=q;peak=Math.max(peak,used);}return peak;
}
export function checkReservation(r,products,records){const requirements=reservationRequirements(r,products);for(const d of requirements){const p=products.find(x=>x.id===d.id),free=Math.max(0,p.stock-p.unavailable-reservedQuantity(records,d.id,r.deliveryDate,r.pickupDate,r.id));if(d.quantity>free)fail(`${p.name}: ${free} ledige i perioden, ${d.quantity} ønsket.`,409);}return requirements;}
export function validateSend(r){
 if(hasChoices(r)){
  validateChoices(r);
  const lines=r.lines.map(l=>l.choices?.length?{...l,choices:undefined,review:'alternative',total:l.choices[0].total}:l);
  return validateSend({...r,lines});
 }
 if(r.project){
  if(r.deliveryMode==='undecided')fail('Velg leveringsmåte for prosjektet.');
  if(!(offerTotals(r,'excl').total>0))fail('Oppgi en positiv pakkepris.');
 }
 if(r.kind==='purchase')return validatePurchase(r);if(!r.lines?.length)fail('Legg til produkter før du sender tilbud.');if(r.deliveryMode&&r.deliveryMode!=='pickup'&&r.deliveryMode!=='undecided'&&!r.deliveryAddress)fail('Fyll inn leverings-/henteadresse før sending.');if(r.lines.some(l=>!['ok','alternative'].includes(l.review)||l.total===null)||r.transport===null)fail('Kontroller produktlinjene og fyll inn priser og transport før sending.');if(!rentalDayCount(r.start,r.end))fail('Velg leieperiode.');if(!rentalDayCount(r.deliveryDate,r.pickupDate)||r.deliveryDate>r.start||r.pickupDate<r.end)fail('Levering og henting må omslutte leieperioden.');if(r.discount>r.lines.reduce((s,l)=>s+l.total,0))fail('Rabatten er større enn leiesummen.');}
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kr=n=>n==null?'Avklares':new Intl.NumberFormat('nb-NO',{style:'currency',currency:'NOK'}).format(n);
const dt=s=>s?s.split('-').reverse().join('.'):'Ikke avtalt';
export function workflowEmail(s){if(s.workflow?.kind==='purchase')return purchaseEmail(s);
 if(s.documentType==='offer_follow_up')return offerFollowUpEmail(s);
 if(s.documentType==='invoice_reminder')return invoiceReminderEmail(s);
 if(s.documentType==='return')return rentalReturnEmail(s);
 if(s.documentType==='reminder')return rentalReminderEmail(s);
 if(s.documentType==='acceptance'&&s.channel==='customer'){const r=s.workflow,text=`Hei!\n\nVi har registrert din aksept av tilbudet.\n\n${consentSummary(r.earlyStartConsent)}\n\nDu mottar ordrebekreftelse når bestillingen og tilgjengeligheten er endelig bekreftet.\n\nReferanse: ${r.id}`;return {subject:'Bekreftelse på samtykke til tidlig oppstart · '+r.id,text,html:`<!doctype html><html lang="nb"><body style="margin:0;padding:20px 8px;font:14px/1.65 Arial,sans-serif;color:#50564b;background:#f4f2eb"><table role="presentation" style="max-width:680px;width:100%;margin:auto"><tr><td style="padding:0 0 20px;text-align:center"><img src="${e(s.logoSrc||'https://konseptuell.no/assets/konseptuell-leie-og-kjop-logo.png')}" width="320" alt="Konseptuell" style="width:320px;max-width:85%;height:auto"></td></tr><tr><td style="background:#fff;padding:28px 24px"><h1 style="font:700 26px/1.3 Arial,sans-serif;color:#30352b">Samtykke til tidlig oppstart</h1><p>${e(text).replace(/\n/g,'<br>')}</p></td></tr></table></body></html>`};}

 if(s.documentType==='offer_response'){const r=s.workflow,title=s.responseDecision==='decline'?'Tilbud avslått':'Kunden ber om endring',text=title+' · '+s.email+' · '+r.id+'\n\n'+(s.customerMessage||'Ingen melding.');return {subject:title+' · '+r.id,text,html:`<!doctype html><html lang="nb"><body><h1>${title}</h1><p>${e(text).replace(/\n/g,'<br>')}</p><a href="https://konseptuell.no/admin/enquiries.html?id=${encodeURIComponent(r.id)}">Åpne henvendelsen</a></body></html>`};}
 if(s.documentType==='acceptance'){const r=s.workflow,transport=workflowTransport(r),message=(r.selected?.length?'Kundens valg: '+selectionText(r)+'\n\n':'')+`Kunden ${s.email} har akseptert tilbudet for ${dt(r.start)}–${dt(r.end)}. Aksept registrert: ${r.acceptedAt}. ${transport.dateLine}. ${consentSummary(r.earlyStartConsent)} ${s.customerMessage?'Kundens melding: '+s.customerMessage+'. ':''}Åpne henvendelsen i admin for å sende ordrebekreftelse og eventuelt reservere varene.`;return {subject:`Tilbud akseptert · ${r.id}`,text:message,html:`<!doctype html><html lang="nb"><body><h1>Tilbud akseptert</h1><p>${e(message).replaceAll('\n','<br>')}</p><p><a href="https://konseptuell.no/admin/enquiries.html?id=${encodeURIComponent(r.id)}">Åpne henvendelsen</a></p></body></html>`};}

 if(s.workflow?.project&&['offer','confirmation'].includes(s.documentType))return projectEmail(s);
 const mode=s.priceMode==='excl'?'excl':'incl';
 const r=s.workflow,transport=workflowTransport(r),copy=workflowCopy(r,mode),confirmation=s.documentType==='confirmation',title=confirmation?(s.version>1?'Oppdatert ordrebekreftelse':'Ordrebekreftelse'):'Leietilbud';
 const deliverySection=offerTransport(s);
 if(confirmation)copy.intro=copy.confirmationIntro;
 const choices=hasChoices(r)?choicePrices(r):null,block=choiceBlock(r,s.choiceImages,s.onPage);
 if(choices)s={...s,lines:s.lines.filter((_,i)=>!r.lines[i].choices?.length)};
 const prices=choices?choices.base:offerTotals(r,mode);
 const totalLabel=choices?choices.display:kr(prices.total);
 const rentalLabel=choices?'Leie før valg av alternativer':'Leie av møbler og interiør';
 const alternatives=r.lines.filter(l=>l.originalId&&l.originalId!==l.id);
 const version=s.version>1?`Versjon ${s.version} – erstatter tidligere ${confirmation?'ordrebekreftelse':'tilbud'}.`:'';
 const reservation=confirmation?'Leien er bekreftet i henhold til denne oversikten.':'Produktene reserveres først når vi har mottatt din skriftlige bekreftelse på leien. Frem til dette tar vi forbehold om tilgjengelighet.';
 const closing=confirmation?'Ta gjerne kontakt dersom du har spørsmål om leien.':choices?'':alternatives.length?`Gi oss gjerne en tilbakemelding på om ${alternatives.length===1?'det alternative produktet':'alternativene'} passer, og om levering og henting på de oppgitte dagene fungerer for deg.`:'Gi oss gjerne en tilbakemelding på om tilbudet og de oppgitte datoene passer. Vi ser frem til å høre fra deg!';
 const acceptanceLink=s.documentType==='offer'&&s.acceptUrl?s.acceptUrl:null;
 const changes=confirmation?s.confirmationChanges:null;
 const automaticSummary=changes?.summary;
 const comment=automaticSummary!==undefined&&['Endret produkter','Endret produkter.'].includes(r.changeReason?.trim())?'':r.changeReason;
 const changeDescription=automaticSummary!==undefined?[automaticSummary,comment?'Kommentar: '+comment:''].filter(Boolean).join('\n\n'):r.changeReason;
 const removed=changes?.removalDisplay!=='rows'&&changes?.removed?.length?'Fjernet fra bestillingen: '+changes.removed.map(l=>`${l.name} (${l.quantity} stk.)`).join('; '):'';
 const unchangedRent=l=>s.documentType==='offer'&&l.originalId&&l.originalId!==l.id&&l.quantity>0&&l.originalQuantity===l.quantity&&Number.isFinite(l.originalTotal)&&l.originalTotal===l.total;
 const text=[`${title} ${dt(r.start)}–${dt(r.end)}`,version,changeDescription,removed,'Hei!',copy.intro,'Oversikt over produktene',...s.lines.map((l,i)=>`${l.name} · ${l.quantity} stk.${(changes?.rows?.[i]||[]).map(c=>' · '+c.label+(c.text?': '+c.text:'')).join('')}${!confirmation&&l.originalId&&l.originalId!==l.id?' · Erstatter '+l.originalName:''}${unchangedRent(l)?' · Uendret leiepris':''}`),...(changes?.removalDisplay==='rows'?(changes.removed||[]).map(l=>`${l.name} · ${l.quantity} stk. · Fjernet (inngår ikke i bestillingen)`):[]),block.text,'Prisoversikt',`${rentalLabel}: ${kr(prices.rental)}`,`Transport: ${kr(prices.transport)}`,`Rabatt: ${kr(prices.discount)}`,`${prices.label}: ${totalLabel}`,transport.heading,deliverySection.text,confirmation?consentSummary(r.earlyStartConsent):'','Reservasjon og betaling',reservation,copy.payment,closing,s.rentalTerms?'Vedlagt: Leiebetingelser · Versjon '+s.rentalTerms.version:'',acceptanceLink?(choices?choiceButton:'Aksepter tilbud')+': '+acceptanceLink:'','Med vennlig hilsen\nAndreas Bygdås\n922 46 713\npost@konseptuell.no\nkonseptuell.no',`Referanse: ${r.id}`].filter(Boolean).join('\n\n');
 const names=[...new Set(r.lines.flatMap(l=>[l.name,...(l.originalId&&l.originalId!==l.id?[l.originalName?.replace(/, natur$/i,'')]:[])]).filter(Boolean))].sort((a,b)=>b.length-a.length);
 const namesPattern=names.length?new RegExp(names.map(name=>e(name).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g'):null;
 const paragraph=v=>{if(!v)return '';let text=e(v).replace(/\n/g,'<br>');if(namesPattern)text=text.replace(namesPattern,t=>'<strong>'+t+'</strong>');return `<p style="margin:0 0 20px">${text.replace(/08.00–12.00|7 dagers betalingsfrist|hverdager/g,t=>'<strong>'+t+'</strong>')}</p>`;};

 const rows=s.lines.map((source,index)=>{
  const l=workflowAddonLine(source),decor=l.isAddon===true,image=l.image,src=l.imageSrc||'https://konseptuell.no'+image;
  const photo=image?`<img width="52" style="display:block;width:52px;height:auto;border:1px solid #e6e3db;border-radius:8px" src="${e(src)}" alt="${e(l.name)}">`:'';
  return productRow(photo,`<strong>${e(l.name)}</strong>${(changes?.rows?.[index]||[]).map(c=>`<br><span style="display:inline-block;background:#e8ede4;color:#526047;font-size:11px;padding:2px 7px;margin-top:5px">${e(c.label)}</span>${c.text?` <span style="font-size:12px;color:#6d7366">${e(c.text)}</span>`:''}`).join('')}${!confirmation&&l.originalId&&l.originalId!==l.id?`<br><span style="color:#6d7366">Erstatter ${e(l.originalName)}.</span>`:''}${unchangedRent(l)?'<br><strong style="color:#414b38;font-size:13px">Uendret leiepris</strong>':''}${decor?'':`<br><a style="color:#526047" href="https://konseptuell.no/leieprodukt.html?produkt=${encodeURIComponent(l.id)}&amp;bruk=${encodeURIComponent(r.purpose&&r.purpose!=='alle'&&((r.purpose==='boligsalg')===(r.scope==='standard'))?r.purpose:r.scope==='standard'?'boligsalg':'messe')}&amp;prisbruk=${r.scope==='standard'?'standard':'messe'}">Se produkt</a>`}`,`${l.quantity} stk.`);
 }).join('');
 const removedRows=changes?.removalDisplay==='rows'?(changes.removed||[]).map(source=>{
  const l=workflowAddonLine(source),src=l.imageSrc||(l.image?'https://konseptuell.no'+l.image:'');
  const photo=src?`<img width="52" style="display:block;width:52px;height:auto;opacity:.4;border:1px solid #e6e3db;border-radius:8px" src="${e(src)}" alt="${e(l.name)}">`:'';
  return productRow(photo,`<span style="text-decoration:line-through;color:#858078">${e(l.name)}</span><br><span style="display:inline-block;background:#f3e3df;color:#964f45;font-size:11px;padding:2px 7px;margin-top:5px">Fjernet</span>`,`<span style="text-decoration:line-through">${l.quantity} stk.</span>`,{removed:true});
 }).join(''):'';
 const priceRow=(label,value,total=false)=>formattedRow(label,kr(value),total);
 const html=offerFrame(s,r,`${title} ${dt(r.start)}–${dt(r.end)}</h1>${paragraph(version)}${changeDescription&&(confirmation||s.version>1)?heading('Endringer i bestillingen')+paragraph(changeDescription):''}${removed?heading('Fjernede varer')+paragraph(removed):''}${paragraph('Hei!')}${paragraph(copy.intro)}${heading('Oversikt over produktene')}${rows||removedRows?productTable(rows+removedRows):''}${block.html}${heading('Prisoversikt')}<table style="width:100%;border-collapse:collapse;background:#f6f4ed;border-radius:14px">${priceRow(rentalLabel,prices.rental)}${priceRow(transport.transportLabel,prices.transport)}${r.discount?priceRow('Rabatt',prices.discount):''}${formattedRow(prices.label,totalLabel,true)}</table>${heading(transport.heading)}${deliverySection.html}${confirmation?paragraph(consentSummary(r.earlyStartConsent)):''}${heading('Reservasjon og betaling')}${paragraph(reservation)}${paragraph(copy.payment)}${paragraph(closing)}${s.rentalTerms?paragraph('Vedlagt: Leiebetingelser (PDF) · Versjon '+s.rentalTerms.version):''}${acceptanceLink?`<p style="margin:24px 0"><a href="${e(acceptanceLink)}" style="display:inline-block;padding:14px 24px;background:#414b38;color:#fff;text-decoration:none">${choices?choiceButton:'Svar på tilbudet'}</a></p><p>Lenken gjelder denne tilbudsversjonen i 14 dager. ${choices?'Du kan også avslå eller be om endringer.':'På neste side kan du akseptere, avslå eller be om endringer.'}</p>`:choices&&s.preview?'<p style="display:inline-block;padding:14px 24px;background:#414b38;color:#fff">'+choiceButton+'</p>':''}`);
 return {subject:`${title} ${dt(r.start)}–${dt(r.end)} · Konseptuell · ${r.id}`,html,text};
}

export const documentDigest=r=>createHash('sha256').update(JSON.stringify({...r,history:[],revision:0,status:'',reserved:false,requirements:[],reservation:null,updatedAt:''})).digest('hex');

export function workflowClosedAt(r){
 if(!['cancelled','completed'].includes(r.status))return null;
 const at=Date.parse(r.status==='completed'?(r.returnedAt||r.closedAt||''):(r.closedAt||r.updatedAt||''));return Number.isFinite(at)?at:null;
}
export const workflowExpired=(r,now)=>{const closed=workflowClosedAt(r);return closed!==null&&now>=closed+30*86400000;};
