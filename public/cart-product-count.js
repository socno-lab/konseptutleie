// Only the display count is grouped. Separate items (including textile add-ons)
// retain their own quantity. Missing or stale setups cannot add phantom products.
export function cartProductCount(basket,setups,{rental=false,maximum=Infinity}={}){
 if(!basket||typeof basket!=='object'||Array.isArray(basket))return 0;
 const left=new Map();
 let count=0;
 for(const [id,value] of Object.entries(basket)){
  const q=rental&&typeof value==='string'?Number(value):value;
  if(Number.isSafeInteger(q)&&q>0&&q<=maximum){left.set(id,q);count+=q;}
 }
 const seen=new Set();
 for(const s of Array.isArray(setups)?setups:[]){
  if(!s||typeof s.id!=='string'||!s.id||seen.has(s.id)||!s.selection||typeof s.selection!=='object'||Array.isArray(s.selection))continue;
  const parts=Object.entries(s.selection);
  if(!parts.length||!parts.every(([id,q])=>Number.isSafeInteger(q)&&q>0&&q<=(left.get(id)||0)))continue;
  seen.add(s.id);
  for(const [id,q] of parts){left.set(id,left.get(id)-q);count-=q;}
  count++;
 }
 return count;
}
