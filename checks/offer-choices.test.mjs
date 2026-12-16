import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createMysqlStore} from '../server/store.mjs';
import {createSubmissionSender} from '../server/submissions.mjs';
import {editWorkflow,workflowRecord,workflowEmail,validateSend} from '../server/enquiry-workflow.mjs';
import {choiceForm,resolveChoices} from '../server/offer-choices.mjs';
import {choicePrices} from '../public/admin/choice-prices.js';
import {offerTotals} from '../public/admin/offer-prices.js';
const products=['Original','Teppe A','Teppe B','Bord'].map((name,i)=>({id:'choice-'+i,name,stock:i>1?3:0,price:100,category:'Tepper',unavailable:0,active:true,dimensions:{width:200,length:290},image:'/assets/addon-pillow.png'}));
const base=()=>workflowRecord({id:randomUUID(),kind:'rental',email:'sample@example.invalid',receivedAt:new Date().toISOString(),delivery:{total:50},lines:[{id:products[0].id,name:'Original',quantity:1,total:500},{id:products[3].id,name:'Bord',quantity:1,total:250}]});
function data(r){
 return {...r,start:'2028-04-03',end:'2028-04-04',deliveryDate:'2028-04-03',pickupDate:'2028-04-04',deliveryMode:'delivery',deliveryAddress:'Testveien 1',transport:50,discount:0,
 lines:[{key:'new-carpet',id:products[0].id,quantity:1,review:'missing',allowSkip:true,choices:[{id:products[1].id,pricing:'custom',total:450},{id:products[2].id,pricing:'custom',total:550,recommended:true}]},{key:'new-table',id:products[3].id,quantity:1,review:'ok'}]};
}
test('alternatives require an explicit choice and only the selected line affects price',()=>{
 const r=base(),draft=data(r);
 draft.lines[0].key='0';draft.lines[1].key='1';
 const saved=editWorkflow(r,draft,products);
 validateSend(saved);
 const quote=choicePrices(saved),form=choiceForm(saved);
 assert.equal(quote.max-quote.min,550);
 assert.equal(form.sets[0].options[1].recommended,true);
 assert.equal(resolveChoices(saved,[-1]).lines.length,1);
 for(const v of [[],[null],['0'],[2],[0,1]])assert.throws(()=>resolveChoices(saved,v));
 assert.equal(offerTotals(resolveChoices(saved,[1]),'incl').total,quote.max);
 assert.equal(saved.lines[0].id,products[0].id);
 draft.lines[0].choices[1].id=products[1].id;
 assert.throws(()=>editWorkflow(r,draft,products),/ulike/);
});
test('MySQL reserves chosen product atomically, rejects unavailable choices, preserves alternatives and supports manual acceptance',{skip:!process.env.CHOICE_TEST_DATABASE},async()=>{
 const name=process.env.CHOICE_TEST_DATABASE;
 assert.match(name,/^ku_workflow_test_choices[a-z0-9_]*$/);
 const store=createMysqlStore({DB_NAME:name,DB_USER:'root',DB_PASSWORD:process.env.WORKFLOW_TEST_PASSWORD,DB_HOST:'127.0.0.1',DB_PORT:process.env.WORKFLOW_TEST_PORT},{revision:1,products});
 try{
  const get=async id=>(await store.workflowRecords()).find(r=>r.id===id);
  const draft=async()=>{
   const {id}=await store.createManualOffer({type:'standard',email:'test@example.invalid'});
   return store.changeWorkflow(id,data(await get(id)),'save',products);
  };
  let r=await draft();
  const preview=await store.workflowPreview(r.id,r,products,'offer');
  assert.equal(preview.canSend,true,preview.warning);
  assert.match(preview.html,/Vår anbefaling/);
  assert.match(preview.html,/290 cm/);
  r=await store.changeWorkflow(r.id,{...r,previewDigest:preview.previewDigest},'offer',products);
  const messages=[];
  const sender=createSubmissionSender({SMTP_PASS:'fake'},store,async message=>{messages.push(message);return {accepted:[message.to]};});
  await sender.flush();
  const token=messages[0].text.match(/#token=([\w-]+)/)[1];
  assert.equal((await store.offerAcceptance(token)).choiceForm.sets.length,1);
  const accept=choices=>store.offerAcceptance(token,true,{agreement:true,choices});
  await assert.rejects(accept([]),/Velg/);
  await assert.rejects(accept([0]),/0 ledige/);
  assert.equal((await get(r.id)).reserved,false);
  const res=await accept([1]);
  assert.equal(res.accepted,true);
  assert.ok(!res.html.includes('Teppe A'));
  assert.match(res.html,/Teppe B/);
  assert.ok(!(await store.offerAcceptance(token)).choiceForm);
  r=await get(r.id);
  assert.deepEqual(r.requirements.map(l=>l.id),['choice-2','choice-3']);
  assert.equal(r.lines[0].total,550);
  assert.equal(r.history[0].document.workflow.lines[0].choices.length,2);
  assert.match(workflowEmail(r.history.at(-1).document).text,/Alternativ 2 · 1 × Teppe B/);
  const confirmation=await store.workflowPreview(r.id,r,products,'confirmation');
  assert.equal(confirmation.canSend,true,confirmation.warning);
  assert.doesNotMatch(confirmation.html,/Teppe A/);
  r=await store.changeWorkflow(r.id,{...r,reserve:true,previewDigest:confirmation.previewDigest},'confirmation',products);
  assert.equal(r.history.at(-1).document.lines[0].id,'choice-2');
  let manual=await draft();
  await assert.rejects(store.changeWorkflow(manual.id,manual,'accept',products),/Velg/);
  manual=await store.changeWorkflow(manual.id,{...manual,choices:[-1]},'accept',products);
  assert.deepEqual(manual.requirements.map(l=>l.id),['choice-3']);
 }finally{await store.close();}
});
