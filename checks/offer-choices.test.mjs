import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {rentalReplySummary} from '../server/workflow-store.mjs';
import {createMysqlStore} from '../server/store.mjs';
import {createSubmissionSender} from '../server/submissions.mjs';
import {editWorkflow,workflowRecord,workflowEmail,validateSend} from '../server/enquiry-workflow.mjs';
import {choiceForm,resolveChoices} from '../server/offer-choices.mjs';
import {choiceEditor} from '../public/admin/alternatives.js';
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
 const email=workflowEmail({workflow:saved,lines:saved.lines,documentType:'offer'});
 assert.match(email.text,/med ett lite unntak\.\n\nOriginal har vi dessverre ikke tilgjengelig i ønsket leieperiode\. Vi kan imidlertid tilby to alternativer som du finner i oversikten nedenfor\./);
 assert.doesNotMatch(email.text,/Du betaler ikke mer/);
 const capped=structuredClone(saved);
 capped.lines[0].choices[1].total=500;
 capped.lines[0].originalName=capped.lines[0].name='Marta gulvteppe';
 const preview=()=>workflowEmail({workflow:capped,lines:capped.lines,documentType:'offer'});
 for(const body of [preview().text,preview().html]){
  assert.match(body,/Du betaler ikke mer enn for teppet du opprinnelig valgte. Velger du et rimeligere alternativ, reduseres totalprisen tilsvarende/);
 }
 capped.lines[0].choices[0].total=500;
 capped.lines.pop();
 assert.doesNotMatch(preview().text,/lite unntak|rimeligere alternativ/);
 capped.intro='Min egen tekst.';
 assert.match(preview().text,/Min egen tekst/);
 assert.doesNotMatch(preview().text,/Vi kan imidlertid tilby/);
 assert.match(email.text,/Bord · 1 stk/);
 assert.match(email.text,/I stedet for Original/);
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

test('adding choices after a shortage replacement keeps the original request and personal note',()=>{
 const r=base(),draft=data(r);
 const old={...products[0],id:'old',name:'Teppe, natur, 200 × 290 cm'};
 const all=[...products,old];
 const intro='Av Original har vi dessverre ikke ønsket antall tilgjengelig. Vi har dessverre ikke tilsvarende i samme størrelse.';
 const previous=intro+' Som alternativ kan vi tilby '+old.name+' (1 stk.). Dette alternativet er også 290 kr rimeligere enn det du opprinnelig valgte.';
 const replacement={key:'0',id:old.id,quantity:1,review:'missing',originalMissing:true};
 draft.lines[1].key='1';
 const first=editWorkflow(r,{...draft,intro:previous,lines:[replacement,draft.lines[1]]},all);
 assert.equal(first.intro,previous);
 draft.lines[0]={...replacement,review:'alternative',choices:draft.lines[0].choices,allowSkip:true};
 const revised=editWorkflow(first,{...draft,intro:previous},all);
 assert.equal(first.intro,previous);
 assert.equal(revised.intro,intro);
 const mail=workflowEmail({workflow:{...revised,intro:previous},lines:revised.lines,documentType:'offer'});
 for(const body of [mail.text,mail.html]){
  assert.match(body,/I stedet for Original/);
  assert.match(body,/ikke tilsvarende i samme størrelse/);
  assert.doesNotMatch(body,/Teppe, natur|290 kr rimeligere/);
  assert.match(body,/Teppe A/);assert.match(body,/Teppe B/);
 }
 assert.equal(choiceForm(revised).sets[0].name,'Original');
 const options=revised.lines[0].choices;
 options[0].total=500;
 options[1].total=210;
 const priced=workflowEmail({workflow:revised,lines:revised.lines,documentType:'offer'});
 for(const body of [priced.text,priced.html]){
  assert.match(body,/Uendret leiepris. Du betaler ikke noe ekstra/);
  assert.match(body,/290 kr rimeligere/);
 }
 assert.match(choiceForm(revised).sets[0].options[1].difference,/290 kr rimeligere/);
 assert.match(choiceForm({...revised,purpose:'bedrift'}).sets[0].options[1].difference,/232 kr rimeligere/);
 for(const i of [-1,0,1])assert.equal(resolveChoices(revised,[i]).selected[0].original,'Original');
});

test('skip defaults on for multiple lines and respects an explicit opt-out after save',()=>{
 const r=base(),draft=data(r);
 const checked=(record)=>/class="alt-skip" checked/.test(choiceEditor(record,record.lines[0],()=>''));
 assert.ok(checked(r));
 assert.ok(!checked({...r,lines:r.lines.slice(0,1)}));
 draft.lines[0].key='0';draft.lines[1].key='1';
 draft.lines[0].allowSkip=false;
 const saved=editWorkflow(r,draft,products);
 assert.ok(!checked(saved));
 assert.ok(!choiceForm(saved).sets[0].options.some(o=>o.index===-1));
 draft.lines[0].allowSkip=true;
 const enabled=editWorkflow(saved,draft,products);
 assert.ok(checked(enabled));
 assert.ok(choiceForm(enabled).sets[0].options.some(o=>o.index===-1));
 draft.lines.pop();
 const single=editWorkflow(enabled,draft,products);
 assert.ok(!checked(single));
 assert.throws(()=>resolveChoices(single,[-1]));
});

test('email directs choices to the reply page and the reply summary separates fixed items',()=>{
 const record=base(),draft=data(record);
 draft.lines[0].key='0';draft.lines[1].key='1';
 const workflow=editWorkflow(record,draft,products);
 const snapshot={workflow,lines:workflow.lines,documentType:'offer'};
 const action='Velg alternativ og aksepter tilbudet';
 const mail=workflowEmail({...snapshot,acceptUrl:'https://example.invalid/offer'});
 for(const body of [mail.html,mail.text]){
  assert.ok(body.includes('Her ser du alternativene. Du gjør valget når du eventuelt aksepterer tilbudet.'));
  assert.match(body,/Alternativ 3 · Jeg ønsker ikke denne varen/);
  assert.ok(body.lastIndexOf(action)>body.indexOf('Teppe B'));
  assert.doesNotMatch(body,/Velg ett alternativ per varelinje når du svarer/);
 }
 assert.match(mail.html,/>Velg alternativ og aksepter tilbudet<\/a>/);
 assert.doesNotMatch(workflowEmail({...snapshot,onPage:true}).html,/eventuelt aksepterer/);
 const options=choiceForm(workflow).sets[0].options;
 assert.equal(options[2].index,-1);
 assert.equal(options[2].label,'Alternativ 3 · Jeg ønsker ikke denne varen');
 const shorter=structuredClone(workflow);
 shorter.lines[0].choices.pop();
 assert.equal(choiceForm(shorter).sets[0].options[1].label,'Alternativ 2 · Jeg ønsker ikke denne varen');
 const summary=rentalReplySummary(workflow);
 assert.deepEqual(summary.items,[{name:'Bord',quantity:1}]);
 assert.equal(summary.total,choiceForm(workflow).base);
 assert.equal(summary.display,choicePrices(workflow).display);
 assert.match(summary.delivery,/Testveien 1/);
});

test('reply shows the warehouse once and leaves self-service dates to the time selectors',()=>{
 const record={...data(base()),logistics:'Bruk inngang B.'};
 for(const deliveryMode of ['pickup','deliveryOnly','collectionOnly','delivery']){
  const {delivery}=rentalReplySummary({...record,deliveryMode});
  assert.equal(delivery.split('Segelckes vei 15').length-1,deliveryMode==='delivery'?0:1);
  assert.equal(delivery.includes('Testveien 1'),deliveryMode!=='pickup');
  assert.match(delivery,/Bruk inngang B/);
  assert.doesNotMatch(delivery,/Velges ved aksept/);
  if(deliveryMode==='pickup')assert.doesNotMatch(delivery,/2028/);
  if(deliveryMode==='collectionOnly')assert.match(delivery,/Henting: .*4\. april/);
  if(deliveryMode==='deliveryOnly')assert.match(delivery,/Levering: .*3\. april/);
 }
});
