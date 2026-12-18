import {englishReceipt} from './english-receipt.mjs';
import {projectProducts} from './project-offer.mjs';
import {transportIconNames} from './offer-transport.mjs';
import {warehouseMessage,warehouseMailText} from './warehouse-documents.mjs';
import {rentalTermsPdf,rentalTermsFilename} from './rental-terms-pdf.mjs';
import {workflowEmail,workflowAddonLine} from './enquiry-workflow.mjs';
import {createProposalSnapshot,proposalEmail} from './proposal.mjs';
const customerReceipt=s=>({acquisition:s.acquisition,lines:s.lines,facts:s.facts,delivery:s.delivery,discount:s.discount,total:s.total,vatIncluded:s.vatIncluded,address:s.address,comment:s.comment});
import {salesEnabled} from '../public/sales-model.js?v=fest20261114';
import {validateEnquiryTerms} from '../public/terms-versions.js?v=purposemodal20261122';
import {createEnquirySnapshot,requestDetails} from './enquiry-snapshot.mjs';
import {hasOfferMailReply} from './offer-mail-replies.mjs';
import {createReachNewsletter} from './reach-newsletter.mjs';
import {newsletterConsentText} from '../public/newsletter-consent.js';
import {enquiryEmail} from './enquiry-email.mjs';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import {fileURLToPath} from 'node:url';
import {imageMime} from './images.mjs';
import nodemailer from 'nodemailer';
import {cleanImage} from './proposal-upload.mjs';
import {createHash} from 'node:crypto';
const fail=(message,status=400)=>Object.assign(Error(message),{status});
const mailbox='post@konseptuell.no';
export function validateSubmission(input,products){
 if(!input||!['rental','purchase'].includes(input.kind)||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(input.id||''))throw fail('Last inn skjemaet på nytt.');
 const clean=(key,max,required=false)=>{const v=input[key]??'';if(typeof v!=='string'||v.length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v)||(required&&!v.trim()))throw fail('Kontroller '+key+' i skjemaet.');return v.trim();};
 const proposal=input.requestType==='proposal';
 if(input.requestType!==undefined&&!proposal)throw fail('Kontroller forespørselstypen.');
 const name=clean('name',100,true),email=clean('email',200,true),terms=clean('terms',100,false);clean('text',60000);
 if(/[\r\n]/.test(name+email+terms)||! /^[^\s<>@,;:]+@[^\s<>@,;:]+\.[^\s<>@,;:]+$/.test(email))throw fail('Oppgi en gyldig e-postadresse.');
 if(input.website)throw fail('Kunne ikke sende skjemaet.');
 if(!input.basket||typeof input.basket!=='object'||Array.isArray(input.basket)||Object.keys(input.basket).length>150)throw fail('Kontroller produktutvalget.');
 for(const [id,q] of Object.entries(input.basket)){const p=products.find(p=>p.id===id&&p.active&&!p.deletedAt);if(!p||input.kind==='purchase'&&!salesEnabled(p)||input.kind==='rental'&&p.rentalEnabled===false||!Number.isInteger(q)||q<1||q>99)throw fail('Et produkt er endret. Last inn siden på nytt og kontroller utvalget.');}
 if(!Object.keys(input.basket).length&&(input.kind!=='rental'||input.customRequest!==true))throw fail('Velg produkter eller en tilpasset forespørsel.');
 if(proposal){if(input.kind!=='rental'||input.customRequest!==true||Object.keys(input.basket).length)throw fail('Bruk produktforespørselen for valgte produkter.');return {id:input.id,kind:input.kind,name,email,terms:'',customRequest:true,requestType:'proposal'};}
 const acceptedTerms=validateEnquiryTerms({...input,terms},products);
 return {id:input.id,kind:input.kind,name,email,terms:acceptedTerms,customRequest:input.customRequest===true};
}
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
export function submissionFingerprint(input){const {text,id,website,...stable}=input;if(stable.details)stable.details={...stable.details,deliveryToken:''};return createHash('sha256').update(JSON.stringify(canonical(stable))).digest('hex');}
// Explicit SMTP rejection or failure before DATA is safe to retry. Lost DATA acknowledgements are not.
export const retryableMailError=error=>Number(error.responseCode)>=400||['CONN','EHLO','HELO','STARTTLS','AUTH','MAIL FROM','RCPT TO'].some(command=>String(error.command||'').startsWith(command))||['ECONNECTION','EDNS','EAUTH'].includes(error.code)&&error.command!=='DATA';
export function createSubmissionSender(env,store,sendOverride){
 const host=env.SMTP_HOST||'smtp.hostinger.com',port=Number(env.SMTP_PORT||465),user=env.SMTP_USER||mailbox;
 const enabled=Boolean(store.enabled&&env.SMTP_PASS&&user===mailbox&&[465,587].includes(port));
 const transport=enabled&&!sendOverride?nodemailer.createTransport({host,port,secure:port===465,requireTLS:true,auth:{user,pass:env.SMTP_PASS},tls:{minVersion:'TLSv1.2',rejectUnauthorized:true},connectionTimeout:8000,greetingTimeout:8000,socketTimeout:15000,disableFileAccess:true,disableUrlAccess:true}):null;
 const newsletter=createReachNewsletter(env);
 const send=sendOverride||((message)=>transport.sendMail(message));let active=0,draining=false,flushAgain=false,lastPruned=0;
 const assetsRoot=fileURLToPath(new URL('../public/assets/',import.meta.url));
 async function illustrated(snapshot, size=112){
  const attachments=[],lines=[];let budget=4*1024*1024;
  const removed=snapshot.confirmationChanges?.removalDisplay==='rows'?snapshot.confirmationChanges.removed||[]:[];
  const alternatives=snapshot.documentType==='offer'?(snapshot.workflow?.lines||[]).flatMap(l=>l.choices||[]):[];
  for(const [i,line] of [...snapshot.lines,...removed,...alternatives].entries()){
   const copy={...line};
   try{
    if(line.image&&attachments.length<20){let image;
     if(/^\/media\/[a-f0-9]{32}$/.test(line.image))image=await store.media(line.image.slice(7));
     else if(line.image.startsWith('/assets/')){const filename=path.resolve(assetsRoot,line.image.slice(8));if(filename.startsWith(assetsRoot)){const body=await readFile(filename);image={body,mime:imageMime(body)};}}
     if(image?.body?.length<=8*1024*1024&&['image/png','image/jpeg','image/webp','image/avif'].includes(image.mime)){const thumbnail=await sharp(image.body,{limitInputPixels:40000000}).resize({width:size,height:size,fit:'contain',background:'#ffffff'}).flatten({background:'#ffffff'}).jpeg({quality:82}).timeout({seconds:3}).toBuffer();if(thumbnail.length<=budget){const cid='product-'+i+'@konseptuell.no';attachments.push({filename:'produkt-'+(i+1)+'.jpg',content:thumbnail,contentType:'image/jpeg',cid,contentDisposition:'inline'});copy.imageSrc='cid:'+cid;budget-=thumbnail.length;}}
    }
   }catch{/* A missing optional picture must not prevent the receipt. Use its public URL. */}
   lines.push(copy);
  }
  // Transport is generated after product ordering, so embed it explicitly too.
  let delivery=snapshot.delivery;
  if(delivery){
   const cid='transport@konseptuell.no';
   attachments.push({filename:'transport.png',content:await readFile(path.join(assetsRoot,'transport-truck.png')),contentType:'image/png',cid,contentDisposition:'inline'});
   delivery={...delivery,imageSrc:'cid:'+cid};
  }
  const transportIcons={};
  if(['offer','confirmation'].includes(snapshot.documentType)&&snapshot.workflow&&!snapshot.workflow.project){
   for(const name of transportIconNames(snapshot.workflow)){
    const filename='offer-'+name+'.png',cid='offer-'+name+'@konseptuell.no';
    attachments.push({filename,content:await readFile(path.join(assetsRoot,filename)),contentType:'image/png',cid,contentDisposition:'inline'});
    transportIcons[name]='cid:'+cid;
   }
  }
  return {snapshot:{...snapshot,transportIcons,choiceImages:lines.slice(snapshot.lines.length+removed.length).map(l=>l.imageSrc),lines:lines.slice(0,snapshot.lines.length),delivery,...(removed.length?{confirmationChanges:{...snapshot.confirmationChanges,removed:lines.slice(snapshot.lines.length)}}:{})},attachments};
 }
 async function projectMail(snapshot){
  const r=snapshot.workflow,projectImages={},attachments=[];
  for(const section of [...r.project.sections,...r.project.extraLines||[]]){
   if(!section.image||section.hidden||projectImages[section.image])continue;
   const cid=section.image+'@konseptuell.no';
   projectImages[section.image]='cid:'+cid;
   attachments.push({filename:'visualisering-'+(attachments.length+1)+'.jpg',cid,content:await store.projectImage(r.id,section.image),contentType:'image/jpeg',contentDisposition:'inline'});
  }
  const photos=await illustrated({lines:projectProducts(r),workflow:r,documentType:snapshot.documentType});
  const productImages=photos.snapshot.lines.map(l=>l.imageSrc);
  attachments.push(...photos.attachments);
  return {snapshot:{...snapshot,projectImages,productImages,choiceImages:photos.snapshot.choiceImages},attachments};
 }
 async function archivedWarehouseMessage(snapshot){
  const r=snapshot.workflow;
  let archive=await store.warehouseArchive(r.id,snapshot.id);
  if(!archive){
   const images=new Map();
   for(const image of new Set(snapshot.warehouse.items.map(item=>item.image).filter(Boolean))){
    const result=await illustrated({lines:[{image}]},480);
    if(result.attachments[0])images.set(image,result.attachments[0].content);
   }
   const message=await warehouseMessage(snapshot,images);
   archive=await store.saveWarehouseArchive(r.id,snapshot.id,message.attachments);
  }
  const attachments=[{filename:'Plukkliste.pdf',content:archive.picklist,contentType:'application/pdf'}];
  if(archive.labels)attachments.push({filename:'Reservasjonsark.pdf',content:archive.labels,contentType:'application/pdf'});
  return {...warehouseMailText(snapshot),attachments};
 }
 let logo;const logoBytes=()=>logo??=readFile(new URL('../public/assets/konseptuell-leie-og-kjop-logo.png',import.meta.url));
 async function flush(){
  // Retention is independent of SMTP: disabling mail must not retain customer data.
  if(!store.enabled)return;if(draining){flushAgain=true;return;}draining=true;
  try{
   if(typeof store.pruneEnquiries==='function'&&Date.now()-lastPruned>3600000){await store.pruneEnquiries(Date.now());lastPruned=Date.now();}
   if(!enabled)return;
   if(typeof store.queueWorkflowReminders==='function')await store.queueWorkflowReminders(Date.now());
   let passes=0;do{flushAgain=false;const jobs=await store.pendingEnquiryMail(Date.now(),Boolean(newsletter));if(jobs.length===10)flushAgain=true;
   for(const job of jobs){
    let answered=false;
    if(job.snapshot.documentType==='offer_follow_up'){
     try{answered=await hasOfferMailReply({user,pass:env.SMTP_PASS,offerId:job.snapshot.reminder.offerId});}
     catch{console.error('Tilbudsoppfølging venter: kunne ikke kontrollere svar i Hostinger Mail.');continue;}
    }
    const claimed=['reminder','invoice_reminder','offer_follow_up'].includes(job.snapshot.documentType)?await store.claimWorkflowReminder(job.id,job.snapshot,Date.now()):await store.claimEnquiryMail(job.id,job.channel,Date.now());if(!claimed)continue;
    if(answered){await store.finishEnquiryMail(job.id,job.channel,'cancelled',Date.now());continue;}
    if(job.channel==='newsletter'){
     let status='pending';
     try{if(newsletter&&job.snapshot.newsletterConsent)status=await newsletter(job.snapshot);}catch{/* The Reach upsert preserves the existing subscription on retries. */}
     await store.finishEnquiryMail(job.id,job.channel,status,Date.now());continue;
    }
    if(job.snapshot.documentType==='transport_calendar'){
     await store.finishEnquiryMail(job.id,job.channel,'cancelled',Date.now());
     continue;
    }
    const internal=job.channel==='internal',to=internal?mailbox:job.snapshot.email;
    let status='uncertain';
    try{
     if(internal && job.snapshot.documentType==='confirmation' && job.snapshot.warehouse){
      status='pending';
      const message=await archivedWarehouseMessage(job.snapshot);
      status='uncertain';
      const result=await send({...message,from:{name:'Konseptuell',address:mailbox},to:mailbox,messageId:`<${job.id}.internal@konseptuell.no>`,disableFileAccess:true,disableUrlAccess:true});
      status=result.accepted?.some(address=>String(address).toLowerCase()===mailbox)?'sent':'pending';
     }else{
     const terms=job.snapshot.rentalTerms,termsAttachment=terms&&['offer','confirmation'].includes(job.snapshot.documentType)?[{filename:rentalTermsFilename(terms),content:await rentalTermsPdf(terms),contentType:'application/pdf',contentDisposition:'attachment'}]:[];
     const snapshot=['acceptance','offer_response','return','reminder','invoice_reminder','offer_follow_up'].includes(job.snapshot.documentType)?{...job.snapshot,lines:[]}:job.snapshot.documentType?{...job.snapshot,lines:job.snapshot.lines.map(l=>workflowAddonLine(l))}:job.snapshot;const pictures=snapshot.workflow?.project&&['offer','confirmation'].includes(snapshot.documentType)?await projectMail(snapshot):await illustrated(snapshot),message=job.snapshot.documentType?workflowEmail({...pictures.snapshot,channel:job.channel,logoSrc:'cid:konseptuell-logo'}):job.snapshot.acquisition==='proposal'?proposalEmail(pictures.snapshot,job.channel):!internal&&job.snapshot.language==='en'?englishReceipt(pictures.snapshot):enquiryEmail(pictures.snapshot,job.channel),result=await send({...message,...(!internal&&!job.snapshot.documentType?confirmationFooter(message,job.snapshot):{}),from:{name:'Konseptuell',address:mailbox},to,replyTo:internal&&job.snapshot.documentType!=='invoice_reminder'?{name:job.snapshot.name,address:job.snapshot.email}:{name:'Konseptuell',address:mailbox},messageId:`<${job.id}.${job.channel}@konseptuell.no>`,attachments:[{filename:'konseptuell-logo.png',content:await logoBytes(),cid:'konseptuell-logo',contentType:'image/png',contentDisposition:'inline'},...pictures.attachments,...termsAttachment],disableFileAccess:true,disableUrlAccess:true});
     status=result.accepted?.some(address=>String(address).toLowerCase()===to.toLowerCase())?'sent':'pending';
     }
    }catch(error){status=status==='pending'||retryableMailError(error)?'pending':'uncertain';console.error('E-post '+job.channel+' '+job.id+': '+String(error.code||'SMTP').replace(/[^A-Z0-9_]/gi,''));}
    const warehouseOrderId=job.snapshot.warehouse && job.snapshot.workflow.id;
    await store.finishEnquiryMail(job.id,job.channel,status,Date.now(),warehouseOrderId);
    if(warehouseOrderId && job.channel==='customer' && status==='sent')flushAgain=true;
   }
   }while(flushAgain&&++passes<10);
  }catch(error){console.error('E-postkø: '+String(error.code||'STORE').replace(/[^A-Z0-9_]/gi,''));}finally{draining=false;}
 }
 return {enabled,newsletterEnabled:Boolean(newsletter),flush,archivedWarehouseMessage,async submit(input,products,client,context={}){
  if(!enabled)throw fail('E-postsending er ikke aktivert ennå. Kontakt post@konseptuell.no. Utvalget ditt er beholdt.',503);
  if(active>=2)throw fail('Mange sender samtidig. Vent litt før du prøver igjen.',429);
  active++;
  try{
   // Read the persisted snapshot before repricing a repeat request. Never rebuild sent mail from a changed catalog.
   if(!input||!/^[a-f0-9-]{36}$/.test(input.id||'')||input.website)throw fail('Last inn skjemaet på nytt.');
   if(context.upload&&input.requestType!=='proposal')throw fail('Ugyldig vedlegg.');
   const base=submissionFingerprint(input);
   const fingerprint=context.upload?createHash('sha256').update(base).update(context.upload).digest('hex'):base,existing=await store.readEnquiry(input.id);
   if(existing){
    if(existing.legacy||existing.fingerprint!==fingerprint)throw fail('Referansen er allerede brukt. Kontakt post@konseptuell.no før du sender på nytt.',409);
    void flush();return {ok:true,reference:input.id,receipt:customerReceipt(existing.snapshot)};
   }
   const value=validateSubmission(input,products);if(value.requestType!=='proposal')requestDetails(input);
   const codes=store.readDiscountCodes?(await store.readDiscountCodes()).codes:[];
   const snapshot=value.requestType==='proposal'?createProposalSnapshot(value,input):createEnquirySnapshot(value,input,products,{codes,confirmationLeadDays:context.confirmationLeadDays,verifyDelivery:context.verifyDelivery});
   if(input.language==='en')snapshot.language='en';
   if(newsletter&&input.newsletterConsent===true)snapshot.newsletterConsent={method:'email-confirmation',at:new Date().toISOString(),text:newsletterConsentText};
   const attachment=context.upload?await cleanImage(context.upload):null;
   if(attachment)snapshot.facts.push(['Vedlegg','1']);
   const claim=await store.reserveEnquiry(value.id,fingerprint,snapshot,client,Date.now(),attachment);
   if(claim.uploadFull)throw fail('Opplastingsgrensen er nådd. Send uten vedlegg eller prøv senere.',429);
   if(claim.limited)throw fail('For mange innsendinger. Vent 15 minutter eller kontakt post@konseptuell.no.',429);
   if(claim.conflict)throw fail('Denne referansen er allerede brukt av en annen forespørsel.',409);
   void flush();return {ok:true,reference:value.id,receipt:customerReceipt(claim.snapshot||snapshot)};
  }finally{active--;}
 },close(){transport?.close();}};
}

function confirmationFooter(message,snapshot){
 if(snapshot.newsletterConsent?.method==='form'){
  const title='Takk for at du har meldt deg på nyhetsbrevet vårt!';
  const note='Du kan når som helst melde deg av via lenken nederst i nyhetsbrevet.';
  const box='<div style="margin:20px 0 16px;padding:16px 18px;background-color:#e7ebdf;border:1px solid #cbd3c1;color:#2d332a;font-family:Arial,sans-serif;font-size:14px;line-height:1.55;"><strong>'+title+'</strong><br>'+note+'</div>';
  return {text:message.text+'\n\n'+title+'\n'+note,html:message.html.replace(/<!--newsletter-receipt-->|(?=<\/td><\/tr><tr><td style="padding:18px 24px;border-top:1px solid)/,box)};
 }
 const url=snapshot.confirmNewsletterUrl;
 if(!url)return {};
 const html=message.html||'';
 const link='<p><a href="'+url+'">Bekreft påmelding til nyhetsbrev</a> innen 48 timer. Dette er frivillig og påvirker ikke forespørselen.</p>';
 return {text:(message.text||'')+'\n\nBekreft påmelding til nyhetsbrev innen 48 timer: '+url,
 html:/<\/body>/i.test(html)?html.replace(/<\/body>/i,link+'</body>'):html+link};
}
