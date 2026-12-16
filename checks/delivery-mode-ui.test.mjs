import {customerTransportPlan} from '../public/customer-transport-plan.js';
import {weekendRentalEnd,weekendDayDeliveryRequired,weekendCollectionRequired,weekendPeriodDeliveryRequired} from '../public/weekend-rental.js';
import {informationBoxMarkup} from '../public/information-box.js';
import {plannedTransportDates,transportWeekdayPolicy,transportDateLimits,transportDateError} from '../public/transport-weekdays.js';
import {scopeForOccasion} from '../public/rental-pricing-model.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

// Exercise the real mount against a narrow DOM adapter. No copied render logic,
// browser APIs, paid route lookups or real addresses are involved.
async function mountedDelivery(routes=false){
 let scheduled;
 const source=await readFile(new URL('../public/customer-info.js?v=stockmobile20261107',import.meta.url),'utf8'),first=source.indexOf('function mountRentalDelivery(form){'),last=source.indexOf('\n// Scoped to enquiry drawers',first);
 assert.ok(first>=0&&last>first);
 const values=['Henter og returnerer selv','Ønsker levering og henting','Kun levering – jeg returnerer selv','Kun henting – jeg henter selv','Avklares senere'],listeners={},requests=[];
 const element=()=>({hidden:false,disabled:false,textContent:'',innerHTML:'',style:{},setAttribute(){},after(){},append(){}});
 let includedNote=null;const status=element(),legend={after(note){includedNote=note;}},prices=values.map(element),labels=values.map(element),radios=[];
 for(const [i,value] of values.entries()){
  const caption=element(),label=labels[i];label.after=node=>{label.following=node;};label.querySelector=selector=>selector==='span'?caption:null;
  let checked=i===0;const radio={...element(),name:'delivery',value,closest:()=>label};
  Object.defineProperty(radio,'checked',{get:()=>checked,set(next){if(next)for(const other of radios)if(other!==radio)other.checked=false;checked=!!next;}});radios.push(radio);
 }
 const group={...element(),querySelector(selector){if(selector==='[role="status"]')return status;if(selector==='legend')return legend;if(selector==='.rental-included-note')return includedNote;if(selector.includes(':checked'))return radios.find(radio=>radio.checked)||null;if(selector.startsWith('[name='))return radios[0];const match=selector.match(/data-delivery-price="(\d+)"/);if(match)return prices[Number(match[1])];throw Error('Unimplemented fixture selector');},querySelectorAll(){return radios;}};
 const address={...element(),value:'Eksempelveien 1',closest:()=>element()},postalCode={...element(),value:'1470'},postalCity={...element(),value:'Eksempelsted'},select={...element(),closest:()=>({replaceWith(){}})};
 const fields={start:{value:'2030-11-04'},end:{value:'2030-11-05'},occasion:{value:'Bedrift'},address,postalCode,postalCity,delivery:select},dialog={open:routes,addEventListener(){}};
 const form={elements:{namedItem:name=>fields[name]},querySelector(selector){return fields[selector.match(/name="([^"]+)"/)[1]];},closest:()=>dialog,contains:()=>false,addEventListener(){}};
 const transportInputs=Object.fromEntries(['deliveryDate','pickupDate'].map(name=>[name,{value:'',setCustomValidity(){},closest:()=>element()}]));
 const document={activeElement:null,createElement:tag=>tag==='fieldset'?group:tag==='div'?{...element(),querySelector:selector=>selector.startsWith('[data-transport-')?null:transportInputs[selector.match(/name="([^"]+)"/)[1]]}:element(),addEventListener(name,callback){listeners[name]=callback;}};
 const context=vm.createContext({customerTransportPlan,weekendRentalEnd,weekendDayDeliveryRequired,weekendCollectionRequired,weekendPeriodDeliveryRequired,informationBoxMarkup,transportDateLimits,transportDateError,plannedTransportDates,transportWeekdayPolicy,scopeForOccasion,document,form,deliverySelection:{basket:{},products:[]},deliveryQuote:null,mountAddressFields(){},completeAddress:()=>routes?'Fiktiv gate 1, 0001 Testby':'',matchMedia:()=>({matches:false}),requiresTwoPeople:()=>false,rentalDeliveryCapacity:basket=>({manual:!!basket.capacity,includedOnly:!!basket.tree,reason:basket.capacity?'capacity':''}),getSiteSettings:()=>({delivery:{maxMinutes:40}}),MutationObserver:class{observe(){}},AbortController,AbortSignal,priceMarkup:String,clearTimeout:()=>{scheduled=null;},setTimeout:fn=>{scheduled=fn;return 1;},requestAnimationFrame:callback=>callback(),fetch:async(url,init)=>{requests.push({url,init});if(routes)return {ok:true,json:async()=>init?.method?{prices:{onePerson:200,twoPeople:400},receipt:"example"}:{enabled:true}};assert.equal(init?.method,undefined,'only the public status GET may be requested');return {ok:true,json:async()=>({enabled:false})};}});
 vm.runInContext(source.slice(first,last)+'\nmountRentalDelivery(form);',context);
 await new Promise(resolve=>setImmediate(resolve));
 return {radios,status,labels,requests,fields,prices,run:()=>scheduled?.(),emit(acquisition,basket={}){listeners['rental-delivery-selection']({detail:{acquisition,basket,products:[]}});},submitted(){return radios.filter(radio=>radio.checked&&!radio.disabled).map(radio=>radio.value);}};
}
test('purchase, included delivery, ordinary rental and capacity switches keep the selected radio submittable',async()=>{
 const ui=await mountedDelivery();
 ui.emit('purchase');assert.deepEqual(ui.submitted(),['Henter og returnerer selv']);assert.match(ui.labels[0].querySelector('span').innerHTML,/>Henter selv etter avtale</);assert.deepEqual(ui.radios.map(radio=>radio.disabled),[false,true,false,true,true]);
 ui.radios[2].checked=true;ui.emit('purchase');assert.deepEqual(ui.submitted(),['Kun levering – jeg returnerer selv']);assert.match(ui.labels[2].querySelector('span').innerHTML,/>Ønsker levering</);
 ui.emit('rental',{tree:1});assert.deepEqual(ui.submitted(),['Ønsker levering og henting']);assert.equal(ui.radios[1].disabled,false,'included transport must not inherit the purchase-only disabled state');assert.match(ui.status.textContent,/inkludert/);
 ui.emit('rental',{chair:1});assert.ok(ui.radios.every(radio=>!radio.disabled));assert.ok(ui.labels.every(label=>!label.hidden&&label.style.display!=='none'));assert.deepEqual(ui.submitted(),['Ønsker levering og henting']);
 ui.emit('rental',{capacity:1});assert.deepEqual(ui.submitted(),['Ønsker levering og henting']);assert.ok(ui.radios.every(radio=>!radio.disabled));
 ui.emit('purchase');assert.deepEqual(ui.submitted(),['Henter og returnerer selv']);assert.match(ui.labels[0].querySelector('span').innerHTML,/>Henter selv etter avtale</);
 ui.emit('mixed',{chair:1});assert.ok(ui.radios.every(radio=>!radio.disabled));assert.match(ui.labels[0].querySelector('span').innerHTML,/>Jeg henter og returnerer selv</);assert.equal(ui.requests.length,1,'mode switches must not start paid routing when no quote is enabled');
});
test('address stays local for self pickup, undecided, purchase and cancelled estimates',async()=>{
 const ui=await mountedDelivery(true);
 for(const [index,kind] of [[0,'rental'],[4,'rental'],[2,'purchase'],[1,'rental'],[0,'rental']]){
  ui.radios[index].checked=true;ui.emit(kind,{chair:1});
  if(index!==1)await ui.run();
 }
 assert.equal(ui.requests.length,1);assert.equal(ui.requests[0].init.method,undefined);
});
test('only the requested transport address is estimated, once, with no billing address leak',async()=>{
 for(const [index,leg] of [[1,'delivery'],[2,'delivery'],[3,'pickup']]){
  const ui=await mountedDelivery(true);
  ui.fields[leg+'Override']={checked:true,closest:()=>({})};
  ui.fields[leg+'Address']={value:'Transportgata 5, 0001 Testby',closest:()=>({}),setCustomValidity(){}};
  ui.radios[index].checked=true;ui.emit('rental',{chair:1});await ui.run();
  assert.equal(ui.requests.length,2);assert.equal(ui.requests[1].init.method,'POST');
  assert.equal(JSON.parse(ui.requests[1].init.body).address,'Transportgata 5, 0001 Testby');
  assert.doesNotMatch(ui.requests[1].init.body,/Fiktiv gate/);
  assert.equal(ui.prices[index].innerHTML,index===1?'400':'200');
 }
});
