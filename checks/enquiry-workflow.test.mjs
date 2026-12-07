import test from 'node:test';
import assert from 'node:assert/strict';
import {workflowRecord,editWorkflow,reservationRequirements,reservedQuantity,checkReservation,validateSend,workflowEmail} from '../server/enquiry-workflow.mjs';
const p={id:'chair',name:'Stol',active:true,stock:4,unavailable:0,price:100,weekPrice:300,monthPrice:700,rentalPricingMode:'manual'};
const snapshot={id:'ref',kind:'rental',email:'kunde@example.com',name:'Secret',phone:'123',address:'Private',comment:'Sensitive',receivedAt:'2026-11-20',facts:[['Ønsket leieperiode','2026-12-05 til 2026-12-06'],['Prisgrunnlag','Boligfoto og visning'],['Ønsker','Private']],lines:[{id:'chair',name:'Stol',quantity:4,total:800,basis:'Private free text'}],delivery:{total:2490}};
const record=()=>({...workflowRecord(snapshot),deliveryDate:'2026-12-04',pickupDate:'2026-12-07'});
test('workflow retains email, delivery address and contract fields but no unrelated personal text',()=>{const r=workflowRecord(snapshot);assert.equal(r.email,snapshot.email);assert.equal(r.deliveryAddress,'Private');const {deliveryAddress,...rest}=r;assert.doesNotMatch(JSON.stringify(rest),/Secret|Private|Sensitive|phone|address|basis/);assert.equal(r.start,'2026-12-05');});
test('reservations include delivery and return, not pricing days',()=>{const r=record();assert.deepEqual(reservationRequirements(r,[p]),[{id:'chair',quantity:4}]);assert.throws(()=>reservationRequirements({...r,deliveryDate:'2026-12-06'},[p]),/omslutte/);});
test('overlap is inclusive; own reservation excluded; cancellation frees capacity',()=>{const r={...record(),reserved:true,requirements:[{id:'chair',quantity:4}]};assert.equal(reservedQuantity([r],'chair','2026-12-07','2026-12-08'),4);assert.equal(reservedQuantity([r],'chair','2026-12-08','2026-12-09'),0);assert.equal(reservedQuantity([r],'chair',r.start,r.end,r.id),0);assert.equal(reservedQuantity([{...r,reserved:false}],'chair',r.start,r.end),0);assert.throws(()=>checkReservation({...r,id:'other'},[p],[r]),/0 ledige/);assert.deepEqual(checkReservation(r,[p],[r]),r.requirements);});
test('nonoverlapping reservations use peak, not combined counts',()=>{const rows=[{id:'a',reserved:true,deliveryDate:'2026-12-01',pickupDate:'2026-12-02',requirements:[{id:'chair',quantity:2}]},{id:'b',reserved:true,deliveryDate:'2026-12-03',pickupDate:'2026-12-04',requirements:[{id:'chair',quantity:3}]}];assert.equal(reservedQuantity(rows,'chair','2026-12-01','2026-12-10'),3);});
test('packages share component stock, including loose lines',()=>{const r={...record(),lines:[{id:'pack',quantity:1},{id:'chair',quantity:1}]};const pack={id:'pack',active:true,isPackage:true,components:[{id:'chair',quantity:4}]};assert.throws(()=>checkReservation(r,[p,pack],[]),/5 ønsket/);});
test('replacements recalculate using rental days and preserve original identity',()=>{const r=record(),alt={...p,id:'alt',name:'Alternativ',price:70};const out=editWorkflow(r,{...r,lines:[{...r.lines[0],id:'alt',review:'alternative'}]},[p,alt]);assert.equal(out.lines[0].total,560);assert.equal(out.lines[0].originalId,'chair');assert.equal(out.deliveryDate,'2026-12-04');});
test('unchanged prices preserved; unknown prices and unchecked lines cannot send',()=>{const r=record();assert.equal(editWorkflow(r,r,[p]).lines[0].total,800);assert.throws(()=>validateSend(r),/Kontroller/);const ready={...r,lines:r.lines.map(l=>({...l,review:'ok'}))};assert.doesNotThrow(()=>validateSend(ready));assert.throws(()=>validateSend({...ready,transport:null}));});
test('document escapes free text, links to actual products and includes explicit inclusive total',()=>{const r=record();r.intro='<script>bad</script>';const doc=workflowEmail({workflow:r,lines:r.lines,documentType:'offer'});assert.ok(doc.html.includes('&lt;script&gt;'));assert.ok(doc.html.includes('produkt=chair'));assert.ok(doc.html.includes('Totalt inkl. mva.'));assert.ok(doc.text.includes('04.12.2026'));assert.ok(doc.subject.includes('Leietilbud'));});
test('invalid or excessive rental periods fail before calculating prices',()=>{const r=record();assert.throws(()=>editWorkflow(r,{...r,end:'9999-12-31'},[p]),/1–365/);});
test('workflow document uses existing SMTP queue, recipient and stable message id',async()=>{const {createSubmissionSender}=await import('../server/submissions.mjs');const r=record(),job={id:'doc-id',channel:'customer',snapshot:{email:r.email,documentType:'confirmation',workflow:r,lines:r.lines}};let result,message;const sender=createSubmissionSender({SMTP_PASS:'fake'}, {enabled:true,pendingEnquiryMail:async()=>[job],claimEnquiryMail:async()=>true,finishEnquiryMail:async(...args)=>{result=args;}},async m=>{message=m;return {accepted:[r.email]};});await sender.flush();sender.close();assert.equal(message.to,r.email);assert.match(message.subject,/Ordrebekreftelse/);assert.equal(message.messageId,'<doc-id.customer@konseptuell.no>');assert.equal(result[2],'sent');});
test('editing a confirmed draft leaves the old reservation interval effective',()=>{const r={...record(),reserved:true,reservation:{start:'2026-12-04',end:'2026-12-07'},requirements:[{id:'chair',quantity:4}],deliveryDate:'2027-01-01',pickupDate:'2027-01-04'};assert.equal(reservedQuantity([r],'chair','2026-12-05','2026-12-06'),4);assert.equal(reservedQuantity([r],'chair','2027-01-01','2027-01-04'),0);});
test('additional products can be inserted and old ones removed',()=>{const r=record(),input={...r,lines:[{key:'new-123',id:'chair',quantity:2,review:'ok'}]},next=editWorkflow(r,input,[p]);assert.equal(next.lines.length,1);assert.equal(next.lines[0].total,400);assert.equal(next.lines[0].originalName,'Stol');});
test('updated confirmation explicitly replaces previous version',()=>{const r={...record(),changeReason:'To ekstra stoler'};const doc=workflowEmail({workflow:r,lines:r.lines,documentType:'confirmation',version:2});assert.match(doc.subject,/Oppdatert ordrebekreftelse/);assert.match(doc.html,/Versjon 2/);assert.match(doc.text,/To ekstra stoler/);});
test('replacement with quote-only product never silently becomes free',()=>{const r=record(),quote={...p,id:'quote',priceOnRequest:true};const n=editWorkflow(r,{...r,lines:[{...r.lines[0],id:'quote',review:'alternative'}]},[p,quote]);assert.equal(n.lines[0].total,null);assert.throws(()=>validateSend(n),/Kontroller/);});
test('second offer refers to previous offer, not an order confirmation',()=>{const r=record(),mail=workflowEmail({workflow:r,lines:r.lines,documentType:'offer',version:2});assert.match(mail.text,/erstatter tidligere tilbud/);assert.doesNotMatch(mail.text,/erstatter tidligere ordrebekreftelse/);});
test('missing original plus replacement persists the explanation through saving and reprices the alternative',()=>{
 const r=record(),alt={...p,id:'alt',name:'Alternativ stol',price:70};
 const next=editWorkflow(r,{...r,lines:[{...r.lines[0],id:'alt',review:'alternative',originalMissing:true}]},[p,alt]);
 assert.equal(next.lines[0].originalMissing,true);assert.equal(next.lines[0].total,560);
 const saved=editWorkflow(next,next,[p,alt]);const mail=workflowEmail({workflow:saved,lines:saved.lines,documentType:'offer'});
 assert.match(mail.text,/Av Stol har vi dessverre ikke ønsket antall/);assert.match(mail.text,/Alternativ stol \(4 stk\.\)/);assert.match(mail.html,/Erstatter Stol/);assert.doesNotThrow(()=>validateSend(saved));
 const restored=editWorkflow(saved,{...saved,lines:saved.lines.map(l=>({...l,id:'chair',review:'ok'}))},[p,alt]);assert.equal(restored.lines[0].originalMissing,false);
});
test('ordinary replacement does not claim the original is unavailable',()=>{const r=record(),alt={...p,id:'alt',name:'Alternativ'};const next=editWorkflow(r,{...r,lines:[{...r.lines[0],id:'alt',review:'alternative'}]},[p,alt]);const mail=workflowEmail({workflow:next,lines:next.lines,documentType:'offer'});assert.doesNotMatch(mail.text,/dessverre/);assert.match(mail.text,/alternativ til Stol/);});
test('email follows product, price, delivery and payment sections with correct totals',()=>{const r={...record(),discount:100};const mail=workflowEmail({workflow:r,lines:r.lines,documentType:'offer',logoSrc:'cid:konseptuell-logo'});assert.match(mail.html,/src="cid:konseptuell-logo"/);assert.match(mail.html,/BILDE/);assert.match(mail.html,/ANTALL/);const headings=['Oversikt over produktene','Prisoversikt','Levering og henting','Reservasjon og betaling'];for(let i=1;i<headings.length;i++)assert.ok(mail.html.indexOf(headings[i])>mail.html.indexOf(headings[i-1]));assert.match(mail.text,/3\s?190,00/);assert.match(mail.text,/Andreas Bygdås/);});

test('default copy handles weekend logistics, ordinary dates and explicit override',async()=>{const {workflowCopy}=await import('../server/enquiry-workflow.mjs');const r=record();const copy=workflowCopy(r);assert.match(copy.intro,/5.–6. desember/);assert.match(copy.logistics,/fredag 4. desember/);assert.match(copy.logistics,/mandag 7. desember/);assert.match(copy.logistics,/ingen ekstra kostnader/);assert.match(copy.payment,/i forbindelse med levering/);assert.doesNotMatch(workflowCopy({...r,start:'2026-12-08',end:'2026-12-09'}).logistics,/helgen|ingen ekstra/);assert.equal(workflowCopy({...r,logistics:'Levering kl. 14 etter avtale'}).logistics,'Levering kl. 14 etter avtale');});

test('retention waits for confirmed return, then counts 30 days from actual closure',async()=>{const {workflowExpired}=await import('../server/enquiry-workflow.mjs');const now=Date.parse('2027-02-01T12:00:00Z');const old=new Date(now-30*86400000).toISOString();assert.equal(workflowExpired({...record(),status:'accepted'},now),false);assert.equal(workflowExpired({...record(),status:'cancelled',closedAt:old},now),true);assert.equal(workflowExpired({...record(),status:'completed',returnedAt:old},now),true);assert.equal(workflowExpired({...record(),status:'completed',returnedAt:new Date(now-30*86400000+1).toISOString()},now),false);assert.equal(workflowExpired({...record(),status:'confirmed',pickupDate:'2026-12-07'},now),false);});

test('new weekend enquiry defaults transport to Friday and Monday while pricing dates stay unchanged',()=>{const r=workflowRecord(snapshot);assert.equal(r.start,'2026-12-05');assert.equal(r.end,'2026-12-06');assert.equal(r.deliveryDate,'2026-12-04');assert.equal(r.pickupDate,'2026-12-07');const next=editWorkflow(r,{...r,deliveryDate:'2026-12-03',pickupDate:'2026-12-08'},[p]);assert.equal(next.deliveryDate,'2026-12-03');assert.equal(next.pickupDate,'2026-12-08');});
test('weekend defaults cover single weekend days and keep weekday boundaries',async()=>{const {defaultTransportDates}=await import('../public/admin/transport-dates.js');for(const day of ['2026-12-05','2026-12-06'])assert.deepEqual(defaultTransportDates(day,day),{deliveryDate:'2026-12-04',pickupDate:'2026-12-07'});assert.deepEqual(defaultTransportDates('2026-12-04','2026-12-06'),{deliveryDate:'2026-12-04',pickupDate:'2026-12-07'});assert.deepEqual(defaultTransportDates('2026-12-08','2026-12-09'),{deliveryDate:'2026-12-08',pickupDate:'2026-12-09'});});
test('editable copy matches email and custom introduction replaces generated alternative paragraphs',async()=>{const {workflowCopy}=await import('../public/admin/offer-copy.js');const r={...record(),intro:'',logistics:'Levering etter avtale med resepsjonen.',lines:record().lines.map(l=>({...l,id:'alt',name:'Alternativ stol',review:'alternative',originalMissing:true}))};const copy=workflowCopy(r);const mail=workflowEmail({workflow:r,lines:r.lines,documentType:'offer'});assert.ok(mail.text.includes(copy.intro));assert.ok(mail.text.includes(copy.logistics));assert.ok(mail.text.includes(copy.payment));const edited={...r,intro:'Vi har kun én stol, men foreslår to andre.'};const custom=workflowEmail({workflow:edited,lines:edited.lines,documentType:'offer'});assert.match(custom.text,/Vi har kun én stol/);assert.doesNotMatch(custom.text,/Vi kan imidlertid tilby/);});
test('confirmation confirms actual order without offer availability or replacement sales copy',()=>{const r={...record(),intro:'Vi kan imidlertid tilby et alternativ.',lines:record().lines.map(l=>({...l,id:'replacement',name:'Avtalt nattbord',originalName:'Utsolgt nattbord',originalMissing:true,review:'alternative'}))};const doc=workflowEmail({workflow:r,lines:r.lines,documentType:'confirmation'});assert.match(doc.text,/Takk for bestillingen/);assert.match(doc.text,/Avtalt nattbord/);assert.doesNotMatch(doc.text,/Vi kan imidlertid|Utsolgt nattbord|Erstatter|Frem til dette/);assert.doesNotMatch(doc.html,/Utsolgt nattbord|Vi kan imidlertid/);});
test('confirmation supports its own introduction and explicit changes alongside current quantities',()=>{const r={...record(),confirmationIntro:'Takk for aksepten. Her er avtalt ordre.',changeReason:'Lagt til to stoler',lines:record().lines.map(l=>({...l,quantity:6}))};const doc=workflowEmail({workflow:r,lines:r.lines,documentType:'confirmation'});assert.match(doc.text,/Her er avtalt ordre/);assert.match(doc.html,/Endringer i bestillingen/);assert.match(doc.text,/Lagt til to stoler/);assert.match(doc.text,/6 stk/);});
test('only sent offer includes acceptance link, confirmations do not invite acceptance',()=>{const r=record(),acceptUrl='https://konseptuell.no/aksepter-tilbud.html?token=test';const offer=workflowEmail({workflow:r,lines:r.lines,documentType:'offer',acceptUrl});assert.match(offer.html,/Svar på tilbudet<\/a>/);assert.ok(offer.text.includes(acceptUrl));const confirmed=workflowEmail({workflow:r,lines:r.lines,documentType:'confirmation',acceptUrl});assert.ok(!confirmed.html.includes(acceptUrl));assert.ok(!confirmed.text.includes(acceptUrl));const notice=workflowEmail({workflow:r,email:r.email,documentType:'acceptance'});assert.match(notice.subject,/Tilbud akseptert/);assert.match(notice.text,/kunde@example.com/);assert.match(notice.html,/Åpne henvendelsen/);});
test('customer acceptance notification is sent only to internal mailbox',async()=>{const {createSubmissionSender}=await import('../server/submissions.mjs');const r=record();let message;const sender=createSubmissionSender({SMTP_PASS:'fake'},{enabled:true,pendingEnquiryMail:async()=>[{id:'acceptance-notice',channel:'internal',snapshot:{email:r.email,documentType:'acceptance',workflow:r,lines:[]}}],claimEnquiryMail:async()=>true,finishEnquiryMail:async()=>{}},async m=>{message=m;return {accepted:['post@konseptuell.no']};});await sender.flush();sender.close();assert.equal(message.to,'post@konseptuell.no');assert.match(message.subject,/Tilbud akseptert/);assert.equal(message.replyTo.address,r.email);});
test('self pickup carries warehouse details and zero transport without delivery-to-home language',()=>{const r=workflowRecord({...snapshot,address:'Sensitive home address',delivery:{label:'Henter og returnerer selv',total:0}});assert.equal(r.deliveryMode,'pickup');assert.equal(r.deliveryAddress,'');const doc=workflowEmail({workflow:r,lines:r.lines,documentType:'offer'});assert.match(doc.html,/Segelckes vei 15/);assert.match(doc.html,/Uthenting og retur/);assert.doesNotMatch(doc.html,/Sensitive home address|tilgang til boligen|08.00–12.00/);const changed=editWorkflow({...r,transport:2000},r,[p]);assert.equal(changed.transport,0);});
test('delivery address is escaped in email and missing address prevents sending',()=>{const r={...record(),deliveryMode:'delivery',deliveryAddress:'Test <gate> 1, 2010 Strømmen',lines:record().lines.map(l=>({...l,review:'ok'}))};const doc=workflowEmail({workflow:r,lines:r.lines,documentType:'confirmation'});assert.match(doc.html,/Test &lt;gate&gt;/);assert.throws(()=>validateSend({...r,deliveryAddress:''}),/adresse/);});
test('generated decor packages show a decor picture without an invalid product link in both documents',()=>{const r=record(),decor={id:'decor_obj_example',name:'Dekorpakke til Ståbord VERTICUS, eik/hvit',quantity:2,total:400};for(const documentType of ['offer','confirmation']){const doc=workflowEmail({workflow:{...r,lines:[decor,...r.lines]},lines:[decor,...r.lines],documentType});assert.match(doc.html,/addon-decor\.png/);assert.ok(doc.html.includes(decor.name));assert.doesNotMatch(doc.html,/produkt=decor_obj_example/);assert.match(doc.html,/produkt=chair/);}const prepared=workflowRecord({...snapshot,lines:[decor]});assert.equal(prepared.lines[0].image,'/assets/addon-decor.png');});
test('offer and confirmation SMTP messages include the frozen rental terms PDF',async()=>{const {rentalTermsSnapshot}=await import('../server/rental-terms-pdf.mjs');const {createSubmissionSender}=await import('../server/submissions.mjs');const r=record(),terms=rentalTermsSnapshot();for(const documentType of ['offer','confirmation']){let message;const sender=createSubmissionSender({SMTP_PASS:'fake'},{enabled:true,pendingEnquiryMail:async()=>[{id:'terms-document',channel:'customer',snapshot:{email:r.email,documentType,workflow:r,lines:r.lines,rentalTerms:terms}}],claimEnquiryMail:async()=>true,finishEnquiryMail:async()=>{}},async m=>{message=m;return {accepted:[r.email]};});await sender.flush();sender.close();const pdf=message.attachments.find(a=>a.contentType==='application/pdf');assert.ok(pdf);assert.equal(pdf.contentDisposition,'attachment');assert.ok(pdf.filename.includes(terms.version));assert.equal(pdf.content.subarray(0,5).toString(),'%PDF-');assert.match(message.text,/Vedlagt: Leiebetingelser/);}});

test('offer copy describes general shortage without claiming a remaining stock count',async()=>{const {workflowCopy}=await import('../public/admin/offer-copy.js');const r={...record(),intro:'',lines:[{originalId:'old',id:'new',originalName:'Hübsch Archive nattbord, natur',name:'Hübsch Merge nattbord, natur',quantity:2,originalQuantity:2,originalTotal:1000,total:760,originalAvailable:1,originalMissing:true,review:'alternative'}]};const text=workflowCopy(r).intro;assert.match(text,/Ett eller flere/);assert.doesNotMatch(text,/kun 1 stk|på lager/);assert.match(text,/Hübsch Merge nattbord, natur \(2 stk\.\)/);assert.match(text,/240 kr rimeligere/);});
test('bedding add-ons use the textile icon and never link to a standalone product page',()=>{const r=record(),addon={id:'obj_6d5d9d47eb1c46a282ee369da8928c35',name:'Full sengeoppredning, dobbel',image:'/assets/bed.jpg',quantity:1,total:500};for(const documentType of ['offer','confirmation']){const doc=workflowEmail({workflow:{...r,lines:[addon,...r.lines]},lines:[addon,...r.lines],documentType});assert.match(doc.html,/addon-pillow.png/);assert.ok(!doc.html.includes('produkt='+addon.id));assert.match(doc.html,/produkt=chair/);}assert.equal(workflowRecord({...snapshot,lines:[{...addon,addonFor:[{id:'bed'}]}]}).lines[0].isAddon,true);});
test('customer reply email escapes free text and distinguishes change requests from acceptance',()=>{const r=record(),doc=workflowEmail({documentType:'offer_response',responseDecision:'change',customerMessage:'<script>Extra chair</script>',email:r.email,workflow:r});assert.match(doc.subject,/ber om endring/);assert.match(doc.text,/Extra chair/);assert.ok(!doc.html.includes('<script>'));assert.match(doc.html,/&lt;script&gt;/);const declined=workflowEmail({documentType:'offer_response',responseDecision:'decline',customerMessage:'',email:r.email,workflow:r});assert.match(declined.subject,/Tilbud avslått/);});

test('missing selected after replacement explains original shortage, and alternative can clear that explanation',()=>{
 const r=record(),alt={...p,id:'alt',name:'Alternativ stol',price:70};
 const swapped=editWorkflow(r,{...r,lines:[{...r.lines[0],id:'alt',review:'alternative',originalMissing:false}]},[p,alt]);
 const missing=editWorkflow(swapped,{...swapped,lines:[{...swapped.lines[0],review:'missing',originalMissing:false}]},[p,alt]);
 assert.equal(missing.lines[0].originalMissing,true);assert.doesNotThrow(()=>validateSend(missing));
 const mail=workflowEmail({workflow:missing,lines:missing.lines,documentType:'offer'});assert.match(mail.text,/Av Stol har vi dessverre ikke ønsket antall tilgjengelig/);assert.match(mail.text,/Som alternativ kan vi tilby Alternativ stol/);
 const ordinary=editWorkflow(missing,{...missing,lines:[{...missing.lines[0],review:'alternative',originalMissing:false}]},[p,alt]);assert.equal(ordinary.lines[0].originalMissing,false);assert.doesNotMatch(workflowEmail({workflow:ordinary,lines:ordinary.lines,documentType:'offer'}).text,/dessverre/);
 assert.throws(()=>validateSend({...r,lines:[{...r.lines[0],review:'missing'}]}),/Kontroller/);
});

test('friendly draft introduction counts exceptions while unresolved shortages stay explicit',async()=>{
 const {workflowCopy}=await import('../public/admin/offer-copy.js');const ready={id:'ready',originalId:'ready',name:'Bord',review:'ok'},shortage={id:'new',originalId:'old',name:'Ny stol',originalName:'Stol',quantity:2,review:'alternative',originalMissing:true};
 const copy=lines=>workflowCopy({...record(),intro:'',lines}).intro;
 assert.match(copy([ready,shortage]),/alle produktene tilgjengelig, med ett lite unntak\./);
 assert.match(copy([ready,shortage,{...shortage,id:'new2',originalId:'old2'}]),/med noen få unntak\./);
 assert.match(copy([ready,{...shortage,review:'missing'}]),/med ett lite unntak/);
 assert.match(copy([{...ready,review:'pending'},shortage]),/alle produktene tilgjengelig, med ett lite unntak/);
 assert.doesNotMatch(copy([{...ready,review:'missing'},shortage]),/kan bekrefte at vi har alle/);
 assert.throws(()=>validateSend({...record(),lines:[{...record().lines[0],review:'pending'},shortage]}),/Kontroller/);
 assert.doesNotMatch(copy([shortage]),/kan bekrefte at vi har alle/);
 const custom=workflowCopy({...record(),intro:'Min egen innledning',lines:[ready,shortage]}).intro;assert.equal(custom,'Min egen innledning');
});

test('only rental and proposal sources enter rental administration',async()=>{const {rentalWorkflowSource}=await import('../server/enquiry-workflow.mjs');for(const acquisition of ['rental','proposal',undefined])assert.equal(rentalWorkflowSource({kind:'rental',acquisition}),true);for(const acquisition of ['mixed','purchase'])assert.equal(rentalWorkflowSource({kind:'rental',acquisition}),false);assert.equal(rentalWorkflowSource({kind:'purchase'}),false);assert.equal(rentalWorkflowSource({kind:'rental',documentType:'offer'}),false);});

test('overdue unreturned stock blocks future dates until completed; future returns still use agreed dates',()=>{
 const r={...record(),status:'confirmed',reserved:true,reservation:{start:'2026-12-04',end:'2026-12-07'},requirements:[{id:'chair',quantity:2}]};
 assert.equal(reservedQuantity([r],'chair','2027-01-01','2027-01-02','','2026-12-08'),2);
 assert.equal(reservedQuantity([r],'chair','2027-01-01','2027-01-02','','2026-12-07'),0);
 assert.equal(reservedQuantity([r],'chair','2027-01-01','2027-01-02',r.id,'2026-12-08'),0);
 assert.equal(reservedQuantity([{...r,status:'completed',reserved:false}],'chair','2027-01-01','2027-01-02','','2026-12-08'),0);
});
test('return thank-you email uses configured review link and only embeds the logo',async()=>{
 const {createSubmissionSender}=await import('../server/submissions.mjs');const job={id:'return-test',channel:'customer',snapshot:{email:'test@example.invalid',documentType:'return',test:true,workflow:{id:'TEST'},lines:[{image:'/assets/not-needed.jpg'}]}};let message;const sender=createSubmissionSender({SMTP_PASS:'fake'},{enabled:true,pendingEnquiryMail:async()=>[job],claimEnquiryMail:async()=>true,finishEnquiryMail:async()=>{}},async m=>{message=m;return {accepted:[m.to]};});await sender.flush();sender.close();assert.match(message.subject,/^\[TEST\]/);assert.match(message.html,/https:\/\/g.page\/r\/CUl8nqQo3WHhECE\/review/);assert.match(message.text,/Ingen kundeordre er endret/);assert.equal(message.attachments.length,1);assert.equal(message.attachments[0].cid,'konseptuell-logo');
});

test('unchanged empty product price is recalculated for an enquiry with valid dates, while explicit prices remain',()=>{const r=record();r.lines[0].total=null;const next=editWorkflow(r,r,[p]);assert.equal(next.lines[0].total,800);assert.equal(editWorkflow(r,{...r,lines:[{...r.lines[0],total:123}]},[p]).lines[0].total,123);const quote={...p,priceOnRequest:true};assert.equal(editWorkflow(r,r,[quote]).lines[0].total,null);});
test('missing transport dates default from lease period, while manually specified transport dates persist',()=>{const r=record();const filled=editWorkflow(r,{...r,deliveryDate:'',pickupDate:''},[p]);assert.equal(filled.deliveryDate,'2026-12-04');assert.equal(filled.pickupDate,'2026-12-07');const explicit=editWorkflow(r,{...r,deliveryDate:'2026-12-03',pickupDate:'2026-12-08'},[p]);assert.equal(explicit.deliveryDate,'2026-12-03');assert.equal(explicit.pickupDate,'2026-12-08');const missing=editWorkflow({...r,start:'',end:'',deliveryDate:'',pickupDate:''},{...r,start:'',end:'',deliveryDate:'',pickupDate:''},[p]);assert.equal(missing.deliveryDate,'');assert.equal(missing.pickupDate,'');});

test('manual delivery today survives a weekend whose automatic Friday is already past',async()=>{const {transportDatesAfterPeriodChange}=await import('../public/admin/transport-dates.js');const previous={start:'2026-11-21',end:'2026-11-22'},r=record();const explicit=editWorkflow(r,{...r,...previous,deliveryDate:'2026-11-21',pickupDate:'2026-11-23'},[p]);assert.equal(explicit.deliveryDate,'2026-11-21');assert.equal(explicit.pickupDate,'2026-11-23');assert.equal(explicit.lines[0].total,800);const next={start:'2026-11-22',end:'2026-11-22',deliveryDate:'2026-11-21',pickupDate:'2026-11-23'};assert.deepEqual(transportDatesAfterPeriodChange(previous,next),{deliveryDate:'2026-11-21',pickupDate:'2026-11-23'});const auto={start:'2026-12-12',end:'2026-12-13',deliveryDate:'2026-11-20',pickupDate:'2026-11-23'};assert.deepEqual(transportDatesAfterPeriodChange(previous,auto),{deliveryDate:'2026-12-11',pickupDate:'2026-12-14'});});


test('legacy generated shortage introduction refreshes on editing while custom and sent copies remain intact',async()=>{
 const {workflowCopy,isLegacyGeneratedOfferIntro}=await import('../public/admin/offer-copy.js');
 const alt={...p,id:'merge',name:'Hübsch Merge nattbord, natur'};
 const base=record(),ordinary={...base.lines[0],review:'ok'};
 const replacement={...ordinary,key:'bedside',id:alt.id,name:alt.name,quantity:2,total:760,originalId:'archive',originalName:'Hübsch Archive nattbord, natur',originalQuantity:2,originalTotal:1000,review:'alternative',originalMissing:true};
 const legacy='Takk for hyggelig forespørsel om leie av møbler i perioden 5.–6. desember.\n\nVi har gått gjennom ønskelisten din. Ett eller flere av produktene er dessverre ikke tilgjengelige i ønsket antall. Vi har foreslått alternativer i oversikten nedenfor.\n\nAv Hübsch Archive nattbord har vi dessverre ikke ønsket antall tilgjengelig. Som alternativ kan vi tilby Hübsch Merge nattbord, natur (2 stk.). Dette alternativet er også 240 kr rimeligere enn det du opprinnelig valgte.';
 const r={...base,intro:legacy,lines:[ordinary,replacement]};
 assert.equal(isLegacyGeneratedOfferIntro(r),true);
 assert.equal(isLegacyGeneratedOfferIntro(r,legacy.replaceAll('\n',' ')),true);
 assert.equal(isLegacyGeneratedOfferIntro(r,legacy+' Ta kontakt før fredag.'),false);
 const edited=editWorkflow(r,r,[p,alt]);assert.equal(edited.intro,'');
 const copy=workflowCopy(edited).intro;assert.match(copy,/alle produktene tilgjengelig, med ett lite unntak/);assert.match(copy,/Hübsch Merge nattbord, natur \(2 stk.\)/);assert.match(copy,/240 kr rimeligere/);
 const custom=editWorkflow(r,{...r,intro:'Dette er min egen tekst.'},[p,alt]);assert.equal(custom.intro,'Dette er min egen tekst.');
 const historical=workflowEmail({workflow:r,lines:r.lines,documentType:'offer'});assert.match(historical.text,/Ett eller flere av produktene/);assert.doesNotMatch(historical.text,/med ett lite unntak/);
 const changed={...r,start:'2026-12-08',end:'2026-12-09',lines:[ordinary],history:[{type:'offer',document:{workflow:r}}]};assert.equal(isLegacyGeneratedOfferIntro(changed),true);
});

test('shortage replacement protects agreed price and passes savings to customer; alternatives use normal price',()=>{
 const r=record(),expensive={...p,id:'expensive',name:'Dyrere stol',price:200,weekPrice:600},cheaper={...p,id:'cheaper',name:'Rimeligere stol',price:50,weekPrice:150},products=[p,expensive,cheaper];
 for(const [product,missing,expected] of [[expensive,true,800],[cheaper,true,400],[expensive,false,1600]]){
  const updated=editWorkflow(r,{...r,lines:r.lines.map(l=>({...l,id:product.id,review:missing?'missing':'alternative',originalMissing:missing}))},products);
  assert.equal(updated.lines[0].total,expected);
  const saved=editWorkflow(updated,updated,products);assert.equal(saved.lines[0].total,expected);
 }
});
test('document product links carry purpose and price scope without exposing another chooser',()=>{
 for(const [scope,purpose] of [['standard','boligsalg'],['messe','fest']]){
  const r={...record(),scope,purpose},mail=workflowEmail({workflow:r,lines:r.lines,documentType:'confirmation'}),href=mail.html.match(/href="(https:\/\/konseptuell.no\/leieprodukt.html[^\"]+)"/)[1].replaceAll('&amp;','&'),url=new URL(href);
  assert.equal(url.searchParams.get('bruk'),purpose);assert.equal(url.searchParams.get('prisbruk'),scope);
 }
});

test('legacy calendar jobs are cancelled before SMTP, including retries',async()=>{
 const {createSubmissionSender}=await import('../server/submissions.mjs');
 let status,sendCount=0;
 const store={enabled:true,pendingEnquiryMail:async()=>[{id:'retired',channel:'internal',snapshot:{documentType:'transport_calendar'}}],claimEnquiryMail:async()=>true,finishEnquiryMail:async(_id,_channel,value)=>{status=value;}};
 const sender=createSubmissionSender({SMTP_PASS:'fake'},store,async()=>{sendCount++;});
 await sender.flush();assert.equal(sendCount,0);assert.equal(status,'cancelled');
});

test('business offers preserve net edits and round each displayed amount before summing',async()=>{
 const {offerAmount,offerPriceMode,storedOfferAmount,offerTotals}=await import('../public/admin/offer-prices.js');
 for(const purpose of ['messe','bedrift']){
  const draft={...record(),purpose},mode=offerPriceMode(draft);
  assert.equal(mode,'excl');
  const net=(v,old=null)=>storedOfferAmount(v,old,mode);
  assert.equal(net('0.02',0.02),0.02);
  const line={...draft.lines[0],quantity:2,total:net('514.23'),priceEdited:true,review:'ok'};
  const edited=editWorkflow(draft,{...draft,lines:[line],transport:net('81.17'),discount:net('12.39')},[p]);
  assert.equal(offerAmount(edited.lines[0].total,mode),514.23);
  assert.equal(offerTotals(edited,mode).total,583.01);
  const reopened=editWorkflow(edited,edited,[p]);
  assert.deepEqual(reopened.lines,edited.lines);
  const doc={workflow:reopened,lines:reopened.lines,documentType:'offer',priceMode:mode};
  for(const output of Object.values(workflowEmail(doc)).slice(1)){
   assert.match(output,/Totalt ekskl\. mva\./);
   for(const sum of ['514,23','81,17','12,39','583,01'])assert.ok(output.includes(sum));
   assert.doesNotMatch(output,/Totalt inkl\. mva\./);
  }
  assert.match(workflowEmail({...doc,priceMode:undefined}).text,/Totalt inkl\. mva\./);
  assert.equal(offerTotals({...edited,transport:null},mode).total,null);
  assert.equal(offerTotals({...edited,lines:[{total:0.02},{total:0.02}],discount:0,transport:0},mode).total,0.04);
 }
 assert.equal(offerPriceMode({...record(),purpose:'fest',scope:'messe'}),'incl');
});

test('offer and confirmation SMTP messages include the frozen purchase terms PDF',async()=>{const {rentalTermsSnapshot}=await import('../server/rental-terms-pdf.mjs');const {createSubmissionSender}=await import('../server/submissions.mjs');const {purchaseTerms}=await import('../server/purchase-workflow.mjs');const {defaultSettings}=await import('../public/site-settings.js');const r={...record(),kind:'purchase'},terms=purchaseTerms(r,defaultSettings);for(const documentType of ['offer','confirmation']){let message;const sender=createSubmissionSender({SMTP_PASS:'fake'},{enabled:true,pendingEnquiryMail:async()=>[{id:'terms-document',channel:'customer',snapshot:{email:r.email,acceptUrl:"https://konseptuell.no/aksepter-tilbud.html#token=example",documentType,workflow:r,lines:r.lines,rentalTerms:terms}}],claimEnquiryMail:async()=>true,finishEnquiryMail:async()=>{}},async m=>{message=m;return {accepted:[r.email]};});await sender.flush();sender.close();const pdf=message.attachments.find(a=>a.contentType==='application/pdf');assert.ok(pdf);assert.equal(pdf.contentDisposition,'attachment');assert.ok(pdf.filename.includes(terms.version));assert.equal(pdf.content.subarray(0,5).toString(),'%PDF-');assert.match(message.text,/Kjøpsvilkår og angrerettskjema/);assert.match(pdf.filename,/Kjopsvilkar/);assert.equal(message.html.includes('#token=example'),documentType==='offer');}});

test('purchase previews recover missing catalogue images and show freight, prices and delivery in the offer and confirmation',async()=>{
 const {purchaseRecord,editPurchase,purchaseEmail}=await import('../server/purchase-workflow.mjs');
 const r=purchaseRecord({id:'sample',kind:'purchase',lines:[{id:'desk',quantity:2,total:8198,name:'Bord & stol'}]});
 const workflow=editPurchase(r,{lines:r.lines,transport:350,deliveryTime:'12 virkedager'},[{id:'desk',image:'/assets/heritage-sofabord-produkt.jpg'}]);
 for(const documentType of ['offer','confirmation']){
  const {html,text}=purchaseEmail({documentType,workflow,lines:workflow.lines});
  assert.match(html,/heritage-sofabord-produkt.jpg/);assert.match(html,/kjopsprodukt.html\?produkt=desk/);
  assert.match(html,/Oversikt over produktene/);assert.match(html,/Prisoversikt/);
  for(const source of [html,text]){
   const plain=source.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
   assert.match(plain,/2 stk. × 4 099 kr/);assert.match(plain,/Frakt:? 350 kr/);
   assert.match(plain,/Totalt inkl. mva.:? 8 548 kr/);assert.match(plain,/12 virkedager/);
  }
  assert.match(purchaseEmail({documentType,workflow,lines:[{...workflow.lines[0],imageSrc:'cid:product-0'}]}).html,/src="cid:product-0"/);
 }
});

test('Unchanged rent belongs to the replacement row even with a custom offer introduction',()=>{
 const r=record(),alt={...p,id:'alt',name:'Alternativ stol',price:150};
 const saved=editWorkflow(r,{...r,lines:[{...r.lines[0],id:'alt',review:'alternative',originalMissing:true}]},[p,alt]);
 const render=(intro,changes={},documentType='offer')=>{
  const lines=[{...saved.lines[0],...changes},r.lines[0]];
  return workflowEmail({workflow:{...saved,lines,intro},lines,documentType});
 };
 for(const intro of ['','Takk for praten.']){
  const doc=render(intro);
  assert.ok(doc.html.includes(intro));
  assert.match(doc.html,/Erstatter Stol\.<\/span><br><strong[^>]*>Uendret leiepris<\/strong>/);
  assert.match(doc.text,/Alternativ stol · 4 stk\. · Erstatter Stol · Uendret leiepris/);
  assert.equal(doc.html.split('Uendret leiepris').length,2);
 }
 for(const doc of [render('',{},'confirmation'),...[{total:700},{total:900},{quantity:3},{originalTotal:null},{id:'chair'}].map(c=>render('',c))]){
  assert.doesNotMatch(doc.html+doc.text,/Uendret leiepris/);
 }
});

test('Rental email product rows keep quantity below details without media queries and restore desktop columns',()=>{
 const r=record(),lines=[{...r.lines[0],image:'/assets/example.jpg',name:'Sofabord i natur eik',quantity:4}];
 for(const documentType of ['offer','confirmation']){
  const {html}=workflowEmail({workflow:{...r,lines},lines,documentType});
  const section=html.split('Oversikt over produktene</h2>')[1].split('Prisoversikt</h2>')[0];
  assert.match(section,/@media screen and \(min-width:521px\)/);
  assert.match(section,/\.rent-lines \.rent-qty\{display:table-cell!important/);
  const fallback=section.replace(/<style>[\s\S]*?<\/style>/g,'');
  assert.match(fallback,/<thead style="display:none">/);
  assert.match(fallback,/class="rent-photo" valign="top"[^>]*><img width="52"/);
  assert.match(fallback,/class="rent-info" style="display:block[^>]*><strong>Sofabord i natur eik<\/strong>/);
  assert.match(fallback,/class="rent-qty" style="display:block[^>]*>4 stk\.<\/td>/);
  assert.equal(fallback.match(/4 stk\./g).length,1);
 }
});

test('Purchase offer and confirmation keep unit price and sum legible when mobile mail strips stylesheets',()=>{
 const lines=[{id:'chair',name:'Spisestol',quantity:2,total:7898,image:'/assets/chair.jpg'}];
 const workflow={kind:'purchase',lines,discount:0,transport:490,logistics:'Ønsker levering'};
 for(const documentType of ['offer','confirmation']){
  const {html}=workflowEmail({workflow,lines,documentType});
  const section=html.split('Oversikt over produktene</h2>')[1].split('Prisoversikt</h2>')[0];
  assert.match(section,/@media screen and \(min-width:521px\)/);
  assert.match(section,/\.purchase-lines \.purchase-sum\{width:31%!important;padding:10px 6px!important;text-align:right/);
  const mobile=section.replace(/<style>[\s\S]*?<\/style>/g,'').replace(/\s+/g,' ');
  assert.match(mobile,/<thead style="display:none">/);
  assert.match(mobile,/class="purchase-photo" valign="top".*<img width="52"/);
  assert.match(mobile,/class="purchase-info" style="display:block.*Spisestol.*2 stk. × 3 949 kr/);
  assert.match(mobile,/class="purchase-sum" style="display:block[^>]*>7 898 kr<\/td>/);
  assert.equal(mobile.match(/7 898 kr/g).length,1);
 }
});
