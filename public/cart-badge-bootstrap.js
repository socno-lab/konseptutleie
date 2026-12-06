// Generated with node scripts/build-enquiry-bundle.mjs.
(function paintBadges(cartProductCount){
 function read(area,key){try{return JSON.parse(window[area].getItem(key)||'null');}catch{return null;}}
 const custom=read('sessionStorage','konsept-custom-request-v1');
 const counts={
  count:cartProductCount(read('localStorage','konsept-cart-v1'),read('localStorage','konsept-sofas-v1'),{rental:true,maximum:99})+(custom?.active===true&&typeof custom.text==='string'?1:0),
  saleCount:cartProductCount(read('localStorage','konsept-sale-cart-v1'),read('localStorage','konsept-sale-sofas-v1'),{maximum:99})
 };
 let observer;
 function paint(){
  let badge;
  for(const [id,count] of Object.entries(counts)){
   const element=document.getElementById(id);
   if(!element)continue;
   badge=element;
   if(element.textContent!==String(count))element.textContent=String(count);
  }
  // Keep observing until the entire header has been parsed, including a count
  // whose opening/closing tags arrived in separate network chunks. Stop before
  // deferred application modules can validate and update the count themselves.
  if(badge?.closest('header')?.nextElementSibling)observer?.disconnect();
 }
 observer=new MutationObserver(paint);
 observer.observe(document.documentElement,{childList:true,subtree:true});
 paint();
 document.addEventListener('DOMContentLoaded',()=>observer.disconnect(),{once:true});
})(function cartProductCount(basket,setups,{rental=false,maximum=Infinity}={}){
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
});
