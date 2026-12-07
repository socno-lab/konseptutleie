import test from 'node:test';
import assert from 'node:assert/strict';
import {effectiveReview,agreementBaseline,agreementChanges} from '../public/admin/enquiry-overview.js';
const a={key:'a',id:'x',name:'Stol',quantity:2,total:300};
const b={key:'b',id:'x',name:'Stol',quantity:4,total:600};
const offer={type:'offer',id:'offer',document:{workflow:{lines:[a]}}};
const sent={type:'confirmation',id:'sent',document:{workflow:{lines:[a,b]}}};
const queued={type:'confirmation',id:'new',document:{workflow:{lines:[b]}}};
const r={kind:'rental',status:'confirmed',acceptedOfferId:'offer',history:[offer,sent,queued]};
test('Compare with accepted offer until the customer actually receives a confirmation',()=>{
 assert.equal(agreementBaseline({...r,status:'accepted'},[]).data,offer.document.workflow);
 assert.equal(agreementBaseline(r,[{reference:'sent',channel:'internal',status:'sent'}]).data,offer.document.workflow);
 assert.equal(agreementBaseline(r,[{reference:'sent',channel:'customer',status:'sent'}]).data,sent.document.workflow);
 assert.equal(agreementBaseline({...r,kind:'purchase'},[]),null);
 assert.equal(agreementBaseline({...r,status:'completed'},[]),null);
});
test('Keep separate lines for one product and show the original quantity and amount',()=>{
 const previous=sent.document.workflow;
 assert.deepEqual(agreementChanges(previous,{lines:[b,a],discount:0},'incl'),[]);
 assert.deepEqual(agreementChanges(previous,{lines:[{...b,quantity:5,total:750},a]},'excl'),['Stol · 4 → 5 stk.','Stol · 480 kr → 600 kr']);
 assert.deepEqual(agreementChanges(previous,{lines:[a]},'incl'),['Fjernet 4 × Stol']);
 assert.deepEqual(agreementChanges({lines:[a]},{lines:[a,b]},'incl'),['Lagt til 4 × Stol']);
});
test('Compare dates, transport, supplied text and changes of product',()=>{
 const before={lines:[a],transport:0,start:'2027-01-11'};
 const after={lines:[{...a,id:'y',name:'Krakk'}],transport:500,start:'2027-01-12',payment:'Faktura'};
 assert.deepEqual(agreementChanges(before,after,'incl'),['Stol → Krakk','Leie fra · 11.01.2027 → 12.01.2027','Transport · 0 kr → 500 kr','Betalingsvilkår endret']);
});

import {nextStepRequirements} from '../public/admin/enquiry-next-step.js';
import {shortageReplacementPrice} from '../public/admin/replacement-price.js';
test('A replaced shortage is resolved without losing price protection or hiding real shortages',()=>{
 const record={start:'2026-12-16',end:'2026-12-18',deliveryDate:'2026-12-16',pickupDate:'2026-12-18',transport:0,deliveryMode:'pickup',lines:[{key:'table',id:'original',originalId:'original',total:740,quantity:1}]};
 const replacement={key:'table',id:'replacement',quantity:1,originalMissing:true,review:effectiveReview('missing',true,'replacement','original')};
 assert.equal(replacement.review,'alternative');
 replacement.total=shortageReplacementPrice(record,replacement,870);
 assert.equal(replacement.total,740);
 assert.equal(shortageReplacementPrice(record,replacement,600),600);
 assert.match(nextStepRequirements({...record,lines:[replacement]}),/Klar for gjennomgang/);
 for(const review of [effectiveReview('missing',true,'original','original'),effectiveReview('missing',false,'replacement','original'),effectiveReview('pending',true,'replacement','original')]){
  assert.match(nextStepRequirements({...record,lines:[replacement,{...a,review}]}),/kontroller 1 varelinje/);
 }
});

import {rentalDeliveryFacts} from '../public/admin/enquiry-overview.js';
test('Rental overview shows inclusive dates, actual transport dates and postal address',()=>{
 const d={start:'2026-12-16',end:'2026-12-18',deliveryDate:'2026-12-16',pickupDate:'2026-12-18',deliveryAddress:'TEST – Eksempelveien 12, 0001 Oslo'};
 assert.deepEqual(rentalDeliveryFacts(d),[
  ['Leieperiode','16.–18. desember 2026','3 kalenderdager'],
  ['Levering','Onsdag 16. desember','Tid ikke avtalt'],
  ['Henting','Fredag 18. desember','Tid ikke avtalt'],
  ['Leverings- og henteadresse','TEST – Eksempelveien 12','0001 Oslo']
 ]);
 assert.deepEqual(rentalDeliveryFacts({...d,end:d.start})[0],['Leieperiode','16. desember 2026','1 kalenderdag']);
 assert.equal(rentalDeliveryFacts({...d,end:'2027-01-02'})[0][1],'16. desember 2026–2. januar 2027');
 assert.equal(rentalDeliveryFacts({})[0][1],'Ikke valgt');
 assert.match(rentalDeliveryFacts({...d,pickupAddress:'Gate 3'})[3][2],/Henteadresse: Gate 3/);
 const self=rentalDeliveryFacts({...d,deliveryMode:'pickup',pickupTime:'10:15',returnTime:'14:00'});
 assert.deepEqual(self[1],['Uthenting','Onsdag 16. desember','Kl. 10:15']);
 assert.deepEqual(self[2],['Retur','Fredag 18. desember','Kl. 14:00']);
 assert.equal(self[3][2],'2010 Strømmen');
 assert.match(rentalDeliveryFacts({...d,deliveryMode:'deliveryOnly'})[2][2],/Strømmen/);
 assert.equal(rentalDeliveryFacts({...d,deliveryMode:'collectionOnly'})[3][0],'Henteadresse');
 assert.equal(rentalDeliveryFacts({...d,deliveryMode:'undecided'})[1][2],'Transport avklares');
});

import {purchaseDeliveryFacts,deliveryBlock,editBlock,lineSummary} from '../public/admin/enquiry-overview.js';
test('Purchase delivery separates method, promised time and address without inventing dates',()=>{
 assert.deepEqual(purchaseDeliveryFacts({logistics:'Henter selv',deliveryTime:'Mandag kl. 12',deliveryAddress:'Testgata 1, 0123 Oslo'}),[
  ['Leveringsmåte','Henter selv',''],['Avtalt leveringstid','Mandag kl. 12',''],['Leveringsadresse eller hentested','Testgata 1','0123 Oslo']
 ]);
 assert.deepEqual(purchaseDeliveryFacts({}).map(f=>f[1]),['Må avklares','Tid ikke avtalt','Må avtales']);
 assert.equal(purchaseDeliveryFacts({deliveryAddress:'Lageret på Strømmen'})[2][1],'Lageret på Strømmen');
});
test('Purchase and rental details share the same edit, view and close controls',()=>{
 for(const markup of [deliveryBlock('',true),deliveryBlock(''),editBlock('Frakt og rabatt',''),lineSummary('','Stol')]){
  assert.equal(markup.match(/class="case-action"/g)?.length,1);
  for(const label of ['Endre','Vis','Lukk'])assert.ok(markup.includes(label));
 }
 assert.equal(deliveryBlock('',true).match(/class="delivery-fact"/g).length,3);
 assert.equal(deliveryBlock('').match(/class="delivery-fact"/g).length,4);
});
