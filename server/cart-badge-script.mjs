import {cartProductCount} from '../public/cart-product-count.js';
import {writeFile} from 'node:fs/promises';
// Keep the classic, parser-time badge and the hydrated storefront on one count model.
function paintBadges(cartProductCount){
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
}
export const cartBadgeScript=()=> '// Generated with node scripts/build-enquiry-bundle.mjs.\n('+paintBadges.toString()+')('+cartProductCount.toString()+');\n';
export const writeCartBadge=()=>writeFile(new URL('../public/cart-badge-bootstrap.js',import.meta.url),cartBadgeScript());
