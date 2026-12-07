import {activeRentalsSQL} from './rental-picking.mjs';
import {canConfirmReturn} from '../public/admin/return-eligibility.js';
import {isBeddingAddon} from '../public/addon-model.js';
import {inventoryCounts} from './qr-catalog-stock.mjs';
import {guardPendingMail,returnedRental,queueReturnThanks} from './return-completion.mjs';

function fail(message,status=409){throw Object.assign(Error(message),{status});}

// Caller holds the catalog and job locks. Count each physical label once,
// even when a unit was picked repeatedly or has since left on another job.
async function allReturned(db,job,rental){
 const [issues]=await db.execute('SELECT item FROM ku_styling_job_deviations WHERE job=? LIMIT 1',[job]);
 if(issues.length)return false;
 const [units]=await db.execute(`SELECT i.product,s.side,h.state FROM ku_styling_history h
   JOIN ku_styling_items i ON i.id=h.item
   LEFT JOIN ku_styling_item_sides s ON s.item=h.item
   WHERE h.id IN (SELECT MAX(id) FROM ku_styling_history WHERE job=? GROUP BY item)`,[job]);
 if(units.some(u=>!['returned','pick-undone','unassigned','ready'].includes(u.state)))return false;
 const groups=new Map();
 for(const {product,side,state} of units){
   if(state!=='returned')continue;
   const key=JSON.stringify([product,side]);
   if(!groups.has(key))groups.set(key,{product,side,total:0});
   groups.get(key).total++;
 }
 if(!groups.size)return false;
 const counts=inventoryCounts(groups.values());
 const [picks]=await db.execute('SELECT product,quantity FROM ku_styling_bedding_picks WHERE job=? AND rental=?',[job,rental.id]);
 return rental.requirements.every(({id,quantity})=>{
   const manual=isBeddingAddon(id)?Number(picks.find(p=>p.product===id)?.quantity||0):0;
   return (counts.get(id)?.total||0)+manual>=quantity;
 });
}

export async function closeLinkedRental(db,job,note,{admin,revision,mailEnabled,sendThanks=true}){
 const [rows]=await db.execute(activeRentalsSQL);
 const linked=rows.filter(row=>{const r=JSON.parse(row.body);return r.stylingJobId===job&&r.reserved&&(!r.kind||r.kind==='rental');});
 if(!linked.length)return;
 if(linked.length!==1||note)return 'manual';
 const rental=JSON.parse(linked[0].body);
 if(!canConfirmReturn(rental)||!rental.requirements?.length||!rental.email||!Array.isArray(rental.history)
    ||rental.returnedAt||rental.history.some(h=>h.type==='return')||!await allReturned(db,job,rental))return 'manual';
 if(!admin)fail('En administrator må avslutte leieoppdraget for å bekrefte retur.',403);
 if(!Number.isInteger(revision)||revision!==rental.revision)fail('Leiesaken er endret. Last inn oppdraget på nytt.');
 if(sendThanks&&!mailEnabled)fail('E-postsending er deaktivert. Bekreft returen manuelt under Henvendelser.',503);
 const [[locked]]=await db.execute('SELECT body FROM ku_workflow WHERE id=? FOR UPDATE',[rental.id]);
 if(!locked||locked.body!==linked[0].body)fail('Leiesaken er endret. Last inn oppdraget på nytt.');
 await guardPendingMail(db,rental,'complete');
 const next=returnedRental(rental,sendThanks);
 next.updatedAt=next.returnedAt;
 next.revision++;
 if(sendThanks)await queueReturnThanks(db,next);
 await db.execute('UPDATE ku_workflow SET body=? WHERE id=?',[JSON.stringify(next),next.id]);
 return sendThanks?'queued':'completed';
}
