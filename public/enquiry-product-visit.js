// Retain explicitly selected checkboxes during a same-tab visit to a product.
// Text, dates and quantities already have their own draft and basket storage.
export function mountEnquiryProductVisit(form,mode='rent'){
 const buy=mode==='buy',key=buy?'konsept-purchase-product-visit':'konsept-rental-product-visit',names=['rentalTermsAccepted','termsAccepted','newsletterConsent'];
 let saved;
 try{saved=JSON.parse(sessionStorage.getItem(key)||'null');sessionStorage.removeItem(key);}catch{}
 const fromProduct=document.referrer&&new URL(document.referrer).origin===location.origin&&new URL(document.referrer).pathname===(buy?'/kjopsprodukt.html':'/leieprodukt.html');
 if(saved&&typeof saved==='object'&&(fromProduct||performance.getEntriesByType('navigation')[0]?.type==='back_forward')){
  if(buy&&typeof saved.couponDraft==='string'&&document.getElementById('couponInput'))document.getElementById('couponInput').value=saved.couponDraft;
  const restore=()=>{for(const name of names){
   const input=form.elements.namedItem(name);
   if(input&&Object.hasOwn(saved,name)){if(input.value===saved[name])input.checked=true;delete saved[name];}
  }};
  restore();
  if(Object.hasOwn(saved,'newsletterConsent')){
   const observer=new MutationObserver(()=>{restore();if(!Object.hasOwn(saved,'newsletterConsent'))observer.disconnect();});
   observer.observe(form,{subtree:true,childList:true});window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
  }
 }
 document.addEventListener('click',e=>{
  if(e.button!==0||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!e.target.closest('a[data-enquiry-product]'))return;
  const checked={};for(const name of names){const input=form.elements.namedItem(name);if(input?.checked&&!input.disabled)checked[name]=input.value;}
  if(buy)checked.couponDraft=document.getElementById('couponInput')?.value||'';
  try{sessionStorage.setItem(key,JSON.stringify(checked));}catch{}
 });
 window.addEventListener('pageshow',e=>{if(e.persisted)try{sessionStorage.removeItem(key);}catch{}});
}
