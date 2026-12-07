import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {stylingStore,stylingSchema} from '../server/styling-store.mjs';
import {stylingApi} from '../server/styling-api.mjs';
import {jobTimelines,jobResults,jobDefaults} from '../public/styling/workspace.js';
import {workflowEmail} from '../server/enquiry-workflow.mjs';

const id='11111111-1111-1111-1111-111111111111';
function fixture(t,overrides={}){
 const sql=new DatabaseSync(':memory:');
 sql.function('JSON_UNQUOTE',value=>value);
 t.after(()=>sql.close());
 for(const stmt of stylingSchema.filter(s=>/CREATE TABLE IF NOT EXISTS ku_(styling|stock)_/.test(s)))
   sql.exec(stmt.replace('BIGINT AUTO_INCREMENT PRIMARY KEY','INTEGER PRIMARY KEY').replace(/, INDEX\(\w+\)/g,''));
 sql.exec(`CREATE TABLE ku_workflow(id TEXT PRIMARY KEY,body TEXT);
 CREATE TABLE ku_catalog(id INTEGER PRIMARY KEY,body TEXT);
 INSERT INTO ku_catalog VALUES(1,'[]');
 CREATE TABLE ku_enquiries(id TEXT PRIMARY KEY,fingerprint TEXT,body TEXT,created_at INTEGER);
 CREATE TABLE ku_enquiry_mail(submission_id TEXT,channel TEXT,next_at INTEGER,status TEXT DEFAULT 'pending');
 INSERT INTO ku_styling_jobs VALUES('${id}','Test','Konseptuell',1);
 INSERT INTO ku_enquiry_mail VALUES('rem','customer',0,'pending');`);
 const rental={id:'r',kind:'rental',revision:7,stylingJobId:id,email:'test@example.invalid',status:'confirmed',start:'2020-01-01',reserved:true,reservation:{start:'2020-01-01'},appointments:[{}],requirements:[{id:'chair',quantity:4}],history:[{type:'confirmation',id:'c'},{type:'reminder',id:'rem'}],...overrides};
 sql.prepare("INSERT INTO ku_workflow VALUES('r',?)").run(JSON.stringify(rental));
 for(let i=1;i<=4;i++){
   sql.prepare("INSERT INTO ku_styling_items VALUES(?,'chair','Stol','out',?,1)").run('k'+i,id);
   sql.prepare("INSERT INTO ku_styling_history(item,actor,state,job,created) VALUES(?,'a','out',?,1)").run('k'+i,id);
 }
 const db={beginTransaction:()=>sql.exec('BEGIN'),commit:()=>sql.exec('COMMIT'),rollback:()=>sql.exec('ROLLBACK'),release(){},
   execute(statement,values=[]){const q=sql.prepare(statement.replace(' FOR UPDATE',''));return [/^SELECT/.test(statement)?q.all(...values):q.run(...values)];}};
 const store={...stylingStore(async()=>{},{getConnection:()=>db},db.execute),enabled:true,admin:async()=>({email:'admin@example.invalid'}),stylingSession:async()=> 'stylist'};
 let flushes=0;
 const close=(admin=true,revision=7,enabled=true,sendThanks,manualReturn)=>stylingApi({store,route:'close-job',origin:'local',req:{headers:{origin:'local',cookie:'ku_stylist='+'a'.repeat(43)},method:'POST'},authenticated:async()=>admin,json:async()=>({id,note:'',rentalRevision:revision,sendThanks,manualReturn}),returnMail:{enabled,flush:()=>flushes++},out:(code,data)=>data});
 return {sql,store,close,flushes:()=>flushes,record:()=>JSON.parse(sql.prepare('SELECT body FROM ku_workflow').get().body),back:()=>store.stylingReturnAll(id,sql.prepare('SELECT id,revision FROM ku_styling_items WHERE job=?').all(id),'admin')};
}
test('four chairs: return-all waits for job closure, one email and one completed case on repeated close',async t=>{
 const f=fixture(t);
 await assert.rejects(f.close(),{status:409});
 await f.back();
 assert.equal(f.record().status,'confirmed');
 const job=(await f.store.stylingOverview(true)).jobs[0];
 assert.equal(job.rentalRevision,7);
 assert.equal(job.returnedCount,4);
 const html=jobResults([job],jobDefaults,()=>'',[]);
 assert.match(html,/Returnert: 4/);assert.doesNotMatch(html,/0 av 4 plukket/);
 const units=(await f.store.stylingJobReturns(id,true)).units;
 assert.equal(jobTimelines({units},[]).used[0].length,4);
 assert.equal((await f.close()).rentalReturn,'queued');
 await f.close();
 const r=f.record();
 assert.equal(r.status,'completed');assert.equal(r.revision,8);assert.equal(r.reserved,false);
 assert.equal(r.reservation,null);assert.ok(r.returnedAt);assert.deepEqual(r.requirements,[]);assert.deepEqual(r.appointments,[]);
 assert.equal(f.flushes(),1);
 assert.equal(f.sql.prepare("SELECT status FROM ku_enquiry_mail WHERE submission_id='rem'").get().status,'cancelled');
 const emails=f.sql.prepare('SELECT body FROM ku_enquiries').all();
 assert.equal(emails.length,1);assert.match(workflowEmail(JSON.parse(emails[0].body)).subject,/Takk for leien/);
 assert.equal(f.sql.prepare("SELECT count(*) n FROM ku_enquiry_mail WHERE channel='customer' AND status='pending'").get().n,1);
});
for(const kind of ['damage','missing','pick-undone','transferred','future','incomplete','purchase','styling','accepted']){
 test('no automatic email or reservation change: '+kind,async t=>{
  const f=fixture(t,({future:{start:'2099-01-01',reservation:null},incomplete:{requirements:[{id:'chair',quantity:5}]},purchase:{kind:'purchase'},styling:{stylingJobId:null},accepted:{status:'accepted'}})[kind]);
  if(['damage','missing'].includes(kind))await f.store.stylingItemDeviation({job:id,id:'k1',revision:1,kind,note:'test'},'a');
  await f.back();
  if(['pick-undone','transferred'].includes(kind))f.sql.prepare("UPDATE ku_styling_history SET state=? WHERE item='k1' AND state='returned'").run(kind);
  const before=f.record();
  const result=await f.close();
  if(!['purchase','styling'].includes(kind))assert.equal(result.rentalReturn,'manual');
  assert.deepEqual(f.record(),before);assert.equal(f.flushes(),0);
  assert.equal(f.sql.prepare('SELECT COUNT(*) n FROM ku_styling_job_closures').get().n,1);
 });
}
test('role, stale view, disabled mail and failed queue insert cannot partially close a rental',async t=>{
 const f=fixture(t);await f.back();
 await assert.rejects(f.close(false),{status:403});
 await assert.rejects(f.close(true,6),{status:409});
 await assert.rejects(f.close(true,7,false),{status:503});
 f.sql.exec("CREATE TRIGGER rejectMail BEFORE INSERT ON ku_enquiry_mail BEGIN SELECT RAISE(ABORT,'failed'); END");
 await assert.rejects(f.close(),/failed/);
 assert.equal(f.record().status,'confirmed');assert.equal(f.flushes(),0);
 for(const table of ['ku_enquiries','ku_styling_job_closures'])assert.equal(f.sql.prepare('SELECT COUNT(*) n FROM '+table).get().n,0);
});
test('partial return remains open and shows one returned and three out, with no reset of the pick count',async t=>{
 const f=fixture(t);
 f.sql.exec("UPDATE ku_styling_items SET job=NULL,state='ready' WHERE id='k1'; UPDATE ku_styling_history SET state='returned' WHERE item='k1'");
 const {jobs,items}=await f.store.stylingOverview(true);
 const html=jobResults(jobs,jobDefaults,()=>'',items);
 assert.match(html,/Returnert: 1/);assert.match(html,/Fortsatt ute: 3/);
 assert.equal(jobTimelines(await f.store.stylingJobReturns(id,true),items.filter(i=>i.job===id)).used[0].length,1);
 await assert.rejects(f.close(),{status:409});
 assert.equal(f.flushes(),0);assert.equal(f.record().reserved,true);
 await f.back();assert.equal((await f.close()).rentalReturn,'queued');
});
test('a pair of sofa ends counts once, and two left ends cannot replace a pair',async t=>{
 for(const side of ['left','right']){
  const f=fixture(t,{requirements:[{id:'chair',quantity:3}]});
  f.sql.exec("INSERT INTO ku_styling_item_sides VALUES('k1','left'),('k2','"+side+"')");
  await f.back();
  assert.equal((await f.close()).rentalReturn,side==='left'?'manual':'queued');
 }
});
test('explicit opt-out completes the rental and cancels reminders without queuing mail, even on retry',async t=>{
 const f=fixture(t);await f.back();
 await assert.rejects(f.close(false,7,true,false),{status:403});
 await assert.rejects(f.close(true,7,true,'false'));
 assert.equal((await f.close(true,7,false,false)).rentalReturn,'completed');
 await f.close(true,7,true,true);
 const r=f.record();
 assert.equal(r.status,'completed');assert.equal(r.thankYouRequested,false);
 assert.ok(r.returnedAt);assert.equal(r.reserved,false);assert.equal(r.reservation,null);
 assert.equal(f.flushes(),0);assert.equal(r.history.some(e=>e.type==='return'),false);
 assert.equal(f.sql.prepare('SELECT count(*) n FROM ku_enquiries').get().n,0);
 assert.equal(f.sql.prepare("SELECT status FROM ku_enquiry_mail WHERE submission_id='rem'").get().status,'cancelled');
});
test('each QR has its own history and deviations, undone picks never inflate the used total',()=>{
 const units=['a','b','c','d','e','f'].map((id,i)=>({id,product:'chair',movement:i<4?'returned':i===4?'pick-undone':'out'}));
 const history=units.flatMap(u=>[{...u,state:u.movement},{...u,state:'assigned'}]);
 const {used,other,active}=jobTimelines({units,history,deviations:[{item:'b',note:'Test'}]},[units[5]]);
 assert.equal(used.length,1);assert.equal(used[0].length,4);
 assert.deepEqual(used[0].map(t=>t.deviations.length),[0,1,0,0]);
 assert.deepEqual(other.map(t=>t.unit.id),['e']);assert.equal(other[0].events[0].state,'pick-undone');
 assert.deepEqual(active.map(t=>t.unit.id),['f']);assert.equal(active[0].events.length,2);
});
test('admin job links work before and after completion, and never leak to stylists',async t=>{
 const f=fixture(t);
 assert.equal((await f.store.stylingJobReturns(id,false)).enquiry,undefined);
 const view=async()=> (await f.store.stylingJobReturns(id,true)).enquiry;
 assert.equal((await view()).id,'r');
 assert.equal((await view()).progress.picked,4);
 await f.back();
 assert.equal((await view()).progress.complete,true);
 await f.close();
 assert.equal((await view()).status,'completed');
});
test('manual return covers unscanned items without fabricating inventory movements or extra mail',async t=>{
 const f=fixture(t,{requirements:[{id:'chair',quantity:4},{id:'lamp',quantity:2}]});
 await assert.rejects(f.close(true,7,true,false,true),{status:409});
 await f.back();
 const progress=(await f.store.stylingJobReturns(id,true)).enquiry.progress;
 assert.equal(progress.needsManual,true);assert.equal(progress.total,6);assert.equal(progress.returned,4);
 await assert.rejects(f.close(false,7,true,true,true),{status:403});
 await assert.rejects(f.close(true,7,true,true,'true'));
 await assert.rejects(f.close(true,6,true,true,true),{status:409});
 assert.equal((await f.close(true,7,true,true,true)).rentalReturn,'queued');
 await f.close(true,7,true,true,true);
 assert.equal(f.flushes(),1);assert.equal(f.record().manualReturnConfirmed,true);
 assert.equal((await f.store.stylingJobReturns(id,true)).units.length,4);
 assert.equal(f.record().reserved,false);
});
test('unscanned rental can be confirmed without mail but deviations require follow-up',async t=>{
 const f=fixture(t);
 f.sql.exec('DELETE FROM ku_styling_history; DELETE FROM ku_styling_items');
 assert.equal((await f.close(true,7,true,false,true)).rentalReturn,'completed');
 assert.equal(f.flushes(),0);
 const g=fixture(t);
 await g.store.stylingItemDeviation({job:id,id:'k1',revision:1,kind:'damage',note:'test'},'a');
 await g.back();
 assert.equal((await g.close(true,7,true,true,true)).rentalReturn,'manual');
 const p=(await g.store.stylingJobReturns(id,true)).enquiry.progress;
 assert.equal(p.attention,true);assert.equal(p.issues,1);
 assert.equal(g.record().status,'confirmed');assert.equal(g.flushes(),0);
});
test('admin progress follows individual picks, partial and complete returns without counting undone picks',async t=>{
 const {progressText,progressPanel}=await import('../public/admin/rental-progress.js');
 const f=fixture(t);
 const info=async()=> (await f.store.rentalJobProgress([f.record()])).get('r');
 assert.equal(progressText(await info()),'Ferdig plukket');
 f.sql.exec("UPDATE ku_styling_items SET job=NULL,state='ready' WHERE id='k1'; UPDATE ku_styling_history SET state='pick-undone' WHERE item='k1'");
 assert.match(progressText(await info()),/3 av 4 plukket/);
 f.sql.exec("UPDATE ku_styling_history SET state='returned' WHERE item='k1'");
 assert.match(progressText(await info()),/Delvis returnert · 3/);
 await f.back();
 assert.match(progressText(await info()),/Alt registrert/);
 assert.match(progressPanel({...f.record(),jobProgress:await info()}),new RegExp('job='+id));
 assert.equal(progressPanel({...f.record(),kind:'purchase'}),'');
});
