import {completeSofas} from '../public/styling/sofa-sets.js';
import {physicalRentalProduct} from '../public/new-rental-purposes.js';
export {physicalRentalProduct};

// A left and a right end module together represent one complete base sofa.
export function inventoryCounts(rows,side){
 const byProduct=new Map();
 for(const row of rows){
  if(!byProduct.has(row.product))byProduct.set(row.product,{});
  byProduct.get(row.product)[row.side||'whole']=row;
 }
 const result=new Map();
 for(const [product,parts] of byProduct){
  const count=field=>{
   const quantity=role=>Number(parts[role]?.[field]||0);
   return side?quantity('whole')+quantity(side):completeSofas(product,quantity);
  };
  result.set(product,{total:count('total'),ready:count('ready'),confirmed:count('confirmed')});
 }
 return result;
}

// A registration used to start in 'ready'. Only a later approval from 'held'
// confirms that the physical unit has been checked into the warehouse.
export const confirmedCheckInSQL=`EXISTS (SELECT 1 FROM ku_styling_history h
 WHERE h.item=i.id AND h.state='ready' AND 'held'=(
   SELECT prev.state FROM ku_styling_history prev WHERE prev.item=h.item AND prev.id<h.id ORDER BY prev.id DESC LIMIT 1
 ))`;

export async function promoteConfirmedStock(db,products,onlyProduct){
 const candidates=products.filter(p=>(!onlyProduct||p.id===onlyProduct)&&physicalRentalProduct(p));
 if(!candidates.length)return;
 const [rows]=await db.execute(`SELECT i.product,s.side,COUNT(*) AS confirmed
   FROM ku_styling_items i LEFT JOIN ku_styling_item_sides s ON s.item=i.id
   WHERE i.state<>'withdrawn' AND NOT EXISTS (SELECT 1 FROM ku_styling_catalog_stock m WHERE m.product=i.product)
   AND ${confirmedCheckInSQL}
   ${onlyProduct?'AND i.product=?':''} GROUP BY i.product,s.side`,onlyProduct?[onlyProduct]:[]);
 const counts=inventoryCounts(rows);
 for(const product of candidates){
  if((counts.get(product.id)?.confirmed||0)>=Math.max(1,product.stock||0)){
   await db.execute('INSERT IGNORE INTO ku_styling_catalog_stock(product) VALUES (?)',[product.id]);
   await db.execute('INSERT IGNORE INTO ku_stock_baselines(product,quantity) VALUES (?,?)',[product.id,product.stock||0]);
  }
 }
}

// Reads inside the catalog transaction see the same physical units as the QR tool.
// During migration, some labeled units can already be on styling jobs while the
// catalog still has a manual stock baseline.
export async function reservationStock(db,products,onlyProduct,side){
 const args=onlyProduct?[onlyProduct]:[];
 const [rows]=await db.execute("SELECT i.product,s.side,COUNT(*) AS total,SUM(i.state='ready') AS ready,SUM(i.state NOT IN ('assigned','out')) AS unassigned FROM ku_styling_items i LEFT JOIN ku_styling_item_sides s ON s.item=i.id WHERE i.state<>'withdrawn'"+(onlyProduct?' AND i.product=?':'')+" GROUP BY i.product,s.side",args);
 const [managedRows]=await db.execute('SELECT product FROM ku_styling_catalog_stock'+(onlyProduct?' WHERE product=?':''),args);
 const managed=new Set(managedRows.map(r=>r.product)),counts=inventoryCounts(rows,side);
 const unassigned=inventoryCounts(rows.map(r=>({...r,ready:r.unassigned})),side);
 return products.map(p=>{
  const units=counts.get(p.id);
  if(managed.has(p.id))return {...p,stock:units?.total||0,unavailable:(units?.total||0)-(units?.ready||0)};
  const onJobs=units?units.total-unassigned.get(p.id).ready:0;
  return onJobs?{...p,unavailable:(p.unavailable||0)+onJobs}:p;
 });
}
