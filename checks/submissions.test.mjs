import test from 'node:test';
import assert from 'node:assert/strict';
import {createSubmissionSender,validateSubmission,submissionFingerprint,retryableMailError} from '../server/submissions.mjs';
import {createEnquirySnapshot} from '../server/enquiry-snapshot.mjs';
import {enquiryEmail} from '../server/enquiry-email.mjs';
import {createServer} from '../app-server.mjs';
import {configureSiteSettings,defaultSettings} from '../public/site-settings.js?v=produktvalg2';
import {getTermsVersions} from '../public/terms-versions.js?v=stockmobile20261107';
import {osloToday,addDateDays} from '../public/rental-dates.js';
const products=[{id:'chair',name:'Stol med et langt navn og <uønsket> HTML & tekst',active:true,stock:10,unavailable:0,rentalPricingMode:'manual',price:100,weekPrice:300,monthPrice:500,saleEnabled:true,salePrice:1990,category:'Stoler'}],env={SMTP_PASS:'test-only',SMTP_USER:'post@konseptuell.no'};
const sample=()=>({id:'efc79d30-2390-43e7-9c3b-46e287867060',kind:'rental',name:'Emilie Eksempel',email:'customer@example.invalid',terms:getTermsVersions().rental,basket:{chair:1},details:{phone:'00000000',address:'Eksempelveien 12, 1470 Eksempelsted',start:addDateDays(osloToday(),7),end:addDateDays(osloToday(),8),delivery:'Henter og returnerer selv',occasion:'Boligfoto og visning',notes:'<script>alert(1)</script>'}});
function memory(){const rows=new Map(),jobs=[];return {enabled:true,rows,jobs,async readEnquiry(id){return rows.get(id);},async reserveEnquiry(id,fingerprint,snapshot){if(rows.has(id))return rows.get(id).fingerprint===fingerprint?rows.get(id):{conflict:true};rows.set(id,{fingerprint,snapshot:structuredClone(snapshot)});for(const channel of ['internal','customer'])jobs.push({id,channel,snapshot:structuredClone(snapshot),status:'pending',next:0});return {snapshot};},async pruneEnquiries(){},async pendingEnquiryMail(now){return jobs.filter(j=>j.status==='pending'&&j.next<=now);},async claimEnquiryMail(id,channel){const j=jobs.find(j=>j.id===id&&j.channel===channel);if(j.status!=='pending')return false;j.status='sending';return true;},async finishEnquiryMail(id,channel,status,now){const j=jobs.find(j=>j.id===id&&j.channel===channel);j.status=status;j.next=now+300000;}};}
async function settle(store){for(let i=0;i<100&&store.jobs.some(j=>['pending','sending'].includes(j.status)&&j.next<=Date.now());i++)await new Promise(r=>setTimeout(r,5));}
test('retention runs without SMTP, is throttled, and never drains or sends disabled mail',async()=>{
 for(const settings of [{},{SMTP_PASS:'test-only',SMTP_USER:'other@example.invalid'},{...env,SMTP_PORT:'25'}]){
  let pruned=0,queueReads=0,sent=0;
  const store={enabled:true,async pruneEnquiries(now){assert.ok(Number.isFinite(now));pruned++;},async pendingEnquiryMail(){queueReads++;return [];}};
  const sender=createSubmissionSender(settings,store,async()=>{sent++;});
  await sender.flush();await sender.flush();
  assert.equal(pruned,1);assert.equal(queueReads,0);assert.equal(sent,0);
 }
 let pruned=0;
 await createSubmissionSender({}, {enabled:false,async pruneEnquiries(){pruned++;}},async()=>{assert.fail('must not send');}).flush();
 assert.equal(pruned,0);
});
test('retention failure without SMTP is retried and logs no customer data',async()=>{
 let attempts=0;const logs=[],original=console.error;
 const sender=createSubmissionSender({}, {enabled:true,async pruneEnquiries(){attempts++;if(attempts===1)throw Object.assign(Error('private customer data'),{code:'ER_LOCK_WAIT_TIMEOUT'});}},async()=>{assert.fail('must not send');});
 try{console.error=message=>logs.push(message);await sender.flush();await sender.flush();await sender.flush();}finally{console.error=original;}
 assert.equal(attempts,2);assert.deepEqual(logs,['E-postkø: ER_LOCK_WAIT_TIMEOUT']);
});
test('one registered snapshot sends distinct HTML + text customer and internal messages exactly once on repeat',async()=>{
 const messages=[],store=memory(),sender=createSubmissionSender(env,store,async message=>{messages.push(message);return {accepted:[message.to]};});const value=sample();
 const first=await sender.submit(value,products,'client');await settle(store);const repeat=await sender.submit(value,products,'client');await sender.flush();assert.deepEqual(first.receipt,repeat.receipt);assert.deepEqual(first.receipt.lines,store.rows.get(value.id).snapshot.lines);assert.equal(first.receipt.total,200);assert.equal(first.receipt.terms,undefined);
 for(const m of messages){assert.ok(m.attachments.some(a=>a.cid==='transport@konseptuell.no'&&a.content.length>100));assert.match(m.html,/src="cid:transport@konseptuell.no"/);assert.doesNotMatch(m.html,/display:block!important;width:100%!important/);}
 assert.equal(messages.length,2);const internal=messages.find(m=>m.to==='post@konseptuell.no'),customer=messages.find(m=>m.to===value.email);
 assert.equal(customer.from.address,'post@konseptuell.no');assert.equal(customer.replyTo.address,'post@konseptuell.no');assert.equal(internal.replyTo.address,value.email);assert.notEqual(customer.messageId,internal.messageId);
 for(const m of messages){assert.match(m.text,/200 kr/);assert.match(m.text,new RegExp(value.id));assert.ok(m.attachments[0].content.length>100);assert.match(m.html,/&lt;script&gt;/);assert.doesNotMatch(m.html,/<script>/);assert.equal(m.disableUrlAccess,true);}
 assert.doesNotMatch(customer.html,/konseptuell.no\/admin|Vilkårsversjon/);assert.match(internal.html,/konseptuell.no\/admin/);
 await assert.rejects(sender.submit({...value,name:'Annen'},products,'client'),e=>e.status===409);
 // A later catalog change must never change an already registered request or resend it.
 await sender.submit(value,[],'client');assert.equal(messages.length,2);
});
test('independent channel failure retries only the failed recipient from the persisted snapshot',async()=>{
 const store=memory(),calls=[];let failCustomer=true;const send=async m=>{calls.push(m.to);if(m.to!=='post@konseptuell.no'&&failCustomer)throw Object.assign(Error('Secret'),{responseCode:451,command:'DATA'});return {accepted:[m.to]};};
 const sender=createSubmissionSender(env,store,send);await sender.submit(sample(),products,'client');await settle(store);
 assert.deepEqual(store.jobs.map(j=>j.status),['sent','pending']);failCustomer=false;store.jobs[1].next=0;
 // A new sender simulates a restart; the successful channel stays sent.
 await createSubmissionSender(env,store,send).flush();assert.deepEqual(calls,['post@konseptuell.no','customer@example.invalid','customer@example.invalid']);assert.ok(store.jobs.every(j=>j.status==='sent'));
});
test('ambiguous DATA acknowledgement is quarantined, not blindly sent twice',async()=>{
 assert.equal(retryableMailError({command:'DATA',code:'ETIMEDOUT'}),false);assert.equal(retryableMailError({command:'CONN',code:'ETIMEDOUT'}),true);
 const store=memory();let calls=0;const sender=createSubmissionSender(env,store,async()=>{calls++;throw Object.assign(Error('Timeout'),{command:'DATA',code:'ETIMEDOUT'});});await sender.submit(sample(),products,'client');await settle(store);await sender.flush();assert.equal(calls,2);assert.ok(store.jobs.every(j=>j.status==='uncertain'));
});
test('server ignores client prices; purchase, empty optional fields, custom requests, dates and period additions',()=>{
 configureSiteSettings(defaultSettings);const input=sample(),value=validateSubmission(input,products),s=createEnquirySnapshot(value,{...input,total:1,details:{...input.details,total:1}},products);assert.equal(s.total,200);
 assert.equal(validateSubmission({...input,terms:''},products).terms,'');
 const buy={...input,kind:'purchase',terms:getTermsVersions().purchase,details:{...input.details,start:'',end:'',notes:'',company:'',delivery:'Henter selv etter avtale'}};const snap=createEnquirySnapshot(validateSubmission(buy,products),buy,products);assert.equal(snap.total,1990);assert.ok(!enquiryEmail(snap).text.includes('Ønsket leieperiode'));
 const extra={...products[0],rentalPricingMode:'period',price:400};const long={...input,details:{...input.details,end:addDateDays(input.details.start,30)}};assert.equal(createEnquirySnapshot(value,long,[extra]).lines[0].total,800);
 for(const patch of [{email:'test@example.invalid\r\nBcc:evil@example.invalid'},{name:'Test\nBCC'},{terms:'invalid'},{basket:{missing:1}},{basket:{chair:0}},{basket:{}},{website:'spam'}])assert.throws(()=>validateSubmission({...input,...patch},products));
 for(const details of [{...input.details,end:'2026-02-30'},{...input.details,end:'2026-10-01'},{...input.details,notes:'x'.repeat(3001)}])assert.throws(()=>createEnquirySnapshot(value,{...input,details},products));
 const custom={...input,basket:{},customRequest:true,details:{...input.details,delivery:'Avklares senere',customRequest:'Et rom med stoler'}};assert.equal(createEnquirySnapshot(validateSubmission(custom,products),custom,products).total,null);
 assert.equal(submissionFingerprint({...input,text:'old generated price'}),submissionFingerprint({...input,text:'different generated price'}));
});
test('origin, unavailable SMTP, spam limits and module minimum remain enforced',async()=>{
 await assert.rejects(createSubmissionSender({},memory()).submit(sample(),products,'client'),e=>e.status===503);
 const limited=createSubmissionSender(env,{enabled:true,readEnquiry:async()=>null,reserveEnquiry:async()=>({limited:true})},async()=>{});await assert.rejects(limited.submit(sample(),products,'client'),e=>e.status===429);
 const lagoon=products.map(p=>({...p,moduleSeries:'Lagoon',rentalModuleMinimum:2,moduleRole:'left'})),lagoonInput=sample();assert.throws(()=>createEnquirySnapshot(validateSubmission(lagoonInput,lagoon),lagoonInput,lagoon),/minst 2/);
 const server=createServer({env:{},origin:'https://konseptuell.no'});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
 try{assert.deepEqual(await(await fetch(base+'/api/submissions')).json(),{enabled:false});assert.equal((await fetch(base+'/api/submissions',{method:'POST',headers:{origin:'https://evil.invalid','content-type':'application/json'},body:JSON.stringify(sample())})).status,403);}finally{await new Promise(resolve=>server.close(resolve));}
});

test('product images come from the saved catalog snapshot, are CID attachments when small, and are escaped in both variants',async()=>{
 const store=memory(),messages=[],sender=createSubmissionSender(env,store,async m=>{messages.push(m);return {accepted:[m.to]};});
 const pictured=products.map(p=>({...p,image:'/assets/konseptuell-leie-og-kjop-logo.png'}));await sender.submit(sample(),pictured,'client');await settle(store);
 assert.equal(messages.length,2);for(const message of messages){assert.match(message.html,/cid:product-0@konseptuell.no/);assert.equal(message.attachments.length,3);assert.equal(message.attachments[1].contentType,'image/jpeg');assert.ok(message.attachments[1].content.length<20000);assert.match(message.html,/&lt;uønsket&gt;/);}
 const request=store.rows.get(sample().id).snapshot;assert.equal(request.lines[0].image,pictured[0].image);
});

test('contact, complete address and relevant dates are required for delivery and self pickup; company and comment remain optional',()=>{
 const input=sample(),value=validateSubmission(input,products);
 for(const patch of [{phone:''},{phone:'   '},{address:''},{address:'1470 Eksempelsted'},{address:'Eksempelveien 12, 1470'},{occasion:''},{start:''},{end:''}])assert.throws(()=>createEnquirySnapshot(value,{...input,details:{...input.details,...patch}},products),e=>e.status===400);
 const noOptional={...input,details:{...input.details,company:'',notes:''}};assert.equal(createEnquirySnapshot(value,noOptional,products).total,200);
 const purchase={...noOptional,kind:'purchase',terms:getTermsVersions().purchase,details:{...noOptional.details,start:'',end:'',delivery:'Henter selv etter avtale'}};assert.equal(createEnquirySnapshot(validateSubmission(purchase,products),purchase,products).total,1990);
 const receipt=createEnquirySnapshot(validateSubmission(purchase,products),{...purchase,details:{...purchase.details,deliveryDate:'2026-11-06'}},products);assert.ok(receipt.facts.some(([key,text])=>key==='Leveringstid'&&text.includes('2–3 uker')));assert.ok(!receipt.facts.some(([key])=>key==='Ønsket leveringsdato'));assert.doesNotMatch(enquiryEmail(receipt).text,/2026-11-06|Ønsket leveringsdato/);
 const custom={...input,basket:{},customRequest:true,details:{...input.details,start:'',end:'',delivery:'Avklares senere',customRequest:'Et rom med stoler'}};assert.throws(()=>createEnquirySnapshot(validateSubmission(custom,products),custom,products),/leieperiode/);
});

test('migrated media-library images are embedded in both rental and purchase receipts without external image requests',async()=>{
 const {readFile}=await import('node:fs/promises');const image='/media/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',body=await readFile(new URL('../public/assets/heritage-sofabord-produkt.jpg',import.meta.url));
 for(const kind of ['rental','purchase']){
  const store=memory(),messages=[],lookups=[];store.media=async id=>{lookups.push(id);return {body,mime:'image/jpeg'};};
  const sender=createSubmissionSender(env,store,async m=>{messages.push(m);return {accepted:[m.to]};});
  const input={...sample(),kind,terms:getTermsVersions()[kind==='rental'?'rental':'purchase'],image:'https://untrusted.invalid/ignore.jpg',details:{...sample().details,delivery:kind==='rental'?'Henter og returnerer selv':'Henter selv etter avtale'}};
  await sender.submit(input,products.map(p=>({...p,image})),'client');await settle(store);
  assert.equal(messages.length,2);assert.ok(store.jobs.every(j=>j.status==='sent'));
  assert.deepEqual(lookups,['aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa','aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa']);
  for(const message of messages){const attachment=message.attachments.find(a=>a.cid==='product-0@konseptuell.no');assert.ok(attachment);assert.equal(attachment.contentType,'image/jpeg');assert.ok(attachment.content.length<20000);assert.match(message.html,/src="cid:product-0@konseptuell.no"/);assert.doesNotMatch(message.html,/untrusted.invalid/);assert.equal(message.disableUrlAccess,true);}
  assert.equal(store.rows.get(input.id).snapshot.lines[0].image,image);
 }
});
test('email highlights Norwegian rental dates and keeps each linked add-on directly after its product in both variants',()=>{
 const request={id:'test-reference',kind:'rental',name:'Emilie Eksempel',email:'customer@example.invalid',facts:[['Ønsket leieperiode','2026-11-01 til 2026-12-02']],lines:[{id:'decor',name:'Dekorpakke',quantity:1,basis:'250 kr / påbegynte 30 dager',total:500,addonFor:[{id:'table',name:'Sofabord'}]},{id:'table',name:'Sofabord',quantity:1,basis:'Leie',total:1000},{id:'chair',name:'Lenestol',quantity:1,basis:'Leie',total:600}],delivery:{label:'Hentes',total:0},total:2100};
 for(const audience of ['customer','internal']){const mail=enquiryEmail(request,audience);assert.match(mail.text,/01\.11\.2026 – 02\.12\.2026/);assert.ok(mail.html.indexOf('ØNSKET LEIEPERIODE')<mail.html.indexOf('Dette har du sendt inn'));const productLines=mail.text.split('\n').filter(l=>l.includes(' × '));assert.match(productLines[0],/Sofabord/);assert.match(productLines[1],/Tilvalg til Sofabord.*Dekorpakke/);assert.match(productLines[2],/Lenestol/);assert.equal((mail.html.match(/01\.11\.2026 – 02\.12\.2026/g)||[]).length,1);}
 const linked=[{...products[0],relatedAddOns:['decor']},{...products[0],id:'table',name:'Bord',relatedAddOns:['decor']},{id:'decor',name:'Dekorpakke',active:true,isService:true,rentalPricingMode:'period',price:250,stock:0}];
 const input={...sample(),basket:{chair:1,table:1,decor:1},cartLinks:{decor:{parentId:'table'}}};const snap=createEnquirySnapshot(validateSubmission(input,linked),input,linked);assert.deepEqual(snap.lines.find(l=>l.id==='decor').addonFor,[{id:'table',name:'Bord'}]);
});
test('mail queued during a running flush is sent immediately without waiting for the timer',async()=>{const store=memory(),input=sample(),snapshot=createEnquirySnapshot(validateSubmission(input,products),input,products);let release,started;const blocked=new Promise(r=>{release=r;}),ready=new Promise(r=>{started=r;}),calls=[];store.jobs.push({id:'first',channel:'internal',snapshot,status:'pending',next:0});const sender=createSubmissionSender(env,store,async message=>{calls.push(message.to);if(calls.length===1){started();await blocked;}return {accepted:[message.to]};});const draining=sender.flush();await ready;store.jobs.push({id:'second',channel:'customer',snapshot,status:'pending',next:0});await sender.flush();release();await draining;sender.close();assert.deepEqual(calls,['post@konseptuell.no',snapshot.email]);assert.ok(store.jobs.every(j=>j.status==='sent'));});

test('automatic reminders use the regular sender, fresh eligibility claim and customer mailbox without manual approval',async()=>{
 const store=memory(),messages=[];let ticks=0,claims=0,allow=false;
 const snapshot={id:'reminder-id',email:'customer@example.invalid',kind:'rental',documentType:'reminder',workflow:{id:'rental-ref'},lines:[],reminder:{key:'key',date:'2026-12-04',label:'Levering',time:'14.00–16.00',address:'Testveien 1',phase:'outbound',self:false,logistics:'Levering mellom 14.00 og 16.00.'}};
 store.queueWorkflowReminders=async()=>{ticks++;if(!store.jobs.length)store.jobs.push({id:snapshot.id,channel:'customer',snapshot,status:'pending',next:0});};
 store.claimWorkflowReminder=async()=>{claims++;if(!allow)return false;store.jobs[0].status='sending';return true;};
 const sender=createSubmissionSender(env,store,async m=>{messages.push(m);return {accepted:[m.to]};});
 await sender.flush();assert.equal(messages.length,0);allow=true;await sender.flush();await sender.flush();
 assert.equal(ticks,3);assert.equal(claims,2);assert.equal(messages.length,1);assert.equal(messages[0].to,snapshot.email);assert.equal(messages[0].from.address,'post@konseptuell.no');assert.match(messages[0].text,/14.00–16.00/);assert.equal(messages[0].attachments.length,1);assert.match(messages[0].html,/cid:konseptuell-logo/);assert.equal(store.jobs[0].status,'sent');
});

test('invoice reminder sends exclusively to internal mailbox with internal reply address',async()=>{const store=memory(),messages=[],snapshot={id:'invoice-example',email:'customer@example.invalid',documentType:'invoice_reminder',workflow:{id:'rental-example',deliveryDate:'2026-12-04',start:'2026-12-05',end:'2026-12-06',deliveryMode:'delivery',lines:[{total:1000}],transport:500,discount:0},reminder:{internal:true},lines:[]};store.jobs.push({id:snapshot.id,channel:'internal',snapshot,status:'pending',next:0});store.claimWorkflowReminder=async()=>{store.jobs[0].status='sending';return true;};await createSubmissionSender(env,store,async message=>{messages.push(message);return {accepted:[message.to]};}).flush();assert.equal(messages.length,1);assert.equal(messages[0].to,'post@konseptuell.no');assert.equal(messages[0].replyTo.address,'post@konseptuell.no');assert.equal(messages[0].attachments.length,1);assert.match(messages[0].subject,/Fakturapåminnelse/);});
test('purchase requests and mixed requests defer consent to the separate confirmation',()=>{
 const buy={...sample(),kind:'purchase',terms:'',details:{...sample().details,start:'',end:'',delivery:'Henter selv etter avtale'}};
 const snap=createEnquirySnapshot(validateSubmission(buy,products),buy,products);
 assert.equal(snap.terms,'');
 for(const acquisition of ['purchase','mixed']){
  const receipt=enquiryEmail({...snap,acquisition}),staff=enquiryEmail({...snap,acquisition},'internal');
  for(const part of ['html','text']){
   assert.match(receipt[part],/kjopsvilkar/);assert.match(receipt[part],/forplikter du deg til å betale/);
   assert.doesNotMatch(receipt[part],/Tekst til ordrebekreftelsen/);
   assert.match(staff[part],acquisition==='mixed'?/Jeg godtar ordrebekreftelsen.*forplikter meg til å betale/:/Henvendelser/);
   assert.equal(staff[part].includes('#leiebetingelser'),acquisition==='mixed');
  }
 }
});

test('new opt-ins require confirmation through the customer receipt and the endpoint checks origin',async t=>{
 const store=memory(),messages=[],origin='https://konseptuell.no';
 const settings={...env,REACH_PROFILE_UUID:'a'.repeat(36),REACH_API_TOKEN:'fixture'};
 const send=async message=>{messages.push(message);return {accepted:[message.to]};};
 const pending=store.pendingEnquiryMail.bind(store);
 store.pendingEnquiryMail=async now=>(await pending(now)).map(j=>j.channel==='customer'?{...j,snapshot:{...j.snapshot,confirmNewsletterUrl:origin+'/bekreft-nyhetsbrev.html#test'}}:j);
 const sender=createSubmissionSender(settings,store,send);
 await sender.submit({...sample(),newsletterConsent:true},products,'client');await settle(store);
 assert.equal(messages.length,2);
 for(const m of messages)for(const part of [m.html,m.text]){
  assert.ok(!part.includes('Takk for at du har meldt deg på'));
  assert.equal(part.includes('/bekreft-nyhetsbrev.html'),m.to===sample().email);
 }
 assert.equal(store.rows.get(sample().id).snapshot.newsletterConsent.method,'email-confirmation');
 let calls=0;store.confirmNewsletter=async()=>{calls++;return true;};
 const server=createServer({store,origin,env:settings,sendMail:send});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port,url=base+'/api/newsletter-confirm';
 assert.equal((await fetch(base+'/bekreft-nyhetsbrev.html')).status,200);
 assert.equal((await fetch(url)).status,404);
 const request={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:sample().id,token:'test'})};
 assert.equal((await fetch(url,request)).status,403);assert.equal(calls,0);
 request.headers.origin=origin;
 assert.equal((await fetch(url,request)).status,200);assert.equal(calls,1);
});

test('product enquiries require a callable number and accept international formatting',()=>{
 for(const phone of ['abc1','1','+1234567890123456','+47 12 34\n56 78']){
  const input=sample();input.details.phone=phone;
  assert.throws(()=>createEnquirySnapshot(validateSubmission(input,products),input,products),/telefonnummer/);
 }
 const input=sample();input.details.phone='+47 12 34 56 78';
 assert.equal(createEnquirySnapshot(validateSubmission(input,products),input,products).phone,input.details.phone);
});
