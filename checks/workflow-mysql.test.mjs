import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createMysqlStore} from '../server/store.mjs';
const enabled=process.env.WORKFLOW_MYSQL_TEST==='1';
test('real MySQL: persisted enquiry, atomic concurrent reservations, replacement and cancellation', {skip:!enabled},async()=>{
 const name=process.env.WORKFLOW_TEST_DATABASE;if(!/^ku_workflow_test[a-z0-9_]*$/.test(name||''))throw Error('An isolated ku_workflow_test database is required');
 const env={DB_HOST:'127.0.0.1',DB_PORT:process.env.WORKFLOW_TEST_PORT||'3306',DB_USER:'root',DB_PASSWORD:process.env.WORKFLOW_TEST_PASSWORD,DB_NAME:name};
 const p={id:'workflow-test-chair',name:'Teststol',category:'Stoler',active:true,stock:2,unavailable:0,price:100,weekPrice:300,monthPrice:700,rentalPricingMode:'manual'};
 const store=createMysqlStore(env,{revision:1,products:[p]});
 try{await store.init();
 const initial=await store.readCatalog(),english={name:{source:p.name,text:'Display chair'}};
 assert.equal(await store.saveProductEnglish(initial.revision,p.id,english),true);
 assert.equal(await store.saveProductEnglish(initial.revision,p.id,{}),false);
 const edited=await store.readCatalog();
 assert.deepEqual(edited.updatedAt,initial.updatedAt);
 assert.deepEqual(edited.products,initial.products.map(row=>row.id===p.id?{...row,english}:row));
 const {ids:units}=await store.stylingRegister(p,2,'test');
 for(const unit of units)await store.stylingMove({id:unit,action:'ready',revision:1},'test');
 const job=await store.stylingJob('Testoppdrag','test');
 const assign=(id,revision)=>store.stylingMove({id,revision,action:'assign',job:job.id},'test');
 const ids=[randomUUID(),randomUUID()];
 for(const id of ids){const s={id,email:'test@example.invalid',name:'Must not be copied',address:'Must not be copied',kind:'rental',acquisition:'rental',receivedAt:new Date().toISOString(),facts:[['Ønsket leieperiode','2027-01-05 til 2027-01-06'],['Prisgrunnlag','Boligfoto og visning']],lines:[{id:p.id,name:p.name,quantity:2,total:400}],delivery:{total:0}};await store.reserveEnquiry(id,'a'.repeat(64),s,'test',Date.now());}
 const get=async id=>(await store.workflowRecords()).find(r=>r.id===id);
 for(const id of ids){let r=await get(id);assert.equal(r.name,undefined);r.lines[0].review='ok';r=await store.changeWorkflow(id,r,'save',[p]);let preview=await store.workflowPreview(id,r,[p],'offer');r=await store.changeWorkflow(id,{...r,previewDigest:preview.previewDigest},'offer',[p]);}
 // Acceptance already reserves stock. Race the two acceptances before confirming the winner.
 const results=await Promise.allSettled(ids.map(async id=>store.changeWorkflow(id,await get(id),'accept',[p])));
 assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
 assert.match(results.find(x=>x.status==='rejected').reason.message,/0 ledige/);
 let r=results.find(x=>x.status==='fulfilled').value;
 const firstPreview=await store.workflowPreview(r.id,r,[p],'confirmation');
 r=await store.changeWorkflow(r.id,{...r,reserve:true,previewDigest:firstPreview.previewDigest},'confirmation',[p]);
 assert.equal(r.requirements[0].quantity,2);const id=r.id;
 await assert.rejects(assign(units[0],2),/leiereservasjon/);
 const stale={...r};r=await store.changeWorkflow(id,{...r,changeReason:'En stol færre',lines:r.lines.map(l=>({...l,quantity:1}))},'save',[p]);assert.equal(r.requirements[0].quantity,2);
 const preview=await store.workflowPreview(id,r,[p],'confirmation');r=await store.changeWorkflow(id,{...r,reserve:true,previewDigest:preview.previewDigest},'confirmation',[p]);assert.equal(r.requirements[0].quantity,1);assert.equal(r.history.at(-1).document.version,2);
 await assign(units[0],2);
 await assert.rejects(assign(units[1],2),/leiereservasjon/);
 await assert.rejects(store.changeWorkflow(id,stale,'cancel',[p]),/endret/);
 r=await store.changeWorkflow(id,r,'cancel',[p]);assert.equal(r.reserved,false);
 const other=ids.find(key=>key!==id);
 let draft=await get(other);
 await assert.rejects(store.changeWorkflow(other,draft,'accept',[p]),/1 ledige/);
 draft=await store.changeWorkflow(other,{...draft,lines:draft.lines.map(line=>({...line,quantity:1}))},'save',[p]);
 const race=await Promise.allSettled([
  store.changeWorkflow(other,draft,'accept',[p]),
  assign(units[1],2)
 ]);
 assert.equal(race.filter(result=>result.status==='fulfilled').length,1);
 assert.match(race.find(result=>result.status==='rejected').reason.message,/leiereservasjon|0 ledige/);
 const jobs=await store.enquiryMailStatus();assert.ok(jobs.some(j=>j.status==='superseded'));assert.ok(jobs.some(j=>j.status==='cancelled'));
 }finally{await store.close();}
});
