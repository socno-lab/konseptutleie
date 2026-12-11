import {inventoryCounts} from './qr-catalog-stock.mjs';
import {isBeddingAddon} from '../public/addon-model.js';
import {canConfirmReturn} from '../public/admin/return-eligibility.js';

function progress(r,job,events,picks){
 const grouped=new Map();
 for(const row of events){
  if(!['out','returned','transferred-in'].includes(row.state))continue;
  const key=JSON.stringify([row.product,row.side]);
  if(!grouped.has(key))grouped.set(key,{product:row.product,side:row.side,total:0});
  grouped.get(key).total++;
 }
 const counts=inventoryCounts(grouped.values());
 let picked=0,total=0;
 for(const {id,quantity} of r.requirements||[]){
  const manual=isBeddingAddon(id)?Number(picks.find(p=>p.rental===r.id&&p.product===id)?.quantity||0):0;
  picked+=Math.min(quantity,(counts.get(id)?.total||0)+manual);
  total+=quantity;
 }
 const returned=events.filter(e=>e.state==='returned').length;
 const blocked=events.some(e=>!['returned','pick-undone','unassigned','ready'].includes(e.state));
 const closed=!!job.closed,issues=Number(job.issues),out=Number(job.out),assigned=Number(job.assigned);
 const ready=!issues&&!out&&!assigned&&!blocked;
 const complete=!!returned&&total>0&&picked===total&&ready;
 const eligible=ready&&canConfirmReturn(r)&&r.reserved&&total>0&&!r.returnedAt&&!r.history?.some(h=>h.type==='return');
 return {closed,issues,out,assigned,returned,picked,total,complete,
  canConfirm:!!eligible,needsManual:!!eligible&&!complete,attention:closed&&['accepted','confirmed'].includes(r.status)};
}

// Fetch only operational data for linked jobs, independently of customer information.
export async function rentalJobProgress(query,records){
 const linked=records.filter(r=>r.stylingJobId&&r.kind!=='purchase'&&['accepted','confirmed'].includes(r.status));
 const ids=[...new Set(linked.map(r=>r.stylingJobId))];
 if(!ids.length)return new Map();
 const slots=ids.map(()=>'?').join(',');
 const [jobs]=await query(`SELECT j.id,c.closed,
 (SELECT COUNT(*) FROM ku_styling_job_deviations d WHERE d.job=j.id) AS issues,
 (SELECT COUNT(*) FROM ku_styling_items i WHERE i.job=j.id AND i.state='out') AS \`out\`,
 (SELECT COUNT(*) FROM ku_styling_items i WHERE i.job=j.id AND i.state<>'out') AS assigned
 FROM ku_styling_jobs j LEFT JOIN ku_styling_job_closures c ON c.job=j.id WHERE j.id IN (${slots})`,ids);
 const [events]=await query(`SELECT h.job,i.product,CASE WHEN h.id<=cut.last_whole_event THEN NULL ELSE s.side END AS side,h.state FROM ku_styling_history h
 JOIN ku_styling_items i ON i.id=h.item LEFT JOIN ku_styling_set_splits cut ON cut.item=h.item LEFT JOIN ku_styling_item_sides s ON s.item=h.item
 WHERE h.id IN (SELECT MAX(id) FROM ku_styling_history WHERE job IN (${slots}) GROUP BY job,item)`,ids);
 const [picks]=await query(`SELECT job,rental,product,quantity FROM ku_styling_bedding_picks WHERE job IN (${slots})`,ids);
 const result=new Map();
 for(const r of linked){
  const job=jobs.find(j=>j.id===r.stylingJobId);
  if(job)result.set(r.id,progress(r,job,events.filter(e=>e.job===job.id),picks.filter(p=>p.job===job.id)));
 }
 return result;
}
