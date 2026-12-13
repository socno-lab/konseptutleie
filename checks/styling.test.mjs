import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {stylingApi} from '../server/styling-api.mjs';
import {nextMovement} from '../server/styling-store.mjs';
import {createAdminCodeSender} from '../server/admin-email-code.mjs';
import {digest} from '../server/auth.mjs';
import {stylingUsage} from '../server/styling-usage.mjs';

test('One physical unit can be out on only one job and returns directly to stock',()=>{
  let item={state:'ready',job:null};
  item=nextMovement(item,'out','job1');
  assert.throws(()=>nextMovement(item,'out','job2'));
  assert.throws(()=>nextMovement(item,'in','job2'));
  item=nextMovement(item,'in','job1');
  assert.deepEqual(item,{state:'ready',job:null});
  item=nextMovement(item,'hold');assert.equal(item.state,'held');
  assert.equal(nextMovement(item,'ready').state,'ready');
});
test('Labels round-trip through the same generator and camera decoder used by the page',async()=>{
  const context=vm.createContext({});
  for(const name of ['qrcode','jsQR'])vm.runInContext(await readFile(new URL('../public/styling/vendor/'+name+'.js',import.meta.url),'utf8'),context);
  const url='https://konseptuell.no/styling/index.html?item=K-0123456789ABCDEF';
  const qr=context.qrcode(0,'M');qr.addData(url);qr.make();
  const n=qr.getModuleCount(),size=(n+8)*4,pixels=new Uint8ClampedArray(size*size*4).fill(255);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x)){
    for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++){const pos=4*(((y+4)*4+dy)*size+(x+4)*4+dx);pixels.fill(0,pos,pos+3);}
  }
  assert.equal(context.jsQR(pixels,size,size).data,url);
});
test('Stylist API separates public numbers, personnel administration and movements',async()=>{
  const catalog=[{id:'chair',name:'Stol',stock:8,image:'/assets/chair.jpg',category:'Stoler',subcategory:'Spisestoler'},{id:'package',isPackage:true}];
  const store={enabled:true,stylingOverview:async()=>({jobs:[],items:[]}),readCatalog:async()=>({products:catalog}),stylingSession:async()=> 'stylist@example.invalid'};
  const req={method:'GET',headers:{cookie:'ku_stylist='+'a'.repeat(43)}};
  const base={req,store,authenticated:async()=>false,origin:'https://example.invalid',out:(status,body)=>body};
  const view=await stylingApi({...base,route:'overview'});assert.deepEqual(view.products,[catalog[0]]);assert.deepEqual(view.staff,[]);
  req.method='POST';req.headers.origin=base.origin;
  await assert.rejects(stylingApi({...base,route:'invite',json:async()=>({email:'user@example.invalid'})}),{status:403});
  for(const route of ['count-start','count-scan','count-close','retire'])await assert.rejects(stylingApi({...base,route,json:async()=>({})}),{status:403});
  const retired=[];
  store.retireUnit=async(unit,actor)=>retired.push([unit.reason,actor]);
  const retire=reason=>stylingApi({...base,route:'retire',json:async()=>({id:'K-0123456789ABCDEF',revision:1,reason})});
  for(const reason of ['scrapped','lost','sold'])await assert.rejects(retire(reason),{status:403});
  assert.deepEqual(retired,[]);
  store.admin=async()=>({email:'admin@example.invalid'});
  await stylingApi({...base,authenticated:async()=>true,route:'retire',json:async()=>({id:'K-0123456789ABCDEF',revision:1,reason:'lost'})});
  assert.deepEqual(retired,[['lost','admin@example.invalid']]);
  req.headers.origin='https://other.invalid';await assert.rejects(stylingApi({...base,route:'jobs'}),{status:403});
  req.method='GET';req.headers.cookie='';await assert.rejects(stylingApi({...base,route:'overview'}),{status:401});
});

test('Stylist invitation sends a personal activation link and retains a fallback on mail failure',async()=>{
  const email='stylist@example.invalid',origin='https://example.invalid';
  const messages=[];
  let saved,accepted=true;
  const store={enabled:true,admin:async()=>({email:'admin@example.invalid'}),stylingInvite:async(...input)=>{saved=input;}};
  const sender=createAdminCodeSender({SMTP_PASS:'test'},store,async message=>{
    messages.push(message);
    assert.ok(saved);
    return {accepted:accepted?[email]:[]};
  });
  const invite=value=>stylingApi({
    req:{method:'POST',headers:{origin}},route:'invite',store,origin,
    json:async()=>({email:value}),authenticated:async()=>true,out:(_status,body)=>body,
    sendInvitation:sender.sendStylistInvitation
  });
  const sent=await invite(email);
  assert.equal(sent.sent,true);
  assert.deepEqual(saved,[email,digest(new URL(sent.url).hash.slice('#invite='.length)),false]);
  assert.equal(messages[0].to,email);
  assert.ok(messages[0].text.includes(sent.url));
  accepted=false;
  const fallback=await invite(email);
  assert.equal(fallback.sent,false);
  assert.notEqual(fallback.url,sent.url);
  await assert.rejects(invite('other@example.invalid,'+email),{status:400});
  assert.equal(messages.length,2);
});

test('Warehouse filters combine category, subordinate category, state and available QR units',async()=>{
  const {stockRows,filtered,defaults,jobResults,jobDefaults}=await import('../public/styling/workspace.js');
  const rows=stockRows({products:[{id:'p',name:'Stol',category:'Møbler',subcategory:'Stoler',stock:18},{id:'q',name:'Bord',category:'Møbler',subcategory:'Bord',stock:12}],items:[{product:'p',state:'out',id:'K-001'},{product:'p',state:'ready',id:'K-002'}]});
  const filters={...defaults,category:'Møbler',sub:'Stoler',state:'out',avail:'yes',term:'stol'};
  assert.deepEqual(filtered(rows,filters).map(p=>[p.id,p.available,p.items.length]),[['p',1,2]]);
  assert.equal(filtered(rows,{...filters,sub:'Bord'}).length,0);
  const jobs=[{address:'Gate 1',stylist:'Ella',created:Date.UTC(2026,10,24,23,30)}];
  assert.match(jobResults(jobs,{...jobDefaults,term:'gate',stylist:'Ella',from:'2026-11-25',to:'2026-11-25'},()=>''),/Gate 1/);
  assert.doesNotMatch(jobResults(jobs,{...jobDefaults,to:'2026-11-24'},()=>''),/Gate 1/);
});

test('QR takeover counts confirmed physical units once and stays active after checkout',async()=>{
  const {DatabaseSync}=await import('node:sqlite');
  const {stylingSchema}=await import('../server/styling-store.mjs');
  const {promoteConfirmedStock,inventoryCounts}=await import('../server/qr-catalog-stock.mjs');
  const sql=new DatabaseSync(':memory:');
 sql.function('JSON_UNQUOTE',value=>value);
  try{
    for(const stmt of stylingSchema.filter(s=>/CREATE TABLE IF NOT EXISTS ku_(styling|stock)_/.test(s)))
      sql.exec(stmt.replace('BIGINT AUTO_INCREMENT PRIMARY KEY','INTEGER PRIMARY KEY').replace(/, INDEX\(\w+\)/g,''));
    const db={execute(statement,args){
      const q=sql.prepare(statement.replace('INSERT IGNORE','INSERT OR IGNORE'));
      return [statement.startsWith('SELECT')?q.all(...args):q.run(...args)];
    }};
    const products=[{id:'chair',stock:2},{id:'other',stock:1}];
    sql.exec("INSERT INTO ku_styling_items(id,product,name,state) VALUES ('a','chair','Stol','out'),('b','chair','Stol','held'),('c','chair','Stol','held')");
    const event=(id,state)=>sql.prepare("INSERT INTO ku_styling_history(item,state,actor,created) VALUES (?,?,'stylist',1)").run(id,state);
    const managed=()=>sql.prepare('SELECT product FROM ku_styling_catalog_stock').all().map(row=>row.product);
    event('a','ready');event('a','held');event('b','ready');event('b','held');
    await promoteConfirmedStock(db,products);
    assert.deepEqual(managed(),[]);
    event('a','ready');event('a','out');
    await promoteConfirmedStock(db,products);
    assert.deepEqual(managed(),[]);
    event('b','ready');
    await promoteConfirmedStock(db,products,'chair');
    assert.deepEqual(managed(),['chair']);
    sql.exec("UPDATE ku_styling_items SET state='withdrawn'");
    await promoteConfirmedStock(db,products);
    assert.deepEqual(managed(),['chair']);
    assert.deepEqual(inventoryCounts([{product:'base',side:'left',total:4,ready:3},{product:'base',side:'right',total:3,ready:1}]).get('base'),{total:3,ready:1,confirmed:0});
  }finally{sql.close();}
});

test('Warehouse preserves label identity across sofa splits and address transfers',async()=>{
  const {DatabaseSync}=await import('node:sqlite');
  const {stylingStore,stylingSchema}=await import('../server/styling-store.mjs');
  const sql=new DatabaseSync(':memory:');
 sql.function('JSON_UNQUOTE',value=>value);
  try{
    for(const stmt of stylingSchema.filter(s=>/CREATE TABLE IF NOT EXISTS ku_(styling|stock)_/.test(s))){
      sql.exec(stmt.replace('BIGINT AUTO_INCREMENT PRIMARY KEY','INTEGER PRIMARY KEY').replace(/, INDEX\(\w+\)/g,''));
    }
    const db={beginTransaction:()=>sql.exec('BEGIN'),commit:()=>sql.exec('COMMIT'),rollback:()=>sql.exec('ROLLBACK'),release(){},
      execute(statement,values=[]){const q=sql.prepare(statement.replace(' FOR UPDATE','').replace('ON DUPLICATE KEY UPDATE printed=ku_styling_printed_labels.printed','ON CONFLICT(item) DO NOTHING').replace('ON DUPLICATE KEY UPDATE note=?','ON CONFLICT(job,item,kind) DO UPDATE SET note=?'));return [/^SELECT/.test(statement)?q.all(...values):q.run(...values)];}};
    const store=stylingStore(async()=>{},{getConnection:()=>db},db.execute);
    const p={id:'stockholm',name:'STOCKHOLM 2025',moduleRole:'base',stock:2};
    sql.exec('CREATE TABLE ku_workflow(body TEXT); CREATE TABLE ku_catalog(id INTEGER PRIMARY KEY,body TEXT)');
    sql.prepare('INSERT INTO ku_catalog VALUES(1,?)').run(JSON.stringify([p]));
    const {ids}=await store.stylingRegister(p,2,'stylist');
    assert.equal(new Set(ids).size,4);
    await store.stylingConfirmPrinted([ids[0],ids[1]]);
    const printedItems=async()=>(await store.stylingOverview()).items;
    const initialPrint=(await printedItems()).find(item=>item.id===ids[0]).labelPrinted;
    assert.ok(initialPrint);
    await store.stylingConfirmPrinted([ids[0]]);
    const printed=await printedItems();
    assert.equal(printed.find(item=>item.id===ids[0]).labelPrinted,initialPrint);
    assert.equal(printed.find(item=>item.id===ids[0]).labelPending,1);
    assert.equal(printed.find(item=>item.id===ids[2]).labelPrinted,null);
    const heldBefore=(await store.stylingOverview()).items;
    await store.stylingRequestReprint([...ids,ids[0]]);
    await store.stylingRequestReprint(ids);
    assert.deepEqual((await store.stylingOverview()).items.map(unit=>({...unit})),heldBefore.map(unit=>({...unit,reprintRequested:1})));
    await store.stylingConfirmPrinted(ids);
    assert.ok((await store.stylingOverview()).items.every(unit=>unit.state==='held'&&unit.labelPrinted&&!unit.reprintRequested));
    await assert.rejects(store.stylingRequestReprint([...ids,'K-FFFFFFFFFFFFFFFF']),/lagerlisten/);
    assert.ok((await store.stylingOverview()).items.every(unit=>!unit.reprintRequested));
    const job=await store.stylingJob('Testgata','stylist');
    await store.stylingMove({id:ids[0],action:'ready',revision:1},'stylist');
    await store.stylingMove({id:ids[0],action:'out',revision:2,job:job.id},'stylist');
    const {items}=await store.stylingOverview();
    assert.deepEqual(ids.map(id=>items.find(i=>i.id===id).side),['left','right','left','right']);
    assert.equal(items.find(i=>i.id===ids[1]).state,'held');
    assert.deepEqual(ids.map(id=>items.find(i=>i.id===id).labelPending),[0,1,1,1]);
    const reprintedUnit=async()=>(await printedItems()).find(i=>i.id===ids[0]);
    const beforeReprint=await reprintedUnit();
    await store.stylingRequestReprint([ids[0]]);
    await store.stylingRequestReprint([ids[0]]);
    assert.deepEqual({...await reprintedUnit()},{...beforeReprint,reprintRequested:1});
    await store.stylingConfirmPrinted([ids[0]]);
    assert.deepEqual(await reprintedUnit(),beforeReprint);
    await store.stylingMove({id:ids[1],action:'ready',revision:1},'stylist');
    await store.stylingMove({id:ids[1],action:'hold',revision:2},'stylist');
    assert.equal((await store.stylingOverview()).items.find(i=>i.id===ids[1]).labelPending,0);
    const legacy=(await store.stylingRegister({...p,moduleRole:''},1,'stylist')).ids[0];
    await store.stylingMove({id:legacy,action:'ready',revision:1},'stylist');
    const split=await store.stylingSplit(legacy,2,[p],'stylist');
    assert.equal(split.ids[0],legacy);assert.equal(split.ids.length,2);
    await assert.rejects(store.stylingSplit(legacy,3,[p],'stylist'),{status:409});
    assert.equal((await store.stylingOverview()).items.length,6);

    await store.stylingMove({id:legacy,action:'assign',revision:3,job:job.id},'stylist');
    await assert.rejects(store.stylingTransferAll({fromJob:job.id,address:'Ny testadresse',count:1,outCount:1},'stylist'),{status:409});
    assert.equal((await store.stylingOverview()).jobs.length,1);
    const moved=await store.stylingTransferAll({fromJob:job.id,address:'Ny testadresse',count:2,outCount:1},'stylist');
    const snapshot=await store.stylingOverview();
    assert.equal(snapshot.jobs.find(j=>j.id===moved.job).address,'Ny testadresse');
    assert.deepEqual(snapshot.items.filter(i=>i.job===moved.job).map(i=>i.state).sort(),['assigned','out']);
    assert.equal((await store.stylingJobReturns(job.id)).units[0].movement,'transferred');
    assert.equal((await store.stylingJobReturns(moved.job)).units[0].movement,'transferred-in');
    const [usage]=stylingUsage([p],await store.stylingUsageHistory(),'all');
    assert.equal(usage.checkouts,1);
    assert.equal(usage.jobs,2);
    const existing=await store.stylingTransferAll({fromJob:moved.job,job:job.id,count:2,outCount:1},'stylist');
    assert.equal(existing.job,job.id);
    assert.equal((await store.stylingOverview()).items.filter(i=>i.job===job.id).length,2);

    const chair=ids[2];
    const scan=(revision,confirmRecentReturn=false)=>store.stylingMove({id:chair,action:'scan',revision,confirmRecentReturn,job:job.id},'stylist');
    await store.stylingMove({id:chair,action:'ready',revision:1},'stylist');
    assert.deepEqual(await scan(2),{state:'out',job:job.id});
    await assert.rejects(scan(2),{status:409});
    assert.deepEqual(await scan(3),{confirmationRequired:'recent-job-return'});
    assert.equal((await store.stylingHistory(chair))[0].state,'out');
    assert.deepEqual(await scan(3,true),{state:'ready',job:null,movement:'pick-undone'});
    const report=await store.stylingJobReturns(job.id);
    assert.equal(report.units.find(i=>i.id===chair).movement,'pick-undone');
    assert.deepEqual(report.history.filter(i=>i.id===chair).map(i=>i.state),['pick-undone','out']);
    const damage=[{id:chair,revision:4,note:'Skadet ben'}];
    await assert.rejects(store.stylingReviewReturns(moved.job,damage,'stylist'),{status:409});
    await store.stylingReviewReturns(job.id,damage,'stylist');
    assert.equal((await store.stylingOverview()).items.find(i=>i.id===chair).state,'held');
    assert.equal((await store.stylingJobReturns(job.id)).deviations[0].kind,'damage');
    const inspected=ids[3];
    const step=(action,revision)=>store.stylingMove({id:inspected,action,revision,job:job.id},'stylist');
    await step('ready',1);
    await step('out',2);
    // Existing units awaiting inspection retain their original history.
    sql.prepare("UPDATE ku_styling_items SET state='check',job=NULL,revision=4 WHERE id=?").run(inspected);
    sql.prepare("INSERT INTO ku_styling_history(item,actor,state,job,created) VALUES(?,'stylist','check',?,?)").run(inspected,job.id,Date.now());
    await step('ready',4);
    const inspectionHistory=()=>store.stylingJobReturns(job.id).then(report=>report.history.filter(row=>row.id===inspected).map(row=>row.state));
    assert.equal((await store.stylingHistory(inspected))[0].job,job.id);
    assert.deepEqual(await inspectionHistory(),['ready','check','out']);
    // Older approvals from the item detail screen had no job reference.
    sql.prepare("UPDATE ku_styling_history SET job=NULL WHERE item=? AND state='ready'").run(inspected);
    await step('hold',5);
    await step('ready',6);
    assert.deepEqual(await inspectionHistory(),['ready','check','out']);
    assert.ok(!(await store.stylingJobReturns(moved.job)).history.some(row=>row.id===inspected));

    // Use one physical chair twice to verify both edges and the resulting usage.
    const boundaryUnit=(await store.stylingRegister({...p,moduleRole:''},1,'stylist')).ids[0];
    const boundaryMove=(action,revision,confirmRecentReturn=false)=>store.stylingMove({id:boundaryUnit,action,revision,confirmRecentReturn,job:job.id},'stylist');
    const clock=Date.now;
    let at=clock();
    try{
      Date.now=()=>at;
      await boundaryMove('ready',1);
      await boundaryMove('scan',2);
      at+=6*3600000;
      assert.equal((await boundaryMove('scan',3,true)).movement,'pick-undone');
      const stats=async()=>stylingUsage([p],(await store.stylingUsageHistory()).filter(h=>h.item===boundaryUnit),'all',at)[0];
      assert.equal((await stats()).days,0);
      assert.equal((await stats()).checkouts,0);
      await boundaryMove('scan',4);
      at+=86400000;
      assert.deepEqual(await boundaryMove('scan',5),{confirmationRequired:'recent-job-return'});
      at+=1;
      assert.deepEqual(await boundaryMove('scan',5),{state:'ready',job:null});
      assert.equal((await stats()).days,(86400000+1)/86400000);
      assert.equal((await stats()).checkouts,1);
    }finally{Date.now=clock;}
    const merge={id:'merge',name:'Merge nattbord',stock:2,unavailable:0};
    sql.prepare('UPDATE ku_catalog SET body=?').run(JSON.stringify([p,merge]));
    const pair=(await store.stylingRegister(merge,2,'stylist')).ids;
    for(const id of pair)await store.stylingMove({id,action:'ready',revision:1},'stylist');
    const manual=(id,revision,job,action='qr-out')=>store.stylingMove({id,revision,job,action,manualProduct:merge.id},'stylist');
    await assert.rejects(manual(pair[0],2,moved.job),/manuelle registreringen/);
    merge.manualJobPick=true;
    sql.prepare('UPDATE ku_catalog SET body=?').run(JSON.stringify([p,merge]));
    const [extra]=(await store.stylingRegister(merge,1,'stylist')).ids;
    await assert.rejects(manual(extra,1,moved.job),{status:409});
    await store.stylingMove({id:extra,action:'ready',revision:1},'stylist');
    assert.deepEqual(await manual(extra,2,moved.job),{state:'out',job:moved.job});
    await assert.rejects(manual(extra,2,moved.job),{status:409});
    assert.deepEqual(await manual(extra,3,moved.job,'in'),{state:'ready',job:null});
    await store.stylingMove({id:extra,revision:4,action:'hold'},'stylist');
    const rental={id:'rental',status:'confirmed',reserved:true,deliveryDate:'2026-01-01',pickupDate:'2099-12-31',stylingJobId:job.id,requirements:[{id:'merge',quantity:2}]};
    sql.prepare('INSERT INTO ku_workflow VALUES(?)').run(JSON.stringify(rental));
    const single='obj_18f70f2aa07b4ee897f06e27d21274e7',double='obj_6d5d9d47eb1c46a282ee369da8928c35';
    const beddingRental={...rental,requirements:[...rental.requirements,{id:single,quantity:2},{id:double,quantity:1}]};
    sql.prepare('UPDATE ku_workflow SET body=?').run(JSON.stringify(beddingRental));
    const bedding=(product,expected,delta)=>store.stylingPickBedding({job:job.id,product,expected,delta});
    await bedding(single,0,1);await bedding(double,0,1);
    await assert.rejects(bedding(single,0,1),{status:409});
    await assert.rejects(bedding(double,1,1),{status:409});
    await bedding(single,1,1);await bedding(single,2,-1);
    const lines=(await store.stylingOverview()).jobs.find(j=>j.id===job.id).reservation;
    const {reservationProgress}=await import('../public/styling/workspace.js');
    assert.deepEqual(reservationProgress({id:job.id,reservation:lines},[]).map(l=>l.picked),[0,1,1]);
    await bedding(double,1,-1);
    await assert.rejects(bedding(double,0,-1),{status:409});
    sql.prepare('UPDATE ku_workflow SET body=?').run(JSON.stringify(rental));
    await assert.rejects(bedding(single,1,-1),{status:409});
    const pick=(id,jobId,revision=2,action='scan')=>store.stylingMove({id,job:jobId,revision,action},'stylist');
    await assert.rejects(pick(pair[0],moved.job),{status:409});
    await assert.rejects(pick(pair[0],job.id,2,'assign'),{status:409});
    sql.prepare('INSERT INTO ku_styling_catalog_stock(product) VALUES(?)').run(merge.id);
    await store.stylingMove({id:pair[1],action:'hold',revision:2},'stylist');
    await assert.rejects(manual(pair[0],2,moved.job),/leiereservasjon/);
    const pickAvailable=expectedPicked=>store.stylingMove({job:job.id,action:'qr-out',pickLine:merge.id,manualProduct:merge.id,expectedPicked},'stylist');
    await pickAvailable(0);
    await assert.rejects(pickAvailable(0),/Plukkantallet/);
    await assert.rejects(pickAvailable(1),/Ingen ledige/);
    await store.stylingMove({id:pair[1],action:'ready',revision:3},'stylist');
    await assert.rejects(pick(pair[1],moved.job,4),{status:409});
    await assert.rejects(pick(pair[0],job.id),{status:409});
    await assert.rejects(pick(pair[1],moved.job,4,'out'),{status:409});
    const linePick=product=>store.stylingMove({id:pair[1],job:job.id,revision:4,action:'qr-out',pickLine:product},'stylist');
    await assert.rejects(linePick('wrong-product'),{status:409});
    sql.prepare('UPDATE ku_workflow SET body=?').run(JSON.stringify({...rental,requirements:[{id:merge.id,quantity:1}]}));
    await assert.rejects(linePick(merge.id),{status:409});
    sql.prepare('UPDATE ku_workflow SET body=?').run(JSON.stringify(rental));
    await linePick(merge.id);
    await assert.rejects(pick(pair[1],job.id,4,'out'),{status:409});
    const overview=await store.stylingOverview();
    assert.deepEqual(overview.jobs.find(j=>j.id===job.id).reservation,rental.requirements);
    assert.equal(overview.items.filter(i=>i.job===job.id&&i.product==='merge'&&i.state==='out').length,2);
    await pick(pair[0],job.id,3);
    await assert.rejects(pick(pair[0],moved.job,4),{status:409});
    await store.stylingItemDeviation({job:job.id,id:pair[1],revision:5,kind:'damage',note:'Løst ben'},'stylist');
    const remaining=(await store.stylingOverview()).items.filter(unit=>unit.job===job.id);
    assert.ok(remaining.length);
    await assert.rejects(store.stylingReturnAll(job.id,[],'stylist'),{status:409});
    assert.deepEqual(await store.stylingReturnAll(job.id,remaining,'stylist'),{count:remaining.length});
    assert.equal((await store.stylingOverview()).items.find(unit=>unit.id===pair[1]).state,'held');
    await store.stylingCloseJob(job.id,'','stylist');
    assert.ok((await store.stylingOverview(true)).jobs.find(j=>j.id===job.id).closed);
    assert.ok(!(await store.stylingOverview()).jobs.some(j=>j.id===job.id));
    await assert.rejects(store.stylingJobReturns(job.id,false),{status:403});
    const archived=await store.stylingJobReturns(job.id,true);
    const returned=archived.units.find(unit=>unit.state==='ready'&&unit.is_latest);
    assert.ok(returned);
    for(const note of [undefined,'Skade etter avslutning']){
      await assert.rejects(store.stylingReviewReturns(job.id,[{id:returned.id,revision:returned.revision,note}],'stylist'),
        {status:409,message:'Oppdraget er avsluttet.'});
    }
    assert.deepEqual(await store.stylingJobReturns(job.id,true),archived);
    const {createStylingItem}=await import('../server/styling-store.mjs');
    const {stockRows}=await import('../public/styling/workspace.js');
    const {inventoryCounts}=await import('../server/qr-catalog-stock.mjs');
    for(const [product,roles,state] of [
      ['obj_ad924a25666544b685fc595b19264d85',['left','right'],'held'],
      ['obj_c117be97954541c994dee4b8c841dcce',['left','mid','right'],'ready']
    ]){
      const sofa={id:product,name:'Tao',stock:1};
      const original=await createStylingItem(db,sofa,'stylist',null,state);
      const split=await store.stylingSplit(original,1,[sofa],'stylist');
      assert.equal(split.ids[0],original);
      assert.equal(new Set(split.ids).size,roles.length);
      const items=split.ids.map(id=>sql.prepare('SELECT i.id,i.product,i.state,s.side FROM ku_styling_items i JOIN ku_styling_item_sides s ON s.item=i.id JOIN ku_styling_reprint_requests r ON r.item=i.id WHERE i.id=?').get(id));
      assert.deepEqual(items.map(i=>i.side),roles);
      assert.ok(items.every(i=>i.state===state));
      await assert.rejects(store.stylingSplit(original,2,[sofa],'stylist'),{status:409});
      const ready=items.map(i=>({...i,state:'ready',total:1,ready:1}));
      assert.equal(stockRows({products:[sofa],items:ready})[0].available,1);
      assert.equal(inventoryCounts(ready).get(product).ready,1);
      for(const missing of roles){
        const partial=ready.filter(i=>i.side!==missing);
        assert.equal(stockRows({products:[sofa],items:partial})[0].available,0);
        assert.equal(inventoryCounts(partial).get(product).ready,0);
      }
      assert.equal((await store.stylingRegister(sofa,1,'stylist')).ids.length,roles.length);
    }
  }finally{sql.close();}
});
