import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';
import {editPurchase} from '../server/purchase-workflow.mjs';
import {workflowEmail} from '../server/enquiry-workflow.mjs';
import {createSubmissionSender} from '../server/submissions.mjs';
import {offerTransport,purchaseTransport} from '../server/offer-transport.mjs';
import {workflowCopy} from '../public/admin/offer-copy.js';
const r={id:'example',kind:'rental',email:'test@example.invalid',start:'2026-12-16',end:'2026-12-18',deliveryDate:'2026-12-16',pickupDate:'2026-12-18',deliveryMode:'delivery',deliveryAddress:'Eksempelgata 1, 0001 Oslo',billingAddress:'Eksempelgata 1  0001 Oslo',lines:[{name:'Bord',id:'table',quantity:1,total:740}],discount:0,transport:50};
const snapshot=(changes={},documentType='offer')=>({workflow:{...r,...changes},lines:r.lines,email:r.email,documentType});
const section=(changes,type)=>offerTransport(snapshot(changes,type)).html;
test('The address, date, time and access notice are shown once per applicable visit',()=>{
 const html=section();
 assert.match(html,/Samme adresse brukes til fakturering/);
 assert.equal(html.match(/Eksempelgata/g).length,1);
 assert.equal(html.match(/Onsdag 16\. desember 2026/g).length,1);
 assert.equal(html.match(/Fredag 18\. desember 2026/g).length,1);
 assert.equal(html.match(/Kl\. 08\.00–12\.00/g).length,2);
 assert.match(html,/tilgang til boligen begge dager/);
 assert.doesNotMatch(html,/Vi leverer og henter på hverdager/);
 assert.doesNotMatch(offerTransport(snapshot()).text,/Vi leverer og henter på hverdager/);
 assert.doesNotMatch(html,/<svg|box-shadow/);
 assert.equal(html,section({},'confirmation'));
 assert.equal(html,section({logistics:workflowCopy(r).logistics}));
 const adjusted=section({logistics:workflowCopy(r).logistics.replace('08.00–12.00','13.30–16.00')});
 assert.equal(adjusted.match(/Kl. 13\.30–16\.00/g).length,2);
 assert.doesNotMatch(adjusted,/08\.00–12\.00/);
 assert.doesNotMatch(section({billingAddress:''}),/fakturering/);
 const distinct=section({billingAddress:'Firma <AS>',pickupAddress:'Bakgata 8'});
 assert.match(distinct,/Henteadresse.*Bakgata 8/);assert.match(distinct,/Fakturaadresse: Firma &lt;AS&gt;/);
 assert.doesNotMatch(distinct,/Samme adresse|<AS>/);
});
test('Warehouse appointments, mixed transport and custom agreements do not promise a conflicting window',()=>{
 const self=section({deliveryMode:'pickup',pickupTime:'09:15',returnTime:'15:45'});
 assert.match(self,/Kl\. 09\.15/);assert.match(self,/Kl\. 15\.45/);assert.match(self,/Segelckes vei/);
 assert.doesNotMatch(self,/tilgang til|offer-key|08\.00–12\.00/);
 assert.match(section({deliveryMode:'pickup'}),/Velges ved aksept/);
 assert.doesNotMatch(section({deliveryMode:'pickup'},'confirmation'),/Velges ved aksept/);
 for(const deliveryMode of ['deliveryOnly','collectionOnly']){
  const html=section({deliveryMode,pickupTime:'10:00',returnTime:'14:15'});
  assert.match(html,deliveryMode==='deliveryOnly'?/Kl\. 14\.15/:/Kl\. 10\.00/);
  assert.equal(html.match(/08\.00–12\.00/g).length,1);
  assert.match(html,/Segelckes vei/);assert.doesNotMatch(html,/begge dager/);
 }
 const custom=section({logistics:'Avtalt mellom 14.00 og 16.00 <port A>'});
 assert.match(custom,/14\.00 og 16\.00 &lt;port A&gt;/);assert.doesNotMatch(custom,/08\.00–12\.00/);
 assert.doesNotMatch(section({deliveryMode:'undecided'}),/08\.00–12\.00|tilgang til/);
 const weekend=section({start:'2026-12-05',end:'2026-12-06',deliveryDate:'2026-12-04',pickupDate:'2026-12-07'});
 assert.match(weekend,/uten ekstra kostnader/);assert.equal(weekend.match(/4\. desember/g).length,1);
});
const purchase=(logistics,type)=>snapshot({kind:'purchase',deliveryMode:'sale',logistics,deliveryTime:'2–3 uker',returnCost:'300 kr',billingAddress:''},type);
test('Purchase documents show one shipping or pickup arrangement, retaining custom instructions',()=>{
 for(const type of ['offer','confirmation']){
  for(const pickup of [false,true]){
   const data=purchase(pickup?'Henter selv etter avtale':'Ønsker levering',type);
   const {html,text}=workflowEmail(data);
   for(const source of [html,text]){
    assert.match(source,pickup?/Hentested/:/Leveringsadresse/);
    assert.match(source,pickup?/Hentetid/:/Leveringstid/);
    assert.equal(source.match(/2–3 uker/g).length,1);
    assert.equal(source.match(/Eksempelgata/g).length,1);
    assert.match(source,/Retur ved angrerett: 300 kr/);
    assert.doesNotMatch(source,/offer-return|offer-key|tilgang til boligen|Dato avtales|hverdager|08.00–12.00/);
   }
   assert.match(html,pickup?/Egen henting/:/Levering/);
   assert.match(html,pickup?/offer-pickup.png/:/offer-truck.png/);
   assert.doesNotMatch(html,pickup?/Leveringsadresse|Leveringstid|offer-truck/:/Hentested|Hentetid|offer-pickup/);
  }
 }
 const data=purchase('Egen henting ved <port 3>','offer');
 data.workflow.deliveryTime='Torsdag kl. 13.15';
 const {html}=workflowEmail(data);
 assert.match(html,/Hentetid/);assert.match(html,/Torsdag kl. 13.15/);assert.match(html,/ved &lt;port 3&gt;/);
 assert.doesNotMatch(html,/<port 3>/);
});
test('Preview and queued messages share markup and use the same transparent PNGs',async()=>{
 for(const type of ['offer','confirmation']){
  for(const data of [snapshot({},type),purchase('Ønsker levering',type),purchase('Henter selv etter avtale',type)]){
  const preview=workflowEmail(data);
  let sent;
  const job={id:'test',channel:'customer',snapshot:data};
  const sender=createSubmissionSender({SMTP_PASS:'fake'},{enabled:true,pendingEnquiryMail:async()=>[job],claimEnquiryMail:async()=>true,finishEnquiryMail:async()=>{}},async m=>{sent=m;return {accepted:[r.email]};});
  try{await sender.flush();}finally{sender.close();}
  const icons=sent.attachments.filter(a=>a.filename.startsWith('offer-'));
  assert.equal(icons.length,data.workflow.kind==='purchase'?2:4);
  let html=sent.html;
  for(const a of icons){
   assert.equal(a.contentDisposition,'inline');assert.equal(a.contentType,'image/png');
   assert.ok(html.includes('cid:'+a.cid));
   assert.deepEqual(a.content,await readFile(new URL('../public/assets/'+a.filename,import.meta.url)));
   assert.equal((await sharp(a.content).metadata()).hasAlpha,true);
   html=html.replace('cid:'+a.cid,'https://konseptuell.no/assets/'+a.filename);
  }
  assert.equal(html.replace('cid:konseptuell-logo','https://konseptuell.no/assets/konseptuell-leie-og-kjop-logo.png'),preview.html);
  assert.equal(sent.text,preview.text);
  }
 }
});

test('Transport rows work without media queries and match across purchase offers and confirmations',()=>{
 for(const type of ['offer','confirmation']){
  for(const deliveryMode of ['delivery','pickup','deliveryOnly','collectionOnly','undecided']){
   const html=section({deliveryMode},type).replace(/<style>[^<]*<\/style>/g,'');
   const rows=html.split('<tr class="transport-row">').slice(1);
   assert.equal(rows.length,3);
   assert.match(rows[0],/offer-pin.png/);
   assert.match(rows[1],/offer-truck.png[\s\S]*Onsdag 16. desember 2026/);
   assert.match(rows[2],/offer-return.png[\s\S]*Fredag 18. desember 2026/);
   assert.doesNotMatch(html,/width="50%"|border-left/);
  }
 }
 for(const choice of ['Henter selv etter avtale','Ønsker levering']){
  const offer=workflowEmail(purchase(choice,'offer')).html;
  assert.equal(offer.match(/class="transport-row"/g).length,2);
  assert.doesNotMatch(offer,/class="transport-time"|offer-return/);
  const confirmation=workflowEmail(purchase(choice,'confirmation')).html;
  const panel=purchaseTransport(purchase(choice,'offer'));
  assert.deepEqual(purchaseTransport(purchase(choice,'confirmation')),panel);
  assert.ok(offer.includes(panel.html));
  assert.ok(confirmation.includes(panel.html));
  const fallback=confirmation.replace(/<style>[^<]*<\/style>/g,'');
  assert.equal(fallback.match(/class="transport-row"/g).length,2);
  assert.doesNotMatch(fallback,/class="transport-time"|offer-return/);
 }
});

test('Purchase timing is optional per line, validated and inherited when cleared',()=>{
 const order={...purchase('Levering','offer').workflow,lines:[{...r.lines[0],key:'0'}]};
 const draft=editPurchase(order,{lines:[{...order.lines[0],deliveryTime:'  6 uker '}]});
 assert.equal(draft.deliveryPlan,'together');
 assert.equal(editPurchase(draft,{lines:order.lines}).lines[0].deliveryTime,'6 uker');
 assert.equal(editPurchase(draft,{lines:[{...order.lines[0],deliveryTime:''}]}).lines[0].deliveryTime,'');
 assert.throws(()=>editPurchase(order,{deliveryPlan:'invalid'}),/leveringsvalget/);
 for(const deliveryTime of [42,'x'.repeat(151)])assert.throws(()=>editPurchase(order,{lines:[{...order.lines[0],deliveryTime}]}),/leveringstid/);
});
test('Purchase documents show exceptions once and distinguish grouped and split orders, including pickup',()=>{
 for(const type of ['offer','confirmation'])for(const pickup of [true,false])for(const deliveryPlan of ['together','split']){
  const data=purchase(pickup?'Henter selv':'Levering',type);
  data.workflow.deliveryPlan=deliveryPlan;
  data.lines=data.workflow.lines=['','2–3 uker','6 uker <test>'].map((deliveryTime,i)=>({...r.lines[0],name:'Bord '+i,deliveryTime}));
  const {html,text}=workflowEmail(data);
  for(const source of [html,text]){
   assert.equal(source.match(/2–3 uker/g).length,deliveryPlan==='split'?2:1);
   if(deliveryPlan==='split'){
    assert.doesNotMatch(source,/Øvrige varer/);
    assert.match(source,pickup?/Varene kan hentes fortløpende etter oppgitte hentetider\./:/Varene leveres fortløpende etter oppgitte leveringstider\./);
   }else assert.match(source,/Øvrige varer: 2–3 uker/);
   assert.equal(source.match(/6 uker/g).length,1);
   assert.match(source,deliveryPlan==='split'?(pickup?/Henting i flere omganger/:/Dellevering/):/når alle varene er klare/);
   assert.match(source,deliveryPlan==='split'?(pickup?/Hentetid: 6 uker/:/Leveringstid: 6 uker/):/Klar for (levering|henting): 6 uker/);
  }
  assert.match(html,/6 uker &lt;test&gt;/);assert.doesNotMatch(html,/<test>/);
 }
});

test('A shared estimate is not promised when every item has its own time',()=>{
 const data=purchase('Levering','offer');
 data.workflow.deliveryPlan='together';
 data.lines=data.workflow.lines=[{...r.lines[0],deliveryTime:'6 uker'}];
 const {html,text}=workflowEmail(data);
 for(const body of [html,text]){
  assert.doesNotMatch(body,/2–3 uker/);
  assert.match(body,/Samlet levering når alle varene er klare/);
  assert.match(body,/Klar for levering: 6 uker/);
 }
});

test('Split orders show the common time on each product even without overrides',()=>{
 for(const type of ['offer','confirmation']){
  const data=purchase('Levering til døren',type);
  data.workflow.deliveryPlan='split';
  data.lines=data.workflow.lines=['Bord','Stol'].map(name=>({...r.lines[0],name}));
  const {html,text}=workflowEmail(data);
  for(const name of ['Bord','Stol']){
   assert.match(html,new RegExp(name+'</strong><div[^>]*>Leveringstid: 2–3 uker</div>'));
   assert.ok(text.includes(name+' · Leveringstid: 2–3 uker'));
  }
  for(const source of [html,text]){
   assert.match(source,/Dellevering/);assert.match(source,/Levering til døren/);
   assert.equal(source.match(/2–3 uker/g).length,2);
  }
 }
});
