import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import mysql from 'mysql2/promise';
import {createMysqlStore} from '../server/store.mjs';
import {adminStamp} from '../server/admin-email-code.mjs';
import {controls} from '../server/security-controls.mjs';

test('isolated MySQL: account revocation, manual follow-up, consent and audit retention', {skip:process.env.WORKFLOW_MYSQL_TEST!=='1'||!process.env.SECURITY_TEST_DATABASE},async()=>{
 const database=process.env.SECURITY_TEST_DATABASE;
 assert.notEqual(database,process.env.WORKFLOW_TEST_DATABASE);
 assert.match(database||'',/^ku_workflow_test[a-z0-9_]*$/);
 const env={DB_HOST:'127.0.0.1',DB_PORT:process.env.WORKFLOW_TEST_PORT||'3306',DB_USER:'root',DB_PASSWORD:process.env.WORKFLOW_TEST_PASSWORD,DB_NAME:database};
 const store=createMysqlStore(env,{revision:1,products:[]});
 const db=await mysql.createConnection({host:env.DB_HOST,port:Number(env.DB_PORT),user:env.DB_USER,password:env.DB_PASSWORD,database});
 try{
  await store.init();
  // Reviewed framing belongs to a source, even when the product is kept and its image replaced.
  const [[original]]=await db.query('SELECT body FROM ku_catalog WHERE id=1');
  const frameSource='/media/0669ff2ac14abfb938c06a4af3d07675';
  const photoProduct={id:'reviewed-table',name:'Wavy',category:'Bord',active:true};
  for(const image of [frameSource,'/media/ffffffffffffffffffffffffffffffff']){
   await db.execute('UPDATE ku_catalog SET body=? WHERE id=1',[JSON.stringify([{...photoProduct,image}])]);
   const placed=(await store.readCatalog()).products.find(p=>p.id===photoProduct.id);
   assert.deepEqual(placed.imageBounds,image===frameSource?[289,459,27,63,277,453]:undefined);
  }
  await db.execute('UPDATE ku_catalog SET body=? WHERE id=1',[original.body]);
  // Media filename updates are atomic and leave image data and identifiers intact.
  const mediaBody=Buffer.from('isolated-media-'+randomUUID()),mediaA=await store.addMedia('codex-clipboard-a.jpg','image/jpeg',mediaBody),mediaB=await store.addMedia('produktbilde-b.jpg','image/jpeg',Buffer.concat([mediaBody,Buffer.from('b')]));
  const rename=[mediaA,mediaB].sort((a,b)=>a.id.localeCompare(b.id)).map((m,i)=>({id:m.id,previousName:m.name,name:'beskrivende-bilde-'+i+'.jpg'}));
  await assert.rejects(store.renameMediaFiles([rename[0],{...rename[1],previousName:'stale.jpg'}]),{status:409});
  let mediaRows=await store.mediaList();for(const m of [mediaA,mediaB])assert.equal(mediaRows.find(row=>row.id===m.id).name,m.name);
  await store.renameMediaFiles(rename);mediaRows=await store.mediaList();for(const r of rename)assert.equal(mediaRows.find(row=>row.id===r.id).name,r.name);
  assert.deepEqual((await store.media(mediaA.id)).body,mediaBody);

  const user={email:'account@example.invalid',passwordHash:'local-test-hash'};
  assert.ok(await store.createAdmin(user.email,user.passwordHash));
  const session='a'.repeat(64),now=Date.now();
  await store.addSession(session,now+60000,adminStamp(user));
  assert.ok(await store.session(session));
  await db.execute('UPDATE ku_admin SET email=? WHERE id=1',['replacement@example.invalid']);
  assert.equal(await store.session(session),null);
  await db.execute('DELETE FROM ku_admin WHERE id=1');
  await store.createAdmin(user.email,user.passwordHash);
  assert.equal(await store.session(session),null);

  const id=randomUUID(),snap={id,email:'customer@example.invalid',kind:'rental',acquisition:'mixed',newsletterConsent:{method:'email-confirmation',text:'Test',at:new Date(now).toISOString()}};
  for(let i=0;i<2;i++)await store.reserveEnquiry(id,'f'.repeat(64),snap,'security-test',now);
  assert.equal((await store.manualEnquiries()).filter(row=>row.id===id).length,1);
  const queued=async()=>{const [[r]]=await db.execute("SELECT COUNT(*) AS n FROM ku_enquiry_mail WHERE submission_id=? AND channel='newsletter'",[id]);return r.n;};
  assert.equal(await queued(),0);
  assert.equal(await store.confirmNewsletter(id,'invalid',now),false);
  const link=controls(env).consentToken(id,snap);
  assert.equal(await store.confirmNewsletter(id,link,now+48*3600000),false);
  await Promise.all([store.confirmNewsletter(id,link,now),store.confirmNewsletter(id,link,now)]);
  assert.equal(await queued(),1);
  assert.ok(await store.closeManualEnquiry(id));
  assert.ok(!(await store.manualEnquiries()).some(row=>row.id===id));
  await store.recordSecurityEvent('admin.password-check',401,now);
  await store.recordSecurityEvent('admin.password-check',401,now);
  const [[event]]=await db.execute('SELECT occurrences FROM ku_security_events WHERE action=?',['admin.password-check']);
  assert.equal(event.occurrences,2);
  const ref=randomUUID(),proposal={id:ref,kind:'rental',acquisition:'proposal',facts:[],lines:[],email:'test@example.invalid',receivedAt:new Date(now).toISOString()};
  const image=Buffer.from('test-image');
  for(let i=0;i<2;i++)await store.reserveEnquiry(ref,'c'.repeat(64),proposal,'upload',now,image);
  assert.deepEqual(await store.proposalAttachmentIds(),[ref]);
  assert.deepEqual(await store.proposalAttachment(ref),image);
  await db.query('UPDATE ku_proposal_attachments SET size_bytes=26214400');
  const other=randomUUID();
  assert.ok((await store.reserveEnquiry(other,'d'.repeat(64),{...proposal,id:other},'upload',now,image)).uploadFull);
  assert.ok(!await store.readEnquiry(other));
  assert.ok((await store.reserveEnquiry(other,'d'.repeat(64),{...proposal,id:other},'upload',now)).snapshot);
  const cutoff=now+32*86400000;
  await db.execute('INSERT INTO ku_login_limits (bucket,attempts,reset_at) VALUES (?,1,?),(?,1,?)',['a'.repeat(64),cutoff-1,'b'.repeat(64),cutoff+1]);
  await store.pruneEnquiries(cutoff);
  const [limits]=await db.execute('SELECT bucket FROM ku_login_limits');
  assert.deepEqual(limits.map(row=>row.bucket),['b'.repeat(64)]);
  for(const table of ['ku_manual_enquiries','ku_security_events','ku_proposal_attachments']){
   const [[count]]=await db.query('SELECT COUNT(*) AS n FROM '+table);assert.equal(count.n,0);
  }
 }finally{await db.end();await store.close();}
});
