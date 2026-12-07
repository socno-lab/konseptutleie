import test from 'node:test';
import assert from 'node:assert/strict';
import {enquiryProgress,activityMarkup,progressMarkup} from '../public/admin/enquiry-activity.js';
import {purchaseHeading,purchaseNextStep,purchaseRequirements,completedPurchase} from '../public/admin/purchase-flow.js';

const order={kind:'purchase',id:'test',receivedAt:'2026-12-01',status:'new',email:'test@example.invalid',customer:'A & B',comment:'<script>test</script>',history:[],
 lines:[{name:'Bord',quantity:2,total:800}],logistics:'Henting',deliveryAddress:'Testveien 1',deliveryTime:'Uke 4',payment:'Faktura',returnCost:'200 kr',transport:100,discount:50};
const offer={type:'offer',id:'one',at:'2026-12-02',sentAt:'2026-12-02'};
const confirmation={type:'confirmation',id:'two',at:'2026-12-04',sentAt:'2026-12-04',document:{workflow:order}};
const accepted={...order,status:'accepted',history:[offer],acceptedAt:'2026-12-03',acceptanceSource:'customer',customerReply:{agreement:{paymentObligation:true}}};
const complete={...accepted,status:'completed',history:[offer,confirmation],closedAt:'2026-12-05'};

test('Purchase progress follows the latest customer delivery and explicit completion',()=>{
 assert.equal(enquiryProgress(order).current,1);
 assert.equal(enquiryProgress({...order,offerStartedAt:'2026-12-01'}).current,2);
 const revision={...order,status:'offered',history:[offer,{...offer,id:'new',sentAt:null}]};
 assert.equal(enquiryProgress(revision,[{reference:'new',status:'sent',channel:'internal'}]).done[2],false);
 assert.equal(enquiryProgress(revision,[{reference:'new',status:'sent',channel:'customer'}]).current,3);
 assert.equal(enquiryProgress(accepted).current,4);
 assert.equal(enquiryProgress({...complete,status:'confirmed'}).done[5],false);
 assert.deepEqual(enquiryProgress(complete).done,Array(6).fill(true));
 assert.match(progressMarkup(complete),/Kjøp fullført/);
 assert.match(progressMarkup({...order,kind:'rental'}),/Levering . retur fullført/);
 assert.match(progressMarkup({...order,status:'changes_requested'}),/Kunden ber om endring/);
 assert.match(progressMarkup({...order,status:'cancelled',customerReply:{action:'decline'}}),/Tilbud avslått/);
});
test('Purchase actions preserve drafts, previews, digital acceptance, cancellation and finalization',()=>{
 assert.match(purchaseNextStep(order),/data-action="save"/);
 assert.match(purchaseNextStep(order),/data-action="cancel"/);
 assert.match(purchaseNextStep({...order,status:'changes_requested',history:[offer]}),/oppdatert kjøpstilbud/);
 assert.doesNotMatch(purchaseNextStep({...order,status:'offered'}),/data-action="save"/);
 assert.match(purchaseNextStep(accepted),/data-action="confirmation"/);
 assert.doesNotMatch(purchaseNextStep(accepted),/data-action="(offer|save|cancel|accept)"/);
 assert.match(purchaseNextStep({...complete,status:'confirmed'}),/finishPurchase/);
 for(const status of ['cancelled','completed'])assert.equal(purchaseNextStep({...order,status}),'');
 assert.match(purchaseRequirements(order),/Klar/);
 assert.match(purchaseRequirements({...order,payment:' ',transport:null,deliveryTime:''}),/frakt.*leveringstid.*betalingsvilkår/);
 assert.doesNotMatch(purchaseHeading(order),/<script>|lagerreservasjon/i);
});
test('Completed purchase shows frozen order, all documents and payment obligation without rental actions',()=>{
 const html=completedPurchase({...complete,lines:[{name:'Utkast',quantity:1,total:500}]});
 assert.match(html,/Bord/);assert.match(html,/850 kr/);assert.match(html,/Faktura/);
 assert.match(html,/Godkjent med betalingsplikt/);
 assert.match(html,/Aktivitet og dokumenter/);
 assert.match(html,/data-history="1"/);assert.match(html,/data-history="0"/);
 assert.doesNotMatch(html,/Utkast|<input|data-action=|Lagerdokumenter|Leieperiode|Retur bekreftet|finishPurchase/);
 assert.match(activityMarkup(complete),/Kjøp fullført/);
 assert.doesNotMatch(activityMarkup({...complete,status:'cancelled'}),/Kjøp fullført/);
});
