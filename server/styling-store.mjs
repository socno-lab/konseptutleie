import {fixedSofaParts} from '../public/styling/sofa-sets.js';
import {rentalJobProgress} from './rental-job-progress.mjs';
import {closeLinkedRental} from './job-rental-return.mjs';
import {pickedReservations,activeRentalsSQL} from './rental-picking.mjs';
import {controlSchema,inventoryControl} from './inventory-control.mjs';
import {reservedQuantity} from './enquiry-workflow.mjs';
import {osloToday} from '../public/rental-dates.js';
import {confirmedCheckInSQL,reservationStock} from './qr-catalog-stock.mjs';
import {isBeddingAddon} from '../public/addon-model.js';
import {randomUUID} from 'node:crypto';

export const stylingSchema = [
  'CREATE TABLE IF NOT EXISTS ku_stylists (email VARCHAR(254) PRIMARY KEY, password_hash VARCHAR(255), invitation CHAR(64) UNIQUE, expires BIGINT, active BOOLEAN NOT NULL DEFAULT TRUE)',
  'CREATE TABLE IF NOT EXISTS ku_stylist_sessions (token CHAR(64) PRIMARY KEY, email VARCHAR(254) NOT NULL, expires BIGINT NOT NULL, INDEX(email), INDEX(expires))',
  'CREATE TABLE IF NOT EXISTS ku_styling_jobs (id CHAR(36) PRIMARY KEY, address VARCHAR(200) NOT NULL, stylist VARCHAR(254) NOT NULL, created BIGINT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS ku_styling_items (id VARCHAR(18) PRIMARY KEY, product VARCHAR(120) NOT NULL, name VARCHAR(200) NOT NULL, state VARCHAR(20) NOT NULL, job CHAR(36), revision INT NOT NULL DEFAULT 1, INDEX(product), FOREIGN KEY(job) REFERENCES ku_styling_jobs(id))',
  'CREATE TABLE IF NOT EXISTS ku_styling_printed_labels (item VARCHAR(18) PRIMARY KEY, printed BIGINT NOT NULL, FOREIGN KEY(item) REFERENCES ku_styling_items(id) ON DELETE CASCADE)',
  'CREATE TABLE IF NOT EXISTS ku_styling_reprint_requests (item VARCHAR(18) PRIMARY KEY, FOREIGN KEY(item) REFERENCES ku_styling_items(id) ON DELETE CASCADE)',
  'CREATE TABLE IF NOT EXISTS ku_styling_requeued_labels (item VARCHAR(18) PRIMARY KEY, revision INT NOT NULL, FOREIGN KEY(item) REFERENCES ku_styling_items(id) ON DELETE CASCADE)',
  'CREATE TABLE IF NOT EXISTS ku_styling_item_sides (item VARCHAR(18) PRIMARY KEY, side VARCHAR(5) NOT NULL, FOREIGN KEY(item) REFERENCES ku_styling_items(id))',
  'CREATE TABLE IF NOT EXISTS ku_styling_catalog_stock (product VARCHAR(120) PRIMARY KEY)',
  'CREATE TABLE IF NOT EXISTS ku_styling_job_closures (job CHAR(36) PRIMARY KEY, closed BIGINT NOT NULL, actor VARCHAR(254) NOT NULL, FOREIGN KEY(job) REFERENCES ku_styling_jobs(id) ON DELETE CASCADE)',
  'CREATE TABLE IF NOT EXISTS ku_styling_job_deviations (job CHAR(36) NOT NULL, item VARCHAR(18) NOT NULL, kind VARCHAR(10) NOT NULL, note VARCHAR(500) NOT NULL, PRIMARY KEY(job,item,kind), FOREIGN KEY(job) REFERENCES ku_styling_jobs(id) ON DELETE CASCADE)',
  'CREATE TABLE IF NOT EXISTS ku_styling_history (id BIGINT AUTO_INCREMENT PRIMARY KEY, item VARCHAR(18) NOT NULL, actor VARCHAR(254) NOT NULL, state VARCHAR(20) NOT NULL, job CHAR(36), created BIGINT NOT NULL, INDEX(item))',
  'CREATE TABLE IF NOT EXISTS ku_styling_bedding_picks (job CHAR(36) NOT NULL, rental VARCHAR(120) NOT NULL, product VARCHAR(120) NOT NULL, quantity INT NOT NULL, PRIMARY KEY(job,rental,product), FOREIGN KEY(job) REFERENCES ku_styling_jobs(id) ON DELETE CASCADE)',
  'CREATE TABLE IF NOT EXISTS ku_styling_set_splits (item VARCHAR(18) PRIMARY KEY,last_whole_event BIGINT NOT NULL, FOREIGN KEY(item) REFERENCES ku_styling_items(id))',
  ...controlSchema
];

export function stylingError(message,status=400){return Object.assign(new Error(message),{status});}
export async function createStylingItem(db,product,actor,side,state='held'){
 const id='K-'+randomUUID().replaceAll('-','').slice(0,16).toUpperCase();
 await db.execute('INSERT INTO ku_styling_items(id,product,name,state) VALUES(?,?,?,?)',[id,product.id,product.name,state]);
 if(side)await db.execute('INSERT INTO ku_styling_item_sides(item,side) VALUES(?,?)',[id,side]);
 await db.execute('INSERT INTO ku_styling_history(item,actor,state,created) VALUES(?,?,?,?)',[id,actor,state,Date.now()]);
 return id;
}
export function nextMovement(item,action,job){
  if(action==='assign'&&item.state==='ready'&&job)return {state:'assigned',job};
  if(action==='scan'&&job){
    if(item.state==='ready')return {state:'out',job};
    if(item.job===job&&['assigned','out'].includes(item.state))return {state:'ready',job:null};
  }
  if(action==='out'&&job&&(item.state==='ready'||(item.state==='assigned'&&item.job===job)))return {state:'out',job};
  if(action==='unassign'&&item.state==='assigned'&&item.job===job)return {state:'ready',job:null};
  if(action==='in' && item.state==='out' && item.job===job)return {state:'ready',job:null};
  if(action==='ready' && ['check','held'].includes(item.state))return {state:'ready',job:null};
  if(action==='hold' && ['check','ready'].includes(item.state))return {state:'held',job:null};
  throw stylingError('Kontroller oppdraget og møbelets lagerstatus.',409);
}
export function stylingStore(init,pool,query,lockStockCatalog){
  async function transaction(fn){
    await init();const db=await pool.getConnection();
    try{await db.beginTransaction();const result=await fn(db);await db.commit();return result;}
    catch(e){await db.rollback();throw e;}finally{db.release();}
  }
  async function lockJob(db,id){
    const [[job]]=await db.execute('SELECT id FROM ku_styling_jobs WHERE id=? FOR UPDATE',[id]);
    if(!job)throw stylingError('Oppdraget finnes ikke lenger.',409);
    const [[closure]]=await db.execute('SELECT closed FROM ku_styling_job_closures WHERE job=?',[id]);
    return closure;
  }
  async function recordMove(db,item,move,actor,job,historyState=move.state,at=Date.now()){
    await db.execute('UPDATE ku_styling_items SET state=?,job=?,revision=revision+1 WHERE id=?',[move.state,move.job,item.id]);
    await db.execute('INSERT INTO ku_styling_history(item,actor,state,job,created) VALUES(?,?,?,?,?)',[item.id,actor,historyState,job,at]);
  }
  async function guardRentalJob(db,...jobs){
    const [rows]=await db.execute(activeRentalsSQL);
    if(rows.some(row=>{const r=JSON.parse(row.body);return r.reserved&&jobs.includes(r.stylingJobId)&&r.stylingJobId;}))
      throw stylingError('Oppdraget har en leiereservasjon. Bruk Skann QR på oppdraget for å plukke eller returnere møbelet.',409);
  }
  return {
    ...inventoryControl(transaction,query,recordMove),
    async rentalJobProgress(records){return rentalJobProgress(query,records);},
    async stylingOverview(admin=false){
      const [jobs,items]=await Promise.all([
        query('SELECT j.*,c.closed FROM ku_styling_jobs j LEFT JOIN ku_styling_job_closures c ON c.job=j.id '+(admin?'':'WHERE c.closed IS NULL ')+'ORDER BY j.created DESC'),
        query(`SELECT i.*,s.side,rp.item IS NOT NULL AS reprintRequested,p.printed AS labelPrinted,r.reason AS retiredReason,
          ${confirmedCheckInSQL} AS checkedIn,i.state='held' AND (q.item IS NOT NULL OR NOT ${confirmedCheckInSQL}) AND NOT EXISTS (
          SELECT 1 FROM ku_styling_history used WHERE used.item=i.id AND used.job IS NOT NULL AND used.state IN ('assigned','out','check')
        ) AS labelPending
        FROM ku_styling_items i LEFT JOIN ku_styling_reprint_requests rp ON rp.item=i.id LEFT JOIN ku_styling_requeued_labels q ON q.item=i.id AND q.revision=i.revision LEFT JOIN ku_styling_item_sides s ON s.item=i.id LEFT JOIN ku_styling_printed_labels p ON p.item=i.id LEFT JOIN ku_stock_retirements r ON r.item=i.id ORDER BY i.name,s.side,i.id`)
      ]);
      const [orders]=await query(activeRentalsSQL);
      const rentals=orders.map(row=>JSON.parse(row.body)).filter(r=>r.reserved);
      const [picks]=rentals.length?await query('SELECT job,rental,product,quantity FROM ku_styling_bedding_picks'):[[]];
      const linkedJobs=rentals.map(r=>r.stylingJobId).filter(Boolean);
      const [returned]=linkedJobs.length?await query(`SELECT h.job,COUNT(*) AS total FROM ku_styling_history h
        WHERE h.state='returned' AND h.id IN (SELECT MAX(id) FROM ku_styling_history
          WHERE job IN (${linkedJobs.map(()=>'?').join(',')}) GROUP BY job,item) GROUP BY h.job`,linkedJobs):[[]];
      const totals=new Map(returned.map(row=>[row.job,Number(row.total)]));
      return {jobs:jobs[0].map(job=>{
        const r=rentals.find(order=>order.stylingJobId===job.id);
        if(!r)return job;
        const reservation=r.requirements.map(line=>{
          if(!isBeddingAddon(line.id))return line;
          const pick=picks.find(p=>p.job===job.id&&p.rental===r.id&&p.product===line.id);
          return {...line,manualPicked:pick?.quantity||0};
        });
        return {...job,reservation,returnedCount:totals.get(job.id)||0,...(admin?{rentalRevision:r.revision}:{})};
      }),items:items[0],...(admin?{unlinkedRentals:rentals.filter(r=>!r.stylingJobId).map(r=>({id:r.id,address:r.deliveryAddress,start:r.deliveryDate}))}:{})};
    },
    async stylingPickBedding({job,product,expected,delta}){
      if(!isBeddingAddon(product)||![1,-1].includes(delta)||!Number.isSafeInteger(expected)||expected<0)
        throw stylingError('Ugyldig plukk av sengeoppredning.');
      return transaction(async db=>{
        await db.execute('SELECT id FROM ku_catalog WHERE id=1 FOR UPDATE');
        if(await lockJob(db,job))throw stylingError('Oppdraget er avsluttet.',409);
        const [orders]=await db.execute(activeRentalsSQL);
        const order=orders.map(row=>JSON.parse(row.body)).find(r=>r.reserved&&r.stylingJobId===job);
        const line=order?.requirements.find(l=>l.id===product);
        if(!line)throw stylingError('Oppredningen er ikke reservert på oppdraget.',409);
        const key=[job,order.id,product];
        const [[pick]]=await db.execute('SELECT quantity FROM ku_styling_bedding_picks WHERE job=? AND rental=? AND product=?',key);
        const current=pick?.quantity||0;
        const [[units]]=await db.execute("SELECT COUNT(*) AS picked FROM ku_styling_items WHERE job=? AND product=? AND state='out'",[job,product]);
        if(current!==expected||current+delta<0||(delta>0&&current+units.picked>=line.quantity))
          throw stylingError('Plukkantallet er endret. Kontroller linjen på nytt.',409);
        await db.execute('REPLACE INTO ku_styling_bedding_picks(job,rental,product,quantity) VALUES(?,?,?,?)',[...key,current+delta]);
        return {quantity:current+delta};
      });
    },
    async stylingRequeueLabel(id,revision){
      return transaction(async db=>{
        const [[unit]]=await db.execute('SELECT state,job,revision FROM ku_styling_items WHERE id=? FOR UPDATE',[id]);
        if(unit?.state!=='held'||unit.job||unit.revision!==revision)throw stylingError('Eksemplaret har endret lagerstatus.',409);
        const [used]=await db.execute("SELECT id FROM ku_styling_history WHERE item=? AND job IS NOT NULL AND state IN ('assigned','out','check') LIMIT 1",[id]);
        if(used.length)throw stylingError('Eksemplaret har vært på oppdrag.',409);
        await db.execute('REPLACE INTO ku_styling_requeued_labels(item,revision) VALUES(?,?)',[id,revision]);
        await db.execute('DELETE FROM ku_styling_printed_labels WHERE item=?',[id]);
      });
    },
    async stylingRequestReprint(ids){
      const sorted=[...new Set(ids)].sort();
      return transaction(async db=>{
        for(let start=0;start<sorted.length;start+=500){
          const batch=sorted.slice(start,start+500);
          const placeholders=batch.map(()=>'?').join(',');
          const [active]=await db.execute(`SELECT id FROM ku_styling_items WHERE id IN (${placeholders}) AND state<>'withdrawn' ORDER BY id FOR UPDATE`,batch);
          if(active.length!==batch.length)throw stylingError('Et eksemplar finnes ikke lenger på lagerlisten. Last inn siden på nytt.',409);
          await db.execute('REPLACE INTO ku_styling_reprint_requests(item) VALUES '+batch.map(()=>'(?)').join(','),batch);
        }
      });
    },
    async stylingConfirmPrinted(ids){
      return transaction(async db=>{
        const printed=Date.now();
        const sorted=[...new Set(ids)].sort();
        for(let start=0;start<sorted.length;start+=500){
          const batch=sorted.slice(start,start+500);
          await db.execute(`INSERT INTO ku_styling_printed_labels(item,printed)
            SELECT id,? FROM ku_styling_items WHERE id IN (${batch.map(()=>'?').join(',')})
            ORDER BY id ON DUPLICATE KEY UPDATE printed=ku_styling_printed_labels.printed`,[printed,...batch]);
          await db.execute(`DELETE FROM ku_styling_reprint_requests WHERE item IN (${batch.map(()=>'?').join(',')})`,batch);
        }
      });
    },
    async stylingLinkRental(job,id){
      return transaction(async db=>{
        await db.execute('SELECT id FROM ku_catalog WHERE id=1 FOR UPDATE');
        if(await lockJob(db,job))throw stylingError('Oppdraget er avsluttet.',409);
        const [rows]=await db.execute('SELECT body FROM ku_workflow FOR UPDATE');
        const orders=rows.map(row=>JSON.parse(row.body)),order=orders.find(r=>r.id===id);
        if(!order?.reserved||!['accepted','confirmed'].includes(order.status)||orders.some(r=>r.id!==id&&r.stylingJobId===job)||order.stylingJobId&&order.stylingJobId!==job)
          throw stylingError('Kontroller at leiereservasjonen og oppdraget er ledige for kobling.',409);
        if(order.stylingJobId===job)return;
        order.stylingJobId=job;order.revision++;
        await db.execute('UPDATE ku_workflow SET body=? WHERE id=?',[JSON.stringify(order),id]);
      });
    },
    async stylingJob(address,actor){
      const id=randomUUID();await query('INSERT INTO ku_styling_jobs VALUES(?,?,?,?)',[id,address,actor,Date.now()]);return {id};
    },
    async stylingDeleteJob(id){
      try{
        await transaction(async db=>{await db.execute('SELECT id FROM ku_catalog WHERE id=1 FOR UPDATE');await guardRentalJob(db,id);await db.execute('DELETE FROM ku_styling_jobs WHERE id=?',[id]);});
      }catch(error){
        if(error.code==='ER_ROW_IS_REFERENCED_2'){
          throw stylingError('Skann inn alle møblene på oppdraget før du sletter det.',409);
        }
        throw error;
      }
    },
    async stylingJobReturns(id,admin=false){
      if(!admin&&(await query('SELECT job FROM ku_styling_job_closures WHERE job=?',[id]))[0].length)throw stylingError('Oppdraget er avsluttet.',403);
      const [units]=await query(`SELECT i.id,i.product,i.name,i.state,i.revision,i.job,CASE WHEN h.id<=cut.last_whole_event THEN NULL ELSE s.side END AS side,
        h.state AS movement,h.id=(SELECT MAX(latest.id) FROM ku_styling_history latest WHERE latest.item=i.id) AS is_latest
        FROM (SELECT item,MAX(id) AS history_id FROM ku_styling_history WHERE job=? AND state IN ('out','check','returned','pick-undone','transferred','transferred-in','damaged','missing','sold','scrapped','lost') GROUP BY item) movements
        JOIN ku_styling_history h ON h.id=movements.history_id
        JOIN ku_styling_items i ON i.id=h.item
        LEFT JOIN ku_styling_set_splits cut ON cut.item=i.id LEFT JOIN ku_styling_item_sides s ON s.item=i.id ORDER BY i.name,i.id`,[id]);
      const [deviations]=await query('SELECT item,kind,note FROM ku_styling_job_deviations WHERE job=? ORDER BY item,kind',[id]);
      const [history]=await query(`SELECT h.item AS id,i.name,i.product,CASE WHEN h.id<=cut.last_whole_event THEN NULL ELSE s.side END AS side,h.state,h.created,h.actor
        FROM ku_styling_history h JOIN ku_styling_items i ON i.id=h.item
        LEFT JOIN ku_styling_set_splits cut ON cut.item=i.id LEFT JOIN ku_styling_item_sides s ON s.item=i.id
        WHERE h.job=? OR (h.job IS NULL AND h.state IN ('ready','held') AND h.id IN (
          SELECT (SELECT MIN(n.id) FROM ku_styling_history n WHERE n.item=c.item AND n.id>c.id)
          FROM ku_styling_history c WHERE c.job=? AND c.state='check'
        )) ORDER BY h.created DESC,h.id DESC`,[id,id]);
      if(!admin)return {units,deviations,history};
      const [matches]=await query("SELECT body FROM ku_workflow WHERE JSON_UNQUOTE(JSON_EXTRACT(body,'$.stylingJobId'))=?",[id]);
      const rentals=matches.map(row=>JSON.parse(row.body)).filter(r=>r.kind!=='purchase'&&r.stylingJobId===id);
      const active=rentals.filter(r=>r.reserved);
      const rental=active.length===1?active[0]:rentals.length===1?rentals[0]:null;
      if(!rental)return {units,deviations,history};
      const progress=(await rentalJobProgress(query,[rental])).get(rental.id);
      return {units,deviations,history,enquiry:{id:rental.id,status:rental.status,progress}};

    },
    async stylingReviewReturns(id,units,actor){
      return transaction(async db=>{
        if(await lockJob(db,id))throw stylingError('Oppdraget er avsluttet.',409);
        for(const unit of [...units].sort((a,b)=>a.id.localeCompare(b.id))){
          const [[item]]=await db.execute('SELECT * FROM ku_styling_items WHERE id=? FOR UPDATE',[unit.id]);
          const [[latest]]=await db.execute('SELECT job,state FROM ku_styling_history WHERE item=? ORDER BY id DESC LIMIT 1',[unit.id]);
          const awaitingReview=item?.state==='check'&&latest?.state==='check';
          const damagedAfterScan=unit.note&&item?.state==='ready'&&['returned','pick-undone'].includes(latest?.state);
          if((!awaitingReview&&!damagedAfterScan)||item.revision!==unit.revision||latest?.job!==id){
            throw stylingError('Returlisten er endret. Oppdater valget og prøv igjen.',409);
          }
          await recordMove(db,item,nextMovement(item,unit.note?'hold':'ready'),actor,id);
          if(unit.note)await db.execute("INSERT INTO ku_styling_job_deviations(job,item,kind,note) VALUES(?,?,'damage',?) ON DUPLICATE KEY UPDATE note=?",[id,item.id,unit.note,unit.note]);
        }
      });
    },
    async stylingCloseJob(id,missingNote,actor,options={}){
      return transaction(async db=>{
        await db.execute('SELECT id FROM ku_catalog WHERE id=1 FOR UPDATE');
        if(await lockJob(db,id))return;
        const [items]=await db.execute('SELECT id,state FROM ku_styling_items WHERE job=?',[id]);
        if(items.some(item=>item.state==='assigned'))throw stylingError('Sjekk ut eller fjern møblene som er lagt til før du avslutter oppdraget.',409);
        if(items.length)throw stylingError('Registrer avvik eller sjekk møblene ut fra oppdraget før avslutning.',409);
        const result=await closeLinkedRental(db,id,missingNote,options);
        await db.execute('INSERT INTO ku_styling_job_closures(job,closed,actor) VALUES(?,?,?)',[id,Date.now(),actor]);
        return result;
      });
    },
    async stylingCorrectUnused(product,count,expected,restore,actor){
      return transaction(async db=>{
        const from=restore?'withdrawn':'held';
        const to=restore?'held':'withdrawn';
        const [items]=await db.execute(
          'SELECT id,revision FROM ku_styling_items WHERE product=? AND state=? AND job IS NULL AND NOT EXISTS (SELECT 1 FROM ku_stock_retirements r WHERE r.item=ku_styling_items.id) ORDER BY id FOR UPDATE',
          [product,from]
        );
        const eligible=restore?items:items.filter(item=>item.revision===1);
        if(eligible.length!==expected)throw stylingError('Listen over etiketter er endret. Prøv igjen.',409);
        if(eligible.length<count)throw stylingError('Det er for få ubrukte etiketter til denne korrigeringen.');
        for(const item of eligible.slice(0,count)){
          await recordMove(db,item,{state:to,job:null},actor,null);
        }
        return {count};
      });
    },
    async stylingRegister(product,count,actor){
      return transaction(async db=>{
        const ids=[];
        for(let n=0;n<count;n++){
          for(const side of fixedSofaParts(product.id)||(product.moduleRole==='base'&&!product.qrStock?['left','right']:[null]))ids.push(await createStylingItem(db,product,actor,side));
        }
        return {ids};
      });
    },
    async stylingSplit(id,revision,products,actor){
      return transaction(async db=>{
        const [[item]]=await db.execute('SELECT * FROM ku_styling_items WHERE id=? FOR UPDATE',[id]);
        const product=products.find(p=>p.id===item?.product);
        const fixed=fixedSofaParts(product?.id);
        const allowed=fixed?['held','ready'].includes(item?.state)&&!item.job:product?.moduleRole==='base'&&!product.qrStock&&item?.state==='ready';
        if(!item||!allowed||item.revision!==revision)throw stylingError('Kontroller at sofaen kan deles og ikke er på oppdrag.',409);
        const [[side]]=await db.execute('SELECT side FROM ku_styling_item_sides WHERE item=? FOR UPDATE',[id]);
        if(side)throw stylingError('Modulene er allerede registrert.',409);
        await db.execute("INSERT INTO ku_styling_item_sides(item,side) VALUES(?,'left')",[id]);
        await db.execute('UPDATE ku_styling_items SET revision=revision+1 WHERE id=?',[id]);
        const ids=[id];
        for(const role of (fixed||['left','right']).slice(1)){
          ids.push(await createStylingItem(db,product,actor,role,item.state));
        }
        if(fixed){
          await db.execute('INSERT INTO ku_styling_set_splits(item,last_whole_event) SELECT ?,COALESCE(MAX(id),0) FROM ku_styling_history WHERE item=?',[id,id]);
          for(const unit of ids)await db.execute('REPLACE INTO ku_styling_reprint_requests(item) VALUES(?)',[unit]);
        }
        return {ids};
      });
    },
    async stylingReturnAll(job,expected,actor){
      return transaction(async db=>{
        await db.execute('SELECT id FROM ku_catalog WHERE id=1 FOR UPDATE');
        if(await lockJob(db,job))throw stylingError('Oppdraget er avsluttet.',409);
        const [units]=await db.execute(`SELECT i.id,i.state,i.revision FROM ku_styling_items i WHERE
          (i.job=? AND i.state IN ('assigned','out')) OR (i.state='check' AND EXISTS (
            SELECT 1 FROM ku_styling_history h WHERE h.item=i.id AND h.job=? AND h.state='check'
            AND h.id=(SELECT MAX(last.id) FROM ku_styling_history last WHERE last.item=i.id)))
          ORDER BY i.id FOR UPDATE`,[job,job]);
        const revisions=new Map(expected.map(unit=>[unit.id,unit.revision]));
        if(units.length!==expected.length||units.some(unit=>revisions.get(unit.id)!==unit.revision))
          throw stylingError('Møbellisten er endret. Kontroller antallet og prøv igjen.',409);
        for(const unit of units)await recordMove(db,unit,{state:'ready',job:null},actor,job,unit.state==='assigned'?'unassigned':'returned');
        return {count:units.length};
      });
    },
    async stylingItemDeviation({id,job,revision,kind,note},actor){
      return transaction(async db=>{
        await db.execute('SELECT id FROM ku_catalog WHERE id=1 FOR UPDATE');
        if(await lockJob(db,job))throw stylingError('Oppdraget er avsluttet.',409);
        const [[unit]]=await db.execute('SELECT * FROM ku_styling_items WHERE id=? FOR UPDATE',[id]);
        if(unit?.job!==job||unit.revision!==revision||!['assigned','out'].includes(unit.state))
          throw stylingError('Møbelet har endret status.',409);
        await db.execute('REPLACE INTO ku_styling_job_deviations(job,item,kind,note) VALUES(?,?,?,?)',[job,id,kind,note]);
        await recordMove(db,unit,{state:'held',job:null},actor,job,kind==='damage'?'damaged':'missing');
        return {ok:true};
      });
    },
    async stylingCheckoutAll(job,actor){
      return transaction(async db=>{
        await db.execute('SELECT id FROM ku_catalog WHERE id=1 FOR UPDATE');
        if(await lockJob(db,job))throw stylingError('Oppdraget er avsluttet.',409);
        await guardRentalJob(db,job);
        const [items]=await db.execute("SELECT id,state,job FROM ku_styling_items WHERE job=? AND state='assigned' ORDER BY id FOR UPDATE",[job]);
        for(const item of items)await recordMove(db,item,nextMovement(item,'out',job),actor,job);
        return {count:items.length};
      });
    },
    async stylingTransferAll({fromJob,job,address,count,outCount},actor){
      return transaction(async db=>{
        await db.execute('SELECT id FROM ku_catalog WHERE id=1 FOR UPDATE');
        await guardRentalJob(db,fromJob,job);
        for(const lockedJob of (job?[fromJob,job]:[fromJob]).sort()){
          if(await lockJob(db,lockedJob))throw stylingError('Et av oppdragene er avsluttet.',409);
        }
        const [items]=await db.execute("SELECT id,state,job FROM ku_styling_items WHERE job=? AND state IN ('assigned','out') ORDER BY id FOR UPDATE",[fromJob]);
        if(items.length!==count||items.filter(item=>item.state==='out').length!==outCount){
          throw stylingError('Møbellisten er endret. Kontroller antallet og prøv igjen.',409);
        }
        const at=Date.now();
        if(!job){
          job=randomUUID();
          await db.execute('INSERT INTO ku_styling_jobs VALUES(?,?,?,?)',[job,address,actor,at]);
        }
        for(const item of items){
          const out=item.state==='out';
          await db.execute('INSERT INTO ku_styling_history(item,actor,state,job,created) VALUES(?,?,?,?,?)',
            [item.id,actor,out?'transferred':'unassigned',fromJob,at]);
          await recordMove(db,item,{state:item.state,job},actor,job,out?'transferred-in':'assigned',at);
        }
        return {job,count:items.length};
      });
    },
    async stylingTransfer(input,actor){
      const {fromJob,job,id,revision}=input;
      return transaction(async db=>{
        await db.execute('SELECT id FROM ku_catalog WHERE id=1 FOR UPDATE');
        await guardRentalJob(db,fromJob,job);
        for(const lockedJob of [fromJob,job].sort()){
          const closed=await lockJob(db,lockedJob);
          if(lockedJob===job&&closed)throw stylingError('Oppdraget er avsluttet.',409);
        }
        const [[item]]=await db.execute('SELECT * FROM ku_styling_items WHERE id=? FOR UPDATE',[id]);
        if(!item||item.revision!==revision||item.job!==fromJob||!['assigned','out'].includes(item.state)){
          throw stylingError('Møbelets status eller oppdrag er endret. Skann på nytt.',409);
        }
        const previousState=item.state==='out'?'transferred':'unassigned';
        await db.execute('INSERT INTO ku_styling_history(item,actor,state,job,created) VALUES(?,?,?,?,?)',[id,actor,previousState,fromJob,Date.now()]);
        const move={state:'out',job};
        await recordMove(db,item,move,actor,job,item.state==='out'?'transferred-in':'out');
        return move;
      });
    },
    async stylingMove(input,actor){
      return transaction(async db=>{
        // Styling assignments have no planned return date. Protect peak outstanding
        // rental demand from today onward, serialized with rental confirmations.
        const takesStock=['assign','out','qr-out','scan'].includes(input.action);
        if(takesStock)await db.execute('SELECT id FROM ku_catalog WHERE id=1 FOR UPDATE');
        const afterApproval=input.action==='ready'&&lockStockCatalog?await lockStockCatalog(db):null;
        if(['in','out','qr-out','scan','assign','unassign'].includes(input.action)){
          if(await lockJob(db,input.job))throw stylingError('Oppdraget er avsluttet.',409);
        }
        if(input.id===undefined&&input.action==='qr-out'&&input.manualProduct&&input.pickLine===input.manualProduct){
          const [[progress]]=await db.execute("SELECT COUNT(*) AS picked FROM ku_styling_items WHERE job=? AND product=? AND state='out'",[input.job,input.manualProduct]);
          if(progress.picked!==input.expectedPicked)throw stylingError('Plukkantallet har endret seg. Kontroller linjen på nytt.',409);
          const [[available]]=await db.execute(`SELECT i.id,i.revision FROM ku_styling_items i WHERE i.product=? AND i.state='ready' AND i.job IS NULL
            AND NOT EXISTS (SELECT 1 FROM ku_styling_item_sides s WHERE s.item=i.id) ORDER BY i.id LIMIT 1 FOR UPDATE`,[input.manualProduct]);
          if(!available)throw stylingError('Ingen ledige eksemplarer på lager.',409);
          input={...input,id:available.id,revision:available.revision};
        }
        const [[item]]=await db.execute('SELECT * FROM ku_styling_items WHERE id=? FOR UPDATE',[input.id]);
        if(!item || item.revision!==input.revision)throw stylingError('Møbelet er endret. Kontroller status og prøv igjen.',409);
        if(input.manualProduct!==undefined){
          const [[catalog]]=await db.execute('SELECT body FROM ku_catalog WHERE id=1');
          const product=JSON.parse(catalog.body).find(p=>p.id===item.product);
          if(input.manualProduct!==item.product||!product?.manualJobPick||product.deletedAt||!['qr-out','in'].includes(input.action))
            throw stylingError('Produktet er ikke tilgjengelig for denne manuelle registreringen.',409);
        }
        if(input.action==='assign')await guardRentalJob(db,input.job);
        let action=input.action==='qr-out'?'out':input.action;
        if(action==='scan'&&item.state==='assigned'&&item.job===input.job){
          const [orders]=await db.execute(activeRentalsSQL);
          if(orders.some(row=>{const r=JSON.parse(row.body);return r.reserved&&r.stylingJobId===item.job;}))action='out';
        }
        const move=nextMovement(item,action,input.job);
        const returned=input.action==='scan'&&move.state==='ready';
        let historyJob=move.job||item.job;
        if(item.state==='check'){
          const [[inspection]]=await db.execute('SELECT job FROM ku_styling_history WHERE item=? ORDER BY id DESC LIMIT 1',[item.id]);
          historyJob=inspection?.job??null;
          if(historyJob&&await lockJob(db,historyJob))throw stylingError('Oppdraget er avsluttet.',409);
        }
        const at=Date.now();
        let movement=returned||input.action==='in'?'returned':move.state;
        if(returned&&item.state==='out'){
          const [[last]]=await db.execute('SELECT state,job,created FROM ku_styling_history WHERE item=? ORDER BY id DESC LIMIT 1',[item.id]);
          const elapsed=at-Number(last?.created);
          if(last?.job===historyJob&&['out','transferred-in'].includes(last.state)&&elapsed<=86400000&&input.confirmRecentReturn!==true){
            return {confirmationRequired:'recent-job-return'};
          }
          if(last?.state==='out'&&last.job===historyJob&&elapsed>=0&&elapsed<=6*60*60*1000)movement='pick-undone';
        }
        await recordMove(db,item,move,actor,historyJob,movement,at);
        if(takesStock&&item.state==='ready'&&move.job){
          const [rows]=await db.execute(activeRentalsSQL);
          const [[part]]=rows.length?await db.execute('SELECT side FROM ku_styling_item_sides WHERE item=?',[item.id]):[[]];
          const orders=rows.map(row=>JSON.parse(row.body));
          const outstanding=await pickedReservations(db,orders,undefined,part?.side);
          const own=outstanding.find(order=>order.reserved&&order.stylingJobId===move.job);
          const picked=own?.picked?.get(item.product)?.total||0;
          const required=orders.find(order=>order.id===own?.id)?.requirements.find(line=>line.id===item.product)?.quantity||0;
          // A scanned unit fulfils this job even when the next unit is still awaiting check-in.
          // Additional units and every other customer's outstanding demand stay protected.
          const fulfillsOwn=move.state==='out'&&picked>0&&picked<=required;
          const today=osloToday(),reserved=reservedQuantity(outstanding,item.product,today,'9999-12-31',fulfillsOwn?own.id:'',today);
          if(reserved){
            const [[catalog]]=await db.execute('SELECT body FROM ku_catalog WHERE id=1');
            const [stock]=await reservationStock(db,JSON.parse(catalog.body).filter(p=>p.id===item.product),item.product,part?.side);
            if(!stock||stock.stock-stock.unavailable<reserved)throw stylingError('Antallet som er igjen på lager trengs til en bekreftet leiereservasjon.',409);
          }
        }
        if(input.pickLine!==undefined){
          if(input.action!=='qr-out'||input.pickLine!==item.product)throw stylingError('Kontroller produktet på plukklisten.',409);
          if(item.state!=='assigned'){
            const [rows]=await db.execute(activeRentalsSQL);
            const order=rows.map(row=>JSON.parse(row.body)).find(r=>r.reserved&&r.stylingJobId===input.job);
            const quantity=order?.requirements.find(line=>line.id===item.product)?.quantity||0;
            const [[part]]=await db.execute('SELECT side FROM ku_styling_item_sides WHERE item=?',[item.id]);
            const [progress]=await pickedReservations(db,order?[order]:[],undefined,part?.side);
            if(!quantity||(progress?.picked?.get(item.product)?.total||0)>quantity)
              throw stylingError('Plukklinjen er allerede ferdig eller har blitt endret.',409);
          }
        }
        if(afterApproval)await afterApproval(item.product);
        return movement==='pick-undone'?{...move,movement}:move;
      });
    },
    async stylingHistory(id){return (await query('SELECT actor,state,job,created FROM ku_styling_history WHERE item=? ORDER BY id DESC',[id]))[0];},
    async stylingUsageHistory(){return (await query("SELECT h.item,i.product,h.state,h.job,h.created FROM ku_styling_history h JOIN ku_styling_items i ON i.id=h.item ORDER BY h.item,h.id"))[0];},
    async stylists(){return (await query('SELECT email,active,password_hash IS NOT NULL AS registered FROM ku_stylists ORDER BY email'))[0];},
    async stylingInvite(email,hash,replace=false){
      await transaction(async db=>{
        const [[current]]=await db.execute('SELECT active,password_hash IS NOT NULL AS registered FROM ku_stylists WHERE email=? FOR UPDATE',[email]);
        if(current?.active&&current.registered&&!replace)throw stylingError('Stylisten har allerede en aktiv konto.',409);
        await db.execute('INSERT INTO ku_stylists(email,invitation,expires) VALUES(?,?,?) ON DUPLICATE KEY UPDATE invitation=VALUES(invitation),expires=VALUES(expires),active=TRUE,password_hash=NULL',[email,hash,Date.now()+86400000]);
        await db.execute('DELETE FROM ku_stylist_sessions WHERE email=?',[email]);
      });
    },
    async stylingDisable(email){await transaction(async db=>{
      await db.execute('UPDATE ku_stylists SET active=FALSE,invitation=NULL,password_hash=NULL WHERE email=?',[email]);
      await db.execute('DELETE FROM ku_stylist_sessions WHERE email=?',[email]);
    });},
    async stylingClaim(hash,password){
      const [result]=await query('UPDATE ku_stylists SET password_hash=?,invitation=NULL WHERE active=TRUE AND invitation=? AND expires>?',[password,hash,Date.now()]);
      if(!result.affectedRows)throw stylingError('Invitasjonen er brukt eller utløpt.',403);
    },
    async stylingPassword(email){return (await query('SELECT password_hash FROM ku_stylists WHERE email=? AND active=TRUE',[email]))[0][0]?.password_hash;},
    async stylingSession(token){return (await query('SELECT s.email FROM ku_stylist_sessions s JOIN ku_stylists u ON u.email=s.email WHERE s.token=? AND s.expires>? AND u.active=TRUE',[token,Date.now()]))[0][0]?.email;},
    async stylingSignIn(email,passwordHash,token){
      await query('DELETE FROM ku_stylist_sessions WHERE expires<=?',[Date.now()]);
      const [r]=await query('INSERT INTO ku_stylist_sessions(token,email,expires) SELECT ?,email,? FROM ku_stylists WHERE email=? AND active=TRUE AND password_hash=?',[token,Date.now()+28800000,email,passwordHash]);if(!r.affectedRows)throw stylingError('Logg inn igjen.',401);
    },
    async stylingSignOut(token){await query('DELETE FROM ku_stylist_sessions WHERE token=?',[token]);}
  };
}
