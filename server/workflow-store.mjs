import {resolveChoices,choiceForm} from './offer-choices.mjs';
import {hasChoices,choicePrices} from '../public/admin/choice-prices.js';
import {checkImages,projectImage} from './project-store.mjs';
import {closeReturnedJob,guardPendingMail,returnedRental,queueReturnThanks} from './return-completion.mjs';
import {queueSecret} from './security-controls.mjs';
import {purchaseSource,purchaseTerms,purchaseTotal} from './purchase-workflow.mjs';
import {offerTransport} from './offer-transport.mjs';
import {offerPriceMode} from '../public/admin/offer-prices.js';
import {reserveRental,pickedReservations} from './rental-picking.mjs';
import {warehouseItems} from './warehouse-documents.mjs';
import {invoiceReminderEvents} from './invoice-reminder.mjs';
import {confirmationChanges,confirmationBaseline} from './confirmation-changes.mjs';
import {canConfirmReturn} from '../public/admin/return-eligibility.js';
import {osloToday} from '../public/admin/enquiries-model.js';
import {earlyStartRequirement} from './early-start-consent.mjs';
import {rentalTermsSnapshot} from './rental-terms-pdf.mjs';
import {availableSlots,scheduleAppointments} from './pickup-schedule.mjs';
import {customerVisits} from '../public/admin/transport-model.js';
import {offerFollowUpEvents} from './offer-follow-up.mjs';
import {rentalReminderEvents} from './rental-reminders.mjs';
import {configureSiteSettings} from '../public/site-settings.js?v=produktvalg2';
import {randomUUID} from 'node:crypto';
import {documentDigest,workflowRecord,rentalWorkflowSource,editWorkflow,validateSend,workflowEmail,reservedQuantity,workflowExpired} from './enquiry-workflow.mjs';
import {issueOfferAccess,offerLink,tokenHash,day} from './offer-access.mjs';
function validateConfirmationTransport(r,all){if(r.deliveryMode&&r.deliveryMode!=='pickup'&&!r.deliveryAddress)fail('Fyll inn leverings-/henteadresse før ordrebekreftelse.',400);if(r.deliveryMode==='undecided')fail('Velg leveringsmåte før ordrebekreftelse.',400);return scheduleAppointments(r,all);}
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
export function workflowStore(init,pool,{today=osloToday,security}={}){
 async function sync(){await init();const source=new Map();const [rows]=await pool.execute('SELECT body FROM ku_enquiries');for(const row of rows){const s=JSON.parse(row.body);if(!rentalWorkflowSource(s)&&!purchaseSource(s))continue;const r=workflowRecord(s);source.set(r.id,r);await pool.execute('INSERT IGNORE INTO ku_workflow(id,body) VALUES (?,?)',[r.id,JSON.stringify(r)]);}return source;}
 async function records(){const source=await sync();const [rows]=await pool.execute('SELECT body FROM ku_workflow');return rows.map(row=>{const r=JSON.parse(row.body),original=source.get(r.id);if(original?.submittedPrice)r.submittedPrice=original.submittedPrice;if(!r.purpose&&original?.purpose)r.purpose=original.purpose;r.customerType=r.customerType||original?.customerType||'consumer';r.lines=r.lines.map(l=>{const old=original?.lines.find(x=>x.id===l.originalId&&x.key===l.key);return {...l,...(l.originalTotal==null&&old?.total!=null?{originalTotal:old.total,originalQuantity:old.quantity}:{})};});return r.deliveryMode?r:{...r,deliveryMode:original?.deliveryMode||'undecided',deliveryAddress:original?.deliveryAddress||'',pickupTime:r.pickupTime||'',returnTime:r.returnTime||''};});}
 return {
 workflowRecords:records,
 async outstandingReservations(products){return pickedReservations(pool,await records(),new Set(products.filter(p=>p.qrStock).map(p=>p.id)));},
 async recordWorkflowMailSent(id,now){await init();const c=await pool.getConnection();try{await c.beginTransaction();await c.execute('SELECT body FROM ku_catalog WHERE id=1 FOR UPDATE');const [rows]=await c.execute('SELECT body FROM ku_workflow FOR UPDATE');for(const row of rows){const r=JSON.parse(row.body),h=r.history.find(h=>h.id===id);if(h&&!h.sentAt){h.sentAt=new Date(now).toISOString();r.revision++;await c.execute('UPDATE ku_workflow SET body=? WHERE id=?',[JSON.stringify(r),r.id]);break;}}await c.commit();}catch(error){await c.rollback();throw error;}finally{c.release();}},
 async queueWorkflowReminders(now=Date.now()){
 await init();const c=await pool.getConnection();try{await c.beginTransaction();
 await c.execute('SELECT body FROM ku_catalog WHERE id=1 FOR UPDATE');
 const [rows]=await c.execute('SELECT body FROM ku_workflow FOR UPDATE');let queued=0;
 for(const row of rows){const r=JSON.parse(row.body),events=r.kind==='purchase'?[]:[...rentalReminderEvents(r,now),...invoiceReminderEvents(r,now),...offerFollowUpEvents(r,now)];let changed=false;
 for(const event of events){const previous=r.history.filter(h=>['reminder','invoice_reminder','offer_follow_up'].includes(h.type)&&h.document?.reminder?.key===event.key).at(-1);if(previous){if(event.offerId)continue;const [[job]]=await c.execute("SELECT status FROM ku_enquiry_mail WHERE submission_id=? AND channel=? FOR UPDATE",[previous.id,event.internal?'internal':'customer']);if(!job||!['cancelled','superseded'].includes(job.status))continue;}
 const id=randomUUID(),source=r.history.findLast(h=>h.type===(event.offerId?'offer':'confirmation')).document;
 const documentType=event.documentType||(event.internal?'invoice_reminder':'reminder');
 if(event.offerId)event.originalSubject=workflowEmail(source).subject;
 const snapshot={id,email:r.email,kind:'rental',documentType,receivedAt:new Date(now).toISOString(),workflow:event.offerId?{id:r.id}:{...source.workflow,history:[]},reminder:event,lines:[]};
 await c.execute('INSERT INTO ku_enquiries(id,fingerprint,body,created_at) VALUES (?,?,?,?)',[id,'workflow',JSON.stringify(snapshot),now]);
 await c.execute("INSERT INTO ku_enquiry_mail(submission_id,channel,next_at) VALUES (?,?,?)",[id,event.internal?'internal':'customer',now]);
 r.history.push({id,type:documentType,at:snapshot.receivedAt,document:snapshot});changed=true;queued++;
 }if(changed){r.revision++;await c.execute('UPDATE ku_workflow SET body=? WHERE id=?',[JSON.stringify(r),r.id]);}
 }await c.commit();return queued;
 }catch(error){await c.rollback();throw error;}finally{c.release();}
 },
 async claimWorkflowReminder(id,snapshot,now){
 await init();const c=await pool.getConnection();try{await c.beginTransaction();
 await c.execute('SELECT body FROM ku_catalog WHERE id=1 FOR UPDATE');
 const [rows]=await c.execute('SELECT body FROM ku_workflow FOR UPDATE');
 const r=rows.map(row=>JSON.parse(row.body)).find(r=>r.id===snapshot.workflow.id);
 const valid=r&&r.history.some(h=>h.id===id&&['reminder','invoice_reminder','offer_follow_up'].includes(h.type))&&[...rentalReminderEvents(r,now),...invoiceReminderEvents(r,now),...offerFollowUpEvents(r,now)].some(event=>event.key===snapshot.reminder.key&&(!event.internal||event.confirmationId===snapshot.reminder.confirmationId));
 if(!valid){await c.execute("UPDATE ku_enquiry_mail SET status='cancelled' WHERE submission_id=? AND status IN ('pending','failed','uncertain')",[id]);await c.commit();return false;}
 const [result]=await c.execute("UPDATE ku_enquiry_mail SET status='sending',attempts=attempts+1,lease_until=? WHERE submission_id=? AND channel=? AND status='pending' AND attempts<5 AND next_at<=?",[now+120000,id,snapshot.reminder.internal?'internal':'customer',now]);
 await c.commit();return result.affectedRows===1;
 }catch(error){await c.rollback();throw error;}finally{c.release();}
 },
 async queueRentalReturnTest(email){
 if(typeof email!=='string'||email.length>200||!/^([^\s<>,;:"\\@]+)@([a-z0-9.-]+)\.([a-z]{2,})$/i.test(email))fail('Oppgi en gyldig testadresse.',400);
 await init();const c=await pool.getConnection();try{await c.beginTransaction();const id=randomUUID(),snapshot={id,email,kind:'rental',documentType:'return',test:true,receivedAt:new Date().toISOString(),workflow:{id:'TEST – ingen kundeordre'},lines:[]};
 await c.execute('INSERT INTO ku_enquiries(id,fingerprint,body,created_at) VALUES (?,?,?,?)',[id,'workflow',JSON.stringify(snapshot),Date.now()]);await c.execute("INSERT INTO ku_enquiry_mail(submission_id,channel,next_at) VALUES (?,'customer',?)",[id,Date.now()]);await c.commit();return {reference:id};}catch(error){await c.rollback();throw error;}finally{c.release();}
 },
 async workflowSlots(dates,exclude){const all=await records();return Object.fromEntries(dates.map(date=>[date,availableSlots(all,date,exclude)]));},
 async pruneWorkflow(now){await init();const c=await pool.getConnection();try{await c.beginTransaction();
 await c.execute('SELECT body FROM ku_catalog WHERE id=1 FOR UPDATE');
 const [rows]=await c.execute('SELECT body FROM ku_workflow FOR UPDATE');
 for(const row of rows){const r=JSON.parse(row.body);if(!workflowExpired(r,now))continue;
 for(const id of new Set([r.id,...(r.history||[]).map(h=>h.id)])){
 await c.execute('DELETE FROM ku_enquiry_mail WHERE submission_id=?',[id]);
 await c.execute('DELETE FROM ku_enquiries WHERE id=?',[id]);
 await c.execute('DELETE FROM ku_submissions WHERE id=?',[id]);
 }
 await c.execute('DELETE FROM ku_workflow WHERE id=?',[r.id]);
 }await c.commit();}catch(error){await c.rollback();throw error;}finally{c.release();}},
 async workflowAvailability(products,start,end){const all=await this.outstandingReservations(products);return products.map(p=>({...p,unavailable:(p.unavailable||0)+reservedQuantity(all,p.id,start,end)}));},
 async changeWorkflow(id,input,action,products){const prior=(await records()).find(r=>r.id===id);const c=await pool.getConnection();try{await c.beginTransaction();
 // All reservations and catalog stock edits serialize on this row.
 const [[catalog]]=await c.execute('SELECT body FROM ku_catalog WHERE id=1 FOR UPDATE');products=JSON.parse(catalog.body);const [[site]]=await c.execute('SELECT body FROM ku_site_settings WHERE id=1');configureSiteSettings(JSON.parse(site.body));
 const [rows]=await c.execute('SELECT body FROM ku_workflow FOR UPDATE');const all=rows.map(r=>JSON.parse(r.body)),current=all.find(r=>r.id===id);if(!current)fail('Henvendelsen finnes ikke.',404);if(input.revision!==current.revision)fail('Henvendelsen er endret. Last inn på nytt.');
 if(prior)current.lines=current.lines.map(l=>({...l,...(l.originalTotal==null&&prior.lines.find(p=>p.key===l.key)?.originalTotal!=null?{originalTotal:prior.lines.find(p=>p.key===l.key).originalTotal,originalQuantity:prior.lines.find(p=>p.key===l.key).originalQuantity}:{})}));
 if(prior?.submittedPrice)current.submittedPrice=prior.submittedPrice;
 if(!current.purpose&&prior?.purpose)current.purpose=prior.purpose;
 current.customerType=current.customerType||prior?.customerType||'consumer';
 if(['confirmation','cancel','complete'].includes(action))await guardPendingMail(c,current,action);
 if(action==='complete'&&current.status==='completed'){await c.commit();return current;}
 const sale=current.kind==='purchase';
 if(sale){
  if(action==='complete'){
   if(current.status!=='confirmed'||input.sendThanks)fail('Bare bekreftede kjøp kan fullføres.');
   const closedAt=new Date().toISOString();
   const next={...current,status:'completed',closedAt,updatedAt:closedAt,revision:current.revision+1};
   await c.execute('UPDATE ku_workflow SET body=? WHERE id=?',[JSON.stringify(next),id]);
   await c.commit();return next;
  }
  if(!['offer','confirmation','save','cancel'].includes(action)||input.reserve)fail('Dette valget gjelder ikke kjøp.');
  if(['confirmed','completed','cancelled'].includes(current.status)||current.status==='accepted'&&action!=='confirmation')fail('Godkjente kjøp kan ikke endres her.');
  if(current.status==='offered'&&action==='save')fail('Send et oppdatert tilbud i stedet.');
  if(action==='confirmation'&&(!current.acceptedOfferId||!current.customerReply?.agreement?.paymentObligation))fail('Kunden må godkjenne kjøpet digitalt.');
 }
 if(action==='stop-follow-up'){
  if(current.status!=='offered'||!current.offerAcceptance?.offerId)fail('Det finnes ikke et åpent tilbud.');
  const next={...current,offerFollowUpStoppedFor:current.offerAcceptance.offerId,revision:current.revision+1,updatedAt:new Date().toISOString()};
  await c.execute('UPDATE ku_workflow SET body=? WHERE id=?',[JSON.stringify(next),id]);await c.commit();return next;
 }
 if(current.status==='completed')fail('Leieforholdet er avsluttet etter bekreftet retur.');
 if(action==='complete'&&current.status!=='confirmed')fail('Kun et ordrebekreftet leieforhold kan bekreftes returnert.');
 if(action==='complete'&&!canConfirmReturn(current,today()))fail('Retur kan ikke bekreftes før den bekreftede leieperioden har startet.');
 if(action==='complete'&&input.sendThanks===true&&input.previewDigest!==documentDigest(current))fail('Leieforholdet er endret. Åpne forhåndsvisningen på nytt.');
 let next=action==='complete'?returnedRental(current,input.sendThanks===true):action==='cancel'?{...current,status:'cancelled',appointments:[],closedAt:current.closedAt||new Date().toISOString(),reserved:false,requirements:[]}:action==='accept'?{...current}:editWorkflow(current,input,products);
 if(next.project&&['save','offer','confirmation','defer'].includes(action))await checkImages(c,next);
 if(action==='accept'&&hasChoices(next)){
  validateSend(next);
  next=resolveChoices(next,input.choices);
  next.manualSelection={lines:next.lines,selected:next.selected};
 }
 if(action==='accept'&&next.project)validateSend(next);
 if(action==='cancel'&&['new','waiting'].includes(current.status))next.closureReason='declined';
 if(action==='defer'){
  if(current.status!=='new'||!next.start)fail('Bare nye forespørsler med leiestart kan settes på vent.');
  next.status='waiting';
 }
 if(action==='accept'){if(!['new','waiting','offered','accepted','changes_requested'].includes(current.status))fail('Skriftlig aksept kan ikke registreres for et avsluttet eller bekreftet leieforhold.');if(current.status==='accepted'){await c.commit();return current;}next.status='accepted';next.acceptedAt=new Date().toISOString();next.acceptanceSource='admin';next.acceptedOfferId=current.history.filter(h=>h.type==='offer').at(-1)?.id||null;}

 let preparedTerms;
 if(['offer','confirmation'].includes(action)){
 preparedTerms=sale?purchaseTerms(current,JSON.parse(site.body)):action==='offer'?rentalTermsSnapshot(JSON.parse(site.body)):current.history.filter(h=>h.type==='confirmation').at(-1)?.document?.rentalTerms||current.history.filter(h=>h.type==='offer').at(-1)?.document?.rentalTerms||rentalTermsSnapshot(JSON.parse(site.body));
 for(const h of current.history.filter(h=>h.type===action)){const [[job]]=await c.execute('SELECT status FROM ku_enquiry_mail WHERE submission_id=? AND channel=\'customer\' FOR UPDATE',[h.id]);if(job?.status==='sending')fail('Forrige dokument sendes nå. Vent til sendingen er ferdig.');await c.execute("UPDATE ku_enquiry_mail SET status='superseded' WHERE submission_id=? AND status IN ('pending','failed','uncertain')",[h.id]);}
 validateSend(next);if(input.previewDigest!==documentDigest({...next,rentalTermsSha256:preparedTerms.sha256}))fail('Tilbudet er endret. Åpne forhåndsvisningen på nytt.');if(action==='confirmation'&&current.status!=='accepted'&&current.status!=='confirmed')fail('Registrer kundens skriftlige aksept først.');
 if(action==='offer'&&current.status==='confirmed')fail('En bekreftet bestilling må endres med en ny ordrebekreftelse.');
 next.status=action==='offer'?'offered':'confirmed';if(action==='confirmation')next.reserved=Boolean(current.stylingJobId)||input.reserve===true;
 }
 if(action==='confirmation'&&!sale)next.appointments=validateConfirmationTransport(next,all);
 if(action==='accept'||action==='confirmation'&&next.reserved){await reserveRental(c,next,products,all);}else if(!next.reserved){next.requirements=[];next.reservation=null;}
 if(action==='save'&&!next.offerStartedAt&&!current.history.some(h=>h.type==='offer'||h.type==='confirmation'))next.offerStartedAt=new Date().toISOString();
 next.revision++;next.updatedAt=new Date().toISOString();
 if(['offer','confirmation'].includes(action)){
 const version=current.history.filter(h=>h.type===action).length+1;const messageId=randomUUID(),copy={...next,history:[]},snapshot={id:messageId,email:next.email,kind:next.kind,receivedAt:next.updatedAt,documentType:action,version,workflow:copy,lines:copy.lines};
 snapshot.priceMode=offerPriceMode(next);
 snapshot.rentalTerms=preparedTerms;
 if(action==='confirmation'&&!sale)snapshot.confirmationChanges=confirmationChanges(await confirmationBaseline(current,c),next);
 let mailToken;
 if(action==='offer'){
  const now=Date.now();
  next.offerAcceptance={offerId:messageId,expiresAt:now+14*day};
  mailToken=await issueOfferAccess(c,id,messageId,'reply',now+30*day);
 }

 next.history=[...current.history,{id:messageId,type:action,at:next.updatedAt,...(action==='offer'?{followUpEnabled:!sale}:{}),document:{...snapshot}}];
 if(action==='confirmation'&&!sale){
  const [[source]]=await c.execute('SELECT body FROM ku_enquiries WHERE id=?',[current.id]);
  const original=source?JSON.parse(source.body):{};
  snapshot.warehouse={name:next.manualCustomer?.contact||original.name,company:next.manualCustomer?.company||original.company,items:warehouseItems(copy.lines,products)};
  next.history.at(-1).document.hasLabels=snapshot.warehouse.items.some(i=>i.physical);
 }
 await c.execute('INSERT INTO ku_enquiries(id,fingerprint,body,created_at) VALUES (?,?,?,?)',[messageId,'workflow',JSON.stringify(snapshot),Date.now()]);await c.execute('INSERT INTO ku_enquiry_mail(submission_id,channel,next_at) VALUES (?,\'customer\',?)',[messageId,Date.now()]);
 if(mailToken)await queueSecret(c,security,messageId,mailToken,next.offerAcceptance.expiresAt);
 }
 if(action==='complete'){
  await closeReturnedJob(c,current.stylingJobId);
  if(input.sendThanks===true)await queueReturnThanks(c,next);
 }
 if(action==='cancel')for(const h of current.history){const [[job]]=await c.execute('SELECT status FROM ku_enquiry_mail WHERE submission_id=? AND channel=\'customer\' FOR UPDATE',[h.id]);if(job?.status==='sending')fail('E-posten sendes nå. Vent til sendestatus er avklart før avbestilling.');await c.execute("UPDATE ku_enquiry_mail SET status='cancelled' WHERE submission_id=? AND status IN ('pending','failed','uncertain')",[h.id]);}
 await c.execute('UPDATE ku_workflow SET body=? WHERE id=?',[JSON.stringify(next),id]);await c.commit();return next;
 }catch(e){await c.rollback();throw e;}finally{c.release();}},
 async renewOfferReadLink(id,revision){
  await init();const c=await pool.getConnection();
  try{
   await c.beginTransaction();
   const [[row]]=await c.execute('SELECT body FROM ku_workflow WHERE id=? FOR UPDATE',[id]);
   const order=row&&JSON.parse(row.body);
   if(!order?.offerAcceptance||order.revision!==revision||order.status==='cancelled')fail('Tilbudet kan ikke fornyes. Last inn henvendelsen på nytt.');
   const token=await issueOfferAccess(c,id,order.offerAcceptance.offerId,'read',Date.now()+14*day);
   await c.commit();return {url:offerLink(token)};
  }catch(error){await c.rollback();throw error;}finally{c.release();}
 },
 async offerAcceptance(token,accept=false,selections={},termsOnly=false){
 const decision=selections.decision||'accept',message=selections.message||'';if(!['accept','decline','change'].includes(decision)||typeof message!=='string'||message.length>3000||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(message))fail('Kontroller svaret og meldingen.');if(accept&&decision==='change'&&!message.trim())fail('Beskriv endringen du ønsker.');
 if(typeof token!=='string'||!/^[-_a-zA-Z0-9]{43}$/.test(token))fail('Tilbudslenken er ugyldig.',404);
 await init();
 if(accept){
  // Check access before taking the scheduling mutex. Revalidate under lock below.
  const [valid]=await pool.execute("SELECT order_id FROM ku_offer_access WHERE token_hash=? AND kind='reply' AND expires>?",[tokenHash(token),Date.now()]);
  if(!valid.length)fail('Lenken er utløpt eller erstattet. Kontakt oss for et oppdatert tilbud.',404);
 }
 const c=await pool.getConnection();try{await c.beginTransaction();
 if(accept)await c.execute('SELECT id FROM ku_catalog WHERE id=1 FOR UPDATE');
 const [rows]=await c.execute('SELECT w.body,a.kind,a.expires,a.offer_id FROM ku_offer_access a JOIN ku_workflow w ON w.id=a.order_id WHERE a.token_hash=?'+(accept?' FOR UPDATE':''),[tokenHash(token)]);
 const access=rows[0],r=access&&JSON.parse(access.body);
 if(!r||access.offer_id!==r.offerAcceptance?.offerId||access.expires<=Date.now())fail('Tilbudslenken er utløpt eller erstattet. Kontakt oss for en ny leselenke.',404);
 const readOnly=access.kind==='read'||r.offerAcceptance.expiresAt<=Date.now();
 if(accept&&readOnly)fail('Tilbudet kan ikke aksepteres nå. Kontakt oss for et oppdatert tilbud.');
 const reply=r.customerReply?.offerId===r.offerAcceptance.offerId?r.customerReply:null;
 const offer=r.history.filter(h=>h.type==='offer').at(-1);
 if(!offer||offer.id!==r.offerAcceptance.offerId||(r.status==='cancelled'&&reply?.action!=='decline'))fail('Tilbudet er ikke lenger tilgjengelig. Kontakt oss for et oppdatert tilbud.');
 const accepted=r.acceptedOfferId===offer.id&&['accepted','confirmed','completed'].includes(r.status);
 if(!accepted&&!reply&&r.status!=='offered')fail('Tilbudet kan ikke aksepteres nå. Kontakt oss for et oppdatert tilbud.');
 if(termsOnly&&!accept){await c.commit();return {rentalTerms:offer.document.rentalTerms||null};}
 const sale=r.kind==='purchase';
 let offered=offer.document.workflow;
 const choosing=!sale&&hasChoices(offered);
 if(choosing&&accepted){
  offered=r.acceptanceSource==='admin'&&r.manualSelection?{...offered,...r.manualSelection}:r.history.find(h=>h.type==='acceptance'&&h.document?.workflow?.selected&&h.document.workflow.acceptedAt===r.acceptedAt)?.document.workflow||{...offered,lines:r.lines};
 }
 const earlyStart=sale?{required:false}:earlyStartRequirement({...offered,customerType:offered.customerType||r.customerType});
 const visits=sale?[]:customerVisits(offered);
 const [bookings]=visits.length&&!readOnly&&!reply&&!accepted?await c.execute("SELECT id,JSON_EXTRACT(body,'$.appointments') AS appointments FROM ku_workflow WHERE JSON_UNQUOTE(JSON_EXTRACT(body,'$.status')) <> 'cancelled' AND JSON_LENGTH(JSON_EXTRACT(body,'$.appointments')) > 0"):[[]];
 const all=bookings.map(row=>({id:row.id,appointments:typeof row.appointments==='string'?JSON.parse(row.appointments):row.appointments}));
 if(accept&&!accepted&&reply&&reply.action!==decision)fail('Du har allerede svart på dette tilbudet. Kontakt oss hvis du vil endre svaret.');
 if(accept&&!accepted&&!reply){
 if(choosing&&decision==='accept'){
  offered=resolveChoices(offered,selections.choices);
  // Restore the commercial terms from the exact version the customer saw.
  for(const k of ['lines','selected','start','end','deliveryDate','pickupDate','deliveryMode','deliveryAddress','pickupAddress','scope','transport','discount','intro','confirmationIntro','payment','logistics','project']){
   if(k in offered)r[k]=offered[k];
  }
 }
 const scheduled={...offered,id:r.id,appointments:r.appointments,pickupTime:selections.pickupTime||offered.pickupTime||'',returnTime:selections.returnTime||offered.returnTime||''};
 if(sale&&decision==='accept'&&(selections.paymentObligation!==true||selections.termsHash!==offer.document.rentalTerms?.sha256||!offer.document.rentalTerms?.purchase))fail('Godkjenn kjøpsvilkårene og betalingsplikten.',400);
 if(decision==='accept'){if(selections.agreement!==true)fail('Bekreft at du godtar tilbudet og vilkårene.',400);if(earlyStart.required&&selections.earlyStartConsent!==true)fail('Godkjenn særskilt at leien starter før angrefristen er utløpt.',400);r.earlyStartConsent=earlyStart.required?{at:new Date().toISOString(),text:earlyStart.text,deliveryDate:earlyStart.start,offerId:offer.id}:null;const appointments=sale?[]:scheduleAppointments(scheduled,all);r.appointments=appointments;for(const key of ['pickupTime','returnTime'])r[key]=scheduled[key];}
 r.status=decision==='accept'?'accepted':decision==='decline'?'cancelled':'changes_requested';if(decision==='decline'){r.closedAt=new Date().toISOString();r.reserved=false;r.requirements=[];r.reservation=null;r.appointments=[];}r.customerReply={action:decision,offerId:offer.id,at:new Date().toISOString()};if(decision==='accept')r.customerReply.agreement={...(sale?{paymentObligation:true,total:purchaseTotal(offered)}:{}),at:r.customerReply.at,offerId:offer.id,termsVersion:offer.document.rentalTerms?.version||null,termsHash:offer.document.rentalTerms?.sha256||null};r.acceptedAt=decision==='accept'?new Date().toISOString():null;r.acceptanceSource='customer';r.acceptedOfferId=decision==='accept'?offer.id:null;r.updatedAt=r.customerReply.at;r.revision++;
 if(decision==='accept'&&!sale){
  const [[catalog]]=await c.execute('SELECT body FROM ku_catalog WHERE id=1 FOR UPDATE');
  const [orders]=await c.execute('SELECT body FROM ku_workflow FOR UPDATE');
  await reserveRental(c,r,JSON.parse(catalog.body),orders.map(row=>JSON.parse(row.body)),offered);
 }
 const id=randomUUID(),snapshot={id,email:r.email,kind:r.kind,documentType:decision==='accept'?'acceptance':'offer_response',customerMessage:message.trim(),responseDecision:decision,receivedAt:r.updatedAt,workflow:{...offered,pickupTime:r.pickupTime,returnTime:r.returnTime,acceptedAt:r.acceptedAt,earlyStartConsent:r.earlyStartConsent,history:[]},lines:offered.lines};
 const {customerMessage,...historyDocument}=snapshot;r.history.push({id,type:decision==='accept'?'acceptance':'offer_response',at:r.updatedAt,document:historyDocument});
 await c.execute('INSERT INTO ku_enquiries(id,fingerprint,body,created_at) VALUES (?,?,?,?)',[id,'workflow',JSON.stringify(snapshot),Date.now()]);
 await c.execute("INSERT INTO ku_enquiry_mail(submission_id,channel,next_at) VALUES (?,'internal',?)",[id,Date.now()]);
 if(decision==='accept'&&r.earlyStartConsent)await c.execute("INSERT INTO ku_enquiry_mail(submission_id,channel,next_at) VALUES (?,'customer',?)",[id,Date.now()]);
 await c.execute('UPDATE ku_workflow SET body=? WHERE id=?',[JSON.stringify(r),r.id]);
 }
 const projectImages={};
 for(const block of [...offered.project?.sections||[],...offered.project?.extraLines||[]]){
  if(block.image&&!block.hidden&&!projectImages[block.image]){
   const body=await projectImage(c,r.id,block.image);
   projectImages[block.image]='data:image/jpeg;base64,'+body.toString('base64');
  }
 }
 const summary=!sale&&!accept&&!accepted&&!reply&&!readOnly?rentalReplySummary(offered):null;
 await c.commit();return {readOnly,earlyStart,...(summary?{summary}:{}),...(choosing&&hasChoices(offered)?{choiceForm:choiceForm(offered)}:{}),...(sale?{purchase:true,total:purchaseTotal(offered),items:offered.lines.map(l=>l.quantity+' × '+l.name)}:{}),accepted:accepted||(accept&&decision==='accept'),response:accepted?'accept':r.customerReply?.offerId===offer.id?r.customerReply.action:null,rentalTerms:offer.document.rentalTerms||null,slots:visits.map(v=>({...v,times:availableSlots(all,v.date,r.id)})),html:workflowEmail({...offer.document,onPage:true,lines:offered.lines,projectImages,workflow:{...offered,...((accepted||accept)?{pickupTime:r.pickupTime,returnTime:r.returnTime}:{} )},acceptUrl:null}).html};
 }catch(error){await c.rollback();throw error;}finally{c.release();}
 },
 async workflowPreview(id,input,products,type){await init();const [[site]]=await pool.execute('SELECT body FROM ku_site_settings WHERE id=1');configureSiteSettings(JSON.parse(site.body));const all=await records(),current=all.find(r=>r.id===id);if(!current)fail('Henvendelsen finnes ikke.',404);if(current.kind==='purchase'&&(type==='return'||(type==='confirmation')!==(current.status==='accepted')))fail('Kontroller status på kjøpet.');if(type==='return'){if(!canConfirmReturn(current,today()))fail('Retur kan ikke bekreftes før den bekreftede leieperioden har startet.');if(current.status!=='confirmed')fail('Kun et ordrebekreftet leieforhold kan bekreftes returnert.');if(input.revision!==current.revision)fail('Henvendelsen er endret. Last inn på nytt.');return {canSend:true,warning:'Alle varene bekreftes returnert/hentet, reservasjonen frigis og denne e-posten sendes til kunden.',...workflowEmail({workflow:current,documentType:'return'}),previewDigest:documentDigest(current)};}const r=editWorkflow(current,input,products);let warning='';try{validateSend(r);if(type==='confirmation'&&r.kind!=='purchase')validateConfirmationTransport(r,all);}catch(error){warning=error.message;}const rentalTerms=r.kind==='purchase'?purchaseTerms(current,JSON.parse(site.body)):type==='offer'?rentalTermsSnapshot(JSON.parse(site.body)):current.history.filter(h=>h.type==='confirmation').at(-1)?.document?.rentalTerms||current.history.filter(h=>h.type==='offer').at(-1)?.document?.rentalTerms||rentalTermsSnapshot(JSON.parse(site.body));const changes=type==='confirmation'&&r.kind!=='purchase'?confirmationChanges(await confirmationBaseline(current,pool),r):null;return {canSend:!warning,warning,rentalTerms,...workflowEmail({preview:true,priceMode:offerPriceMode(r),confirmationChanges:changes,workflow:r,lines:r.lines,rentalTerms,documentType:type,version:current.history.filter(h=>h.type===type).length+1}),previewDigest:documentDigest({...r,rentalTermsSha256:rentalTerms.sha256})};}
 };
}


// Only expose customer-facing fields from the version linked in the email.
export function rentalReplySummary(r){
 const {base,display}=choicePrices(r);
 const items=r.lines.filter(l=>!l.choices?.length).map(l=>({name:l.name,quantity:l.quantity}));
 for(const l of r.project?.extraLines||[])items.push({name:l.name,quantity:l.quantity});
 return {start:r.start,end:r.end,items,display,label:base.label,total:base.total,
  ...(!r.project?{rental:base.rental,transport:base.transport,discount:base.discount}:{}),
  delivery:offerTransport({workflow:r,documentType:'offer'}).text};
}
