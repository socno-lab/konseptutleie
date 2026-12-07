import {activeRentalsSQL} from './rental-picking.mjs';
import {rentalJobProgress} from './rental-job-progress.mjs';

import {guardPendingMail,returnedRental,queueReturnThanks} from './return-completion.mjs';

function fail(message,status=409){throw Object.assign(Error(message),{status});}

export async function closeLinkedRental(db,job,note,{admin,revision,mailEnabled,sendThanks=true,manualReturn=false}){
 const [rows]=await db.execute(activeRentalsSQL);
 const linked=rows.filter(row=>{const r=JSON.parse(row.body);return r.stylingJobId===job&&r.reserved&&(!r.kind||r.kind==='rental');});
 if(!linked.length)return;
 if(linked.length!==1||note)return 'manual';
 const rental=JSON.parse(linked[0].body);
 if(!rental.email||!Array.isArray(rental.history))return 'manual';
 const info=(await rentalJobProgress(db.execute.bind(db),[rental])).get(rental.id);
 if(!info?.canConfirm||(!info.complete&&!manualReturn))return 'manual';
 if(!admin)fail('En administrator må avslutte leieoppdraget for å bekrefte retur.',403);
 if(!Number.isInteger(revision)||revision!==rental.revision)fail('Leiesaken er endret. Last inn oppdraget på nytt.');
 if(sendThanks&&!mailEnabled)fail('E-postsending er deaktivert. Bekreft returen manuelt under Henvendelser.',503);
 const [[locked]]=await db.execute('SELECT body FROM ku_workflow WHERE id=? FOR UPDATE',[rental.id]);
 if(!locked||locked.body!==linked[0].body)fail('Leiesaken er endret. Last inn oppdraget på nytt.');
 await guardPendingMail(db,rental,'complete');
 const next=returnedRental(rental,sendThanks);
 if(info.needsManual)next.manualReturnConfirmed=true;
 next.updatedAt=next.returnedAt;
 next.revision++;
 if(sendThanks)await queueReturnThanks(db,next);
 await db.execute('UPDATE ku_workflow SET body=? WHERE id=?',[JSON.stringify(next),next.id]);
 return sendThanks?'queued':'completed';
}
