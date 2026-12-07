import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rentalSummary,completedRental,jobSummary,thanksStatus} from '../public/admin/completed-rental.js';
import {activityMarkup} from '../public/admin/enquiry-activity.js';
const job='11111111-1111-1111-1111-111111111111';
const agreement={start:'2026-12-05',end:'2026-12-06',deliveryDate:'2026-12-04',pickupDate:'2026-12-07',deliveryMode:'delivery',deliveryAddress:'Gate 1',pickupAddress:'Gate 2',transport:200,discount:100,lines:[{name:'Stol & bord',image:'/chair.jpg',quantity:10,total:1000},{name:'Lamper uten QR',quantity:4,total:400}]};
const record={kind:'rental',status:'completed',stylingJobId:job,returnedAt:'2026-12-07T14:53:00Z',lines:[{name:'Ubekreftet endring'}],history:[{type:'confirmation',id:'c',at:'2026-12-01',document:{workflow:agreement},warehouseView:{hasLabels:true}},{type:'return',id:'t',at:'2026-12-07'}]};
test('completed rental shows all agreed items and amounts, job link and unchanged document controls',()=>{
 const mail=[{reference:'c',channel:'customer',status:'sent'},{reference:'t',channel:'customer',status:'sent'}];
 const html=rentalSummary(record,mail);
 assert.ok(completedRental(record));assert.ok(!completedRental({...record,kind:'purchase'}));
 for(const status of ['confirmed','accepted','cancelled','new'])assert.ok(!completedRental({...record,status}));
 assert.ok(html.endsWith(activityMarkup(record,mail)));
 for(const text of ['Stol &amp; bord','/chair.jpg','Lamper uten QR','4 stk.','Gate 1','Gate 2','04.12.2026','07.12.2026 kl. 15:53','/styling/index.html?job='+job,'Plukkliste.pdf','Reservasjonsark.pdf','1 500 kr'])assert.ok(html.includes(text),text);
 assert.doesNotMatch(html,/Ubekreftet endring|<input|<textarea|<select|data-action/);
 assert.equal(thanksStatus(record,mail),'Sendt');
 assert.equal(thanksStatus(record,[{reference:'t',channel:'customer',status:'pending'}]),'Venter i e-postkø');
});
test('only actual returns and explicit deviations are shown, separate from the agreed quantity',()=>{
 const history=[{state:'returned',created:Date.parse('2026-12-07T14:34Z')},{state:'pick-undone',created:Date.parse('2026-12-07T14:45Z')}];
 const html=jobSummary({history});
 assert.match(html,/15:34/);assert.doesNotMatch(html,/15:45|Meldt savnet|Skade/);
 assert.match(jobSummary({deviations:[{item:'a',kind:'damage',note:'<test>'}],units:[{id:'a',name:'Stol'}]}),/Stol · &lt;test&gt;/);
 assert.equal(jobSummary({}),'');
});
test('legacy records, self pickup and net prices use available data and no invented job or mail',()=>{
 const html=rentalSummary({...agreement,status:'completed',deliveryMode:'pickup',pickupTime:'10:30',returnTime:'13:15',stylingJobId:'../other',thankYouRequested:false,purpose:'messe'},[]);
 assert.match(html,/Avtalt uthenting/);assert.match(html,/10:30/);assert.match(html,/13:15/);
 assert.match(html,/Ikke sendt/);assert.match(html,/Totalt ekskl. mva./);assert.match(html,/1 200 kr/);
 assert.doesNotMatch(html,/Åpne oppdrag|Gate 1|Gate 2/);
 assert.doesNotMatch(rentalSummary({status:'completed'},[]),/undefined|NaN|Åpne oppdrag/);
});
