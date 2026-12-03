import {randomUUID} from 'node:crypto';
import {inventoryCounts,reservationStock} from './qr-catalog-stock.mjs';
import {checkReservation} from './enquiry-workflow.mjs';

export const activeRentalsSQL="SELECT body FROM ku_workflow WHERE JSON_EXTRACT(body,'$.requirements[0].id') IS NOT NULL";

export async function pickedReservations(db,orders,eligible,side){
 const jobs=orders.filter(r=>r.reserved&&r.stylingJobId).map(r=>r.stylingJobId);
 if(!jobs.length)return orders;
 const [rows]=await db.execute(`SELECT i.job,i.product,s.side,COUNT(*) AS total FROM ku_styling_items i
 LEFT JOIN ku_styling_item_sides s ON s.item=i.id WHERE i.state='out' AND i.job IN (${jobs.map(()=>'?').join(',')}) GROUP BY i.job,i.product,s.side`,jobs);
 return orders.map(order=>{
  if(!order.reserved||!order.stylingJobId)return order;
  const picked=inventoryCounts(rows.filter(row=>row.job===order.stylingJobId),side);
  return {...order,requirements:order.requirements.map(line=>({...line,quantity:Math.max(0,line.quantity-((!eligible||eligible.has(line.id))&&picked.get(line.id)?.total||0))})),picked};
 });
}

export async function reserveRental(db,order,products,orders,agreement=order){
 const outstanding=await pickedReservations(db,orders);
 const own=outstanding.find(r=>r.id===order.id)?.picked;
 const stock=await reservationStock(db,products);
 order.requirements=checkReservation(agreement,stock.map(p=>({...p,unavailable:p.unavailable-(own?.get(p.id)?.total||0)})),outstanding);
 order.reserved=true;
 order.reservation={start:agreement.deliveryDate,end:agreement.pickupDate};
 if(!order.stylingJobId){
  order.stylingJobId=randomUUID();
  await db.execute('INSERT INTO ku_styling_jobs VALUES(?,?,?,?)',[order.stylingJobId,(agreement.deliveryAddress||'Leieoppdrag '+order.id.slice(0,8)).slice(0,200),'Konseptuell',Date.now()]);
 }
}
