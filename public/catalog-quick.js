import {groupedColourCards} from './product-variants.js?v=fest20261114';
export function needsColourChoice(variants){
 return variants.length>1&&groupedColourCards(variants).length===1;
}
// Sibling controls keep the image and title as normal product links.
const mounts=new WeakMap();
const mobile=window.matchMedia('(max-width:640px)');
let dismissQuickNotice;
export function showQuickNotice(sale,updated=false){
 if(!mobile.matches)return false;
 dismissQuickNotice?.();
 const bag=document.getElementById(sale?'openSaleCart':'openCart');
 if(!bag)return false;
 const notice=document.createElement('div');
 notice.className='quick-confirmation';
 notice.setAttribute('role','status');
 const button=document.createElement('button');
 button.type='button';
 button.innerHTML=sale?'Produktet er lagt i <u>handlekurven</u>':'Produktet er lagt i <u>leieforespørselen</u>';
 if(updated)button.innerHTML=sale?'Oppsettet er oppdatert i <u>handlekurven</u>':'Oppsettet er oppdatert i <u>leieforespørselen</u>';
 document.body.append(notice);
 notice.append(button);
 const position=()=>{
  const rect=bag.getBoundingClientRect();
  const bottom=bag.closest('header')?.getBoundingClientRect().bottom||rect.bottom;
  notice.style.top=Math.max(8,bottom+8)+'px';
  notice.style.right=Math.max(12,Math.min(innerWidth-12-notice.offsetWidth,innerWidth-rect.right))+'px';
 };
 const hide=()=>{
  clearTimeout(timer);
  notice.remove();
  window.removeEventListener('resize',resize);
  window.removeEventListener('scroll',position);
  window.removeEventListener('pagehide',hide);
  dismissQuickNotice=null;
 };
 const resize=()=>mobile.matches?position():hide();
 const timer=setTimeout(hide,2500);
 dismissQuickNotice=hide;
 button.onclick=()=>{
  hide();
  if(location.pathname==='/foresporsel.html'){
   document.getElementById(sale?'saleCartItems':'cartItems')?.scrollIntoView({block:'center'});
  }else bag.click();
 };
 window.addEventListener('resize',resize);
 window.addEventListener('scroll',position,{passive:true});
 window.addEventListener('pagehide',hide);
 position();
 return true;
}
export function confirmQuick(grid,id){
 if(!mobile.matches)return;
 showQuickNotice(grid.id==='saleProducts');
 mounts.get(grid)?.();
 const box=[...grid.querySelectorAll('.catalog-quick')].find(x=>x.dataset.quickId===id);
 if(!box)return;
 box.classList.add('is-added');
 setTimeout(()=>box.classList.remove('is-added'),1200);
}
export function mountQuick(grid,read,change){
 if(!grid)return;
 if(mounts.has(grid)){mounts.get(grid)();return;}
 // A cached catalogue must not overwrite a basket edited on the product page.
 const key=grid.id==='saleProducts'?'konsept-sale-cart-v1':'konsept-cart-v1';
 let saved;
 function stored(){try{return localStorage.getItem(key);}catch{return null;}}
 window.addEventListener('pagehide',()=>{saved=stored();});
 window.addEventListener('pageshow',e=>{if(e.persisted&&stored()!==saved)location.reload();});
 const resize=new ResizeObserver(entries=>{
  for(const {target} of entries){
   const card=target.closest('article'),photo=card?.querySelector('.product-art,.sale-photo');
   if(!photo)continue;
   const strip=photo.querySelector('.rental-stock-strip');
   card.style.setProperty('--quick-bottom',photo.offsetTop+photo.offsetHeight-(strip?.offsetHeight||0)+'px');
  }
 });
 function sync(){
  for(const card of grid.querySelectorAll(':scope > article')){
   const link=card.querySelector('h3 a[data-product-link]'),photo=card.querySelector('.product-art,.sale-photo');
   if(!link||!photo)continue;
   const id=new URL(link.href).searchParams.get('produkt');
   const state=read(id,card);
   let box=card.querySelector('.catalog-quick');
   if(!state){if(box){resize.unobserve(photo);box.remove();}continue;}
   if(!box){
    box=document.createElement('div');box.className='catalog-quick';card.append(box);
    resize.observe(photo);
    const strip=photo.querySelector('.rental-stock-strip');if(strip)resize.observe(strip);
   }
   const {quantity,choose,full}=state;
   const key=JSON.stringify([id,quantity,choose,full]);
   if(box.dataset.state===key)continue;
   box.dataset.state=key;box.dataset.quickId=id;box.classList.toggle('has-quantity',!!quantity);
   const button=(action,label)=>{
    const b=document.createElement('button');b.type='button';b.dataset.quickAction=action;
    b.setAttribute('aria-label',label+' – '+link.textContent);b.title=label;
    b.textContent=action==='minus'?'−':'+';
    return b;
   };
   const plus=button(choose?'choose':'plus',choose?'Velg på produktsiden':quantity?'Øk antall':'Legg i kurven');
   plus.disabled=!!full;
   if(quantity){
    const n=document.createElement('span');n.textContent=quantity;n.setAttribute('aria-live','polite');
    box.replaceChildren(button('minus',quantity===1?'Fjern fra kurven':'Reduser antall'),n,plus);
   }else box.replaceChildren(plus);
  }
 }
 grid.addEventListener('click',event=>{
  const b=event.target.closest('[data-quick-action]');if(!b)return;
  event.preventDefault();event.stopPropagation();
  const card=b.closest('article'),id=b.parentElement.dataset.quickId,action=b.dataset.quickAction;
  if(mobile.matches&&b.parentElement.classList.contains('is-added'))return;
  if(action==='choose'){card.querySelector('h3 a[data-product-link]').click();return;}
  change(id,action==='plus'?1:-1);
  sync();
  if(event.detail===0){
   const box=[...grid.querySelectorAll('.catalog-quick')].find(x=>x.dataset.quickId===id);
   (box?.querySelector('[data-quick-action="'+action+'"]:enabled')||box?.querySelector('button:enabled'))?.focus({preventScroll:true});
  }
 });
 new MutationObserver(records=>{
  for(const r of records)for(const node of r.removedNodes)node.querySelectorAll?.('.product-art,.sale-photo,.rental-stock-strip').forEach(x=>resize.unobserve(x));
  sync();
 }).observe(grid,{childList:true});
 mounts.set(grid,sync);sync();
}
