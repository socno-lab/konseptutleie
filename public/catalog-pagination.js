import {syncRentalPeriodSlots} from './rental-period-slots.js?v=choicesfirst20261119';
const catalogues=new WeakMap();
const storagePrefix='konsept-catalog-page:v1:';
let nextCatalogueId=0;
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// First paint reserves the exact same status/button row that the client adopts.
export function catalogPaginationMarkup({id,total,visibleCount,initialPageSize=24,pageSize=24,noun='produkter'}){
 const remaining=Math.max(0,total-visibleCount);
 return '<div class="catalog-pagination"'+(total<=initialPageSize?' hidden':'')+'><p class="hint catalog-pagination-status" role="status" aria-live="polite">Viser '+visibleCount+' av '+total+' '+escape(noun)+'</p><button type="button" class="button dark catalog-pagination-button" aria-controls="'+escape(id)+'"'+(remaining<=0?' hidden':'')+'>Vis '+Math.min(pageSize,remaining)+' flere</button></div>';
}

function sessionStorageFor(container){try{return container.ownerDocument.defaultView?.sessionStorage;}catch{return null;}}
function storedCount(storage,key){try{const count=Number(storage?.getItem(storagePrefix+key));return Number.isSafeInteger(count)&&count>0?count:0;}catch{return 0;}}
function rememberCount(storage,key,count){try{storage?.setItem(storagePrefix+key,String(count));}catch{}}

// Reuse the controller when prices or the basket refresh. A new filter starts
// with one batch; only a fresh page restores the last count for its URL/filter.
export function mountCatalogPagination(container,options){
 if(!container)throw new TypeError('Katalogbeholder mangler.');
 if(!Array.isArray(options?.items)||typeof options.renderItem!=='function')throw new TypeError('Katalogen krever items og renderItem.');
 let state=catalogues.get(container);
 if(!state){state=createCatalogue(container,options);catalogues.set(container,state);}
 state.update(options);
 return state.controller;
}

function createCatalogue(container,initialOptions){
 const doc=container.ownerDocument,storage=initialOptions.storage===undefined?sessionStorageFor(container):initialOptions.storage;
 const existing=container.nextElementSibling;
 const controls=existing?.matches('.catalog-pagination')?existing:doc.createElement('div');controls.className='catalog-pagination';
 const status=controls.querySelector('.catalog-pagination-status')||doc.createElement('p');status.className='hint catalog-pagination-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const button=controls.querySelector('.catalog-pagination-button')||doc.createElement('button');button.type='button';button.className='button dark catalog-pagination-button';
 if(!container.id)container.id='catalog-page-list-'+(++nextCatalogueId);
 button.setAttribute('aria-controls',container.id);if(status.parentNode!==controls)controls.append(status);if(button.parentNode!==controls)controls.append(button);if(container.nextElementSibling!==controls)container.after(controls);
 let onVisible;
 let items=[],renderItem,key,preserveKey,pageSize=24,initialPageSize=24,visibleCount=0,tailNodes=[],noun='produkter',firstRender=true,destroyed=false;

 function updateControls(){
  onVisible?.(items.slice(0,visibleCount));
  status.textContent='Viser '+visibleCount+' av '+items.length+' '+noun;
  const remaining=items.length-visibleCount;
  button.hidden=remaining<=0;button.textContent='Vis '+Math.min(pageSize,remaining)+' flere';
  controls.hidden=items.length<=initialPageSize;
 }
 function appendCards(from,to){
  const markup=items.slice(from,to).map((item,index)=>renderItem(item,from+index)).join('');
  if(markup)container.insertAdjacentHTML('beforeend',markup);
 }
 function showMore(){
  if(destroyed||visibleCount>=items.length)return;
  for(const node of tailNodes)node.remove();
  const previous=visibleCount;visibleCount=Math.min(items.length,visibleCount+pageSize);
  appendCards(previous,visibleCount);container.append(...tailNodes);
  rememberCount(storage,key,visibleCount);updateControls();
  // When the last batch removes the button, retain a useful keyboard position.
  if(button.hidden){status.tabIndex=-1;status.focus({preventScroll:true});}
 }
 button.addEventListener('click',showMore);
 const controller={showMore,destroy(){if(destroyed)return;destroyed=true;button.removeEventListener('click',showMore);controls.remove();catalogues.delete(container);},get visibleCount(){return visibleCount;},get total(){return items.length;}};
 return {controller,update(options){
  const nextKey=String(options.key??''),requestedSize=Number(options.pageSize??24);
  pageSize=Number.isSafeInteger(requestedSize)&&requestedSize>0?requestedSize:24;
  const requestedInitial=Number(options.initialPageSize??pageSize);
  initialPageSize=Number.isSafeInteger(requestedInitial)&&requestedInitial>0?requestedInitial:pageSize;
  const requestedAlignment=Number(options.countAlignment??pageSize);
  const countAlignment=Number.isSafeInteger(requestedAlignment)&&requestedAlignment>0?requestedAlignment:pageSize;
  const previousCount=firstRender?storedCount(storage,nextKey):nextKey===key?visibleCount:0;
  // Keep seen products when responsive rows change. Align only to the current
  // row width; resizing must not reveal another complete 24-product batch.
  const desired=initialPageSize+Math.ceil(Math.max(0,previousCount-initialPageSize)/countAlignment)*countAlignment;
  const canReuseCards=firstRender||(nextKey===key&&options.preserveKey===preserveKey);preserveKey=options.preserveKey;
  onVisible=options.onVisible;items=options.items;renderItem=options.renderItem;noun=options.noun||'produkter';key=nextKey;
  visibleCount=Math.min(items.length,desired);firstRender=false;tailNodes=[];
  if(options.preserveInitialCards){
   const existing=new Map((canReuseCards?[...container.children]:[]).filter(node=>node.dataset.catalogRender).map(node=>[node.dataset.catalogRender,node]));
   const template=doc.createElement('template');template.innerHTML=items.slice(0,visibleCount).map((item,index)=>renderItem(item,index)).join('');
   // Reuse loaded cards. When prices or stock change, keep matching image nodes.
   const desiredKeys=new Set((canReuseCards?[...template.content.children]:[]).map(node=>node.dataset.catalogRender));
   const photos=new Map([...container.querySelectorAll('img')].filter(img=>!desiredKeys.has(img.closest('[data-catalog-render]')?.dataset.catalogRender)).map(img=>[img.getAttribute('src')+'|'+img.getAttribute('class'),img]));
   const nodes=[...template.content.children].map(node=>{
    const old=existing.get(node.dataset.catalogRender);if(old){existing.delete(node.dataset.catalogRender);syncRentalPeriodSlots(old,node);return old;}
    for(const img of node.querySelectorAll('img')){const key=img.getAttribute('src')+'|'+img.getAttribute('class'),photo=photos.get(key);if(photo&&photo.getAttribute('srcset')===img.getAttribute('srcset')&&photo.getAttribute('style')===img.getAttribute('style')){for(const attr of [...photo.attributes])if(!img.hasAttribute(attr.name))photo.removeAttribute(attr.name);for(const attr of img.attributes)if(photo.getAttribute(attr.name)!==attr.value)photo.setAttribute(attr.name,attr.value);img.replaceWith(photo);photos.delete(key);}}
    return node;
   });
   // Moving identical nodes with insertBefore avoids removing the whole grid.
   nodes.forEach((node,index)=>{if(container.children[index]!==node)container.insertBefore(node,container.children[index]||null);});
   while(container.children.length>nodes.length)container.lastElementChild.remove();
  }else{container.replaceChildren();appendCards(0,visibleCount);}
  if(options.tailHtml){const existing=new Set(container.childNodes);container.insertAdjacentHTML('beforeend',options.tailHtml);tailNodes=[...container.childNodes].filter(node=>!existing.has(node));}
  rememberCount(storage,key,visibleCount);updateControls();
 }};
}
