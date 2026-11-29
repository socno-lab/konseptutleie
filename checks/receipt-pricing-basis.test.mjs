import test from 'node:test';
import assert from 'node:assert/strict';
import {createEnquirySnapshot} from '../server/enquiry-snapshot.mjs';
import {enquiryEmail} from '../server/enquiry-email.mjs';
import {addDateDays} from '../public/rental-dates.js';
import {rentalUsageLabels,rentalUsageDescriptions} from '../public/rental-usage-model.js?v=stockmobile20261107';

const chair={id:'chair',name:'Stol',category:'Stoler',active:true,stock:20,unavailable:0,rentalPricingMode:'manual',price:100,weekPrice:300,monthPrice:500,saleEnabled:true,salePrice:2000,relatedAddOns:['textile']};
const textile={id:'textile',name:'Tekstilpakke til lenestol',category:'Tilvalg',active:true,isService:true,rentalPricingMode:'period',price:400};
const pack={id:'pack',name:'Bedriftspakke',category:'Pakker',active:true,isPackage:true,components:[{id:'chair',quantity:2}],businessPurchase:true,purchasePriceMode:'manual',purchasePrice:6000,rentalPricingMode:'manual',price:200,weekPrice:600,monthPrice:1000};
const products=[chair,textile,pack];
const now=new Date('2030-01-01T12:00:00Z');
const details={phone:'00000000',address:'Eksempelveien 1, 1470 Eksempelsted',occasion:'Bedrift',start:'2030-02-01',end:'2030-02-01',delivery:'Henter og returnerer selv'};
const identity={id:'pricing-basis-local-test',kind:'rental',name:'Lokal kontroll',email:'test@example.invalid',terms:'local-test'};
const occasionCases=[['Boligsalg','standard'],['Boligfoto og visning','standard'],['Bedrift','messe'],['Event og selskap','messe'],['Messe og stand','messe'],['Leie over tid','messe'],['Annet','messe']];
const expectedBasis={standard:['Boligfoto og visning','Til styling av bolig før fotografering og visning.'],messe:['Arrangementer og annen bruk','Til selskap, messe, arbeidsplassen eller daglig bruk.']};
const snapshot=(input={},value={})=>createEnquirySnapshot({...identity,...value},{basket:{chair:1},...input,details:{...details,...input.details}},products,{now,verifyDelivery:()=>{throw Error('Local pickup must not call a transport service');}});
const basisFacts=receipt=>receipt.facts.filter(([label])=>['Leieformål','Prisgrunnlag','Bruksområde','Anledning'].includes(label));

test('receipts and both emails show one purpose without internal pricing tiers',()=>{
 for(const [occasion] of occasionCases){const receipt=snapshot({details:{occasion}});assert.deepEqual(basisFacts(receipt),[['Leieformål',occasion]]);for(const audience of ['customer','internal']){const mail=enquiryEmail(receipt,audience);assert.match(mail.text,/Leieformål:/);assert.doesNotMatch(mail.text,/Prisgrunnlag:|Anledning:/);}}
});

test('rental submissions require an occasion and never infer it from visited product purposes',()=>{
 for(const occasion of ['',undefined,'  ']){
  assert.throws(()=>snapshot({purpose:'messe',rentalScope:'messe',details:{occasion}}),error=>error.status===400&&error.message==='Velg formål.');
 }
 for(const purpose of ['bedrift','messe','fest','boligsalg']){
  const receipt=snapshot({purpose,rentalScope:'standard',details:{occasion:'Event og selskap'}});
  assert.deepEqual(basisFacts(receipt),[['Leieformål','Event og selskap']]);
  assert.equal(receipt.total,150);
 }
});

test('changing confirmation wording preserves tariff scope and period-based addon amounts',()=>{
 const cases=[[1,100,150],[2,200,300],[7,300,450],[30,500,750],[31,550,900],[60,750,1500],[61,800,1650]];
 for(const [days,standard,messe] of cases)for(const quantity of [1,2])for(const [occasion,scope] of occasionCases){
  let start=details.start,end=addDateDays(start,days-1);while([0,6].includes(new Date(end+'T12:00:00Z').getUTCDay())||[0,6].includes(new Date(start+'T12:00:00Z').getUTCDay())){start=addDateDays(start,1);end=addDateDays(end,1);}
  const receipt=snapshot({basket:{chair:quantity,textile:quantity},details:{occasion,start,end}});
  assert.equal(receipt.lines.find(line=>line.id==='chair').total,(scope==='standard'?standard:messe)*quantity,occasion+' / '+days+' days');
  assert.equal(receipt.lines.find(line=>line.id==='textile').total,400*Math.ceil(days/30)*quantity);
  assert.equal(receipt.total,(scope==='standard'?standard:messe)*quantity+400*Math.ceil(days/30)*quantity);
 }
});

test('mixed and custom rental enquiries include a basis, pure purchases do not inherit one',()=>{
 const purchased=snapshot({basket:{pack:1},businessChoices:{pack:'buy'},details:{occasion:'',start:'',end:''}});
 const direct=snapshot({basket:{chair:1},details:{occasion:'',start:'',end:'',delivery:'Henter selv etter avtale'}},{kind:'purchase'});
 for(const receipt of [purchased,direct]){
  assert.equal(receipt.acquisition,'purchase');assert.deepEqual(basisFacts(receipt),[]);
  for(const audience of ['customer','internal']){
   const mail=enquiryEmail(receipt,audience);assert.doesNotMatch(mail.text,/Prisgrunnlag:|Bruksområde:|Anledning:/);assert.doesNotMatch(mail.html,/>Prisgrunnlag<|>Bruksområde<|>Anledning</);
  }
 }
 assert.equal(purchased.total,6000);assert.equal(direct.total,2000);
 const mixed=snapshot({basket:{pack:1,chair:1},businessChoices:{pack:'buy'}});
 assert.equal(mixed.acquisition,'mixed');assert.equal(mixed.total,6150);assert.deepEqual(basisFacts(mixed),[['Leieformål','Bedrift']]);
 const custom=snapshot({basket:{},details:{customRequest:'Et spesielt oppsett'}},{customRequest:true});
 assert.equal(custom.acquisition,'rental');assert.equal(custom.total,null);assert.deepEqual(basisFacts(custom),[['Leieformål','Bedrift']]);
});

test('web confirmation renders the same label and description on separate lines',async t=>{
 const previous=globalThis.document;
 class Element{
  constructor(tag){this.tagName=tag;this.children=[];this.style={};this.ownText='';}
  set textContent(value){this.ownText=String(value);this.children=[];}
  get textContent(){return this.ownText+this.children.map(child=>child.textContent).join('');}
  append(...children){this.children.push(...children);}
 }
 globalThis.document={querySelectorAll:()=>[],createElement:tag=>new Element(tag)};
 t.after(()=>{globalThis.document=previous;});
 const {enquiryReceipt}=await import('../public/submission-ui.js');
 for(const [occasion,scope] of occasionCases){
  const node=enquiryReceipt(snapshot({details:{occasion}}));
  const facts=node.children.filter(child=>child.tagName==='p'&&child.children[0]?.textContent==='Leieformål');
  assert.equal(facts.length,1);assert.equal(facts[0].children[1].textContent,occasion);assert.doesNotMatch(node.textContent,/Prisgrunnlag|Anledning/);
  assert.doesNotMatch(node.textContent,/Bruksområde/);
 }
 for(const occasion of ['Messe, stand og event','Bedrift','Bryllup og fest']){
  const receipt=snapshot({details:{occasion},basket:{chair:2,textile:1}});
  // 300 for chairs + 400 for the addon - 100 discount + 250 delivery.
  receipt.discount={code:'TEST',discount:100};
  receipt.delivery={label:'Ønsker levering',total:250};
  receipt.total=850;
  const net=occasion!=='Bryllup og fest';
  const expected=net?'680 kr':'850 kr';
  const totalLabel='Beregnet leiesum inkl. transport'+(net?' ekskl. mva.':'');
  const original=structuredClone(receipt);
  const web=enquiryReceipt(receipt).textContent,customer=enquiryEmail(receipt);
  assert.ok(web.includes(totalLabel+': '+expected));
  assert.ok(customer.text.includes(totalLabel+': '+expected));
  assert.ok(customer.html.includes('<strong>'+totalLabel+'</strong>'));
  assert.ok(customer.html.includes('<strong>'+expected+'</strong>'));
  if(net){
   for(const output of [web,customer.text,customer.html]){
    for(const expectedPrice of ['120 kr per stk.','240 kr','320 kr','200 kr','80 kr'])assert.ok(output.includes(expectedPrice),expectedPrice);
    assert.doesNotMatch(output,/850 kr|150 kr per stk|inkludert mva/);
   }
   const internal=enquiryEmail(receipt,'internal');
   assert.ok(internal.text.includes(totalLabel+': '+expected));
   assert.ok(internal.html.includes('<strong>'+totalLabel+'</strong>'));
   assert.ok(internal.html.includes('<strong>'+expected+'</strong>'));
   assert.doesNotMatch(internal.text+internal.html,/850 kr|150 kr per stk|inkludert mva/);
   assert.deepEqual(receipt,original);
   const unknown={...receipt,delivery:{label:'Avklares senere',total:null},total:null};
   for(const output of [enquiryReceipt(unknown).textContent,enquiryEmail(unknown).text,enquiryEmail(unknown).html]){
    assert.match(output,/Samlet pris avklares/);
    assert.doesNotMatch(output,/680 kr/);
   }
  }
 }

});

test('new purpose facts retain the internal pricing scope in admin, including legacy wording',async()=>{
 const {workflowRecord}=await import('../server/enquiry-workflow.mjs');
 for(const [occasion,scope] of occasionCases)assert.equal(workflowRecord(snapshot({details:{occasion}})).scope,scope);
});

test('admin shows the submitted total for business rentals, including historical receipts and unknown prices',async()=>{
 const {workflowRecord}=await import('../server/enquiry-workflow.mjs');
 const {enquiryListRow}=await import('../public/admin/enquiry-list.js');
 for(const [occasion,quantity,expected] of [['Messe, stand og event',1,'120 kr'],['Bedrift',2,'240 kr'],['Messe og stand',2,'240 kr']]){
  const receipt=snapshot({details:{occasion},basket:{chair:quantity}});
  if(occasion==='Messe og stand')receipt.facts.find(f=>f[0]==='Leieformål')[0]='Anledning';
  const record=workflowRecord(receipt);
  assert.equal(record.submittedPrice,expected+' ekskl. mva.');
  record.lines[0].total=900;
  assert.ok(enquiryListRow(record,'new').includes('Sum ved innsending: '+record.submittedPrice));
  assert.equal(workflowRecord({...receipt,total:null}).submittedPrice,'Avklares i tilbudet');
 }
 assert.equal(workflowRecord(snapshot({details:{occasion:'Bryllup og fest'}})).submittedPrice,undefined);
});
