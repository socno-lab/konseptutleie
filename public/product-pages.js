import {recommendationLinks} from './rental-product-links.js';
import {schemaPhotos} from './product-image-descriptions.js';
import {catalogProductContext} from './catalog-product-context.js';
import {catalogLinkTarget} from './catalog-link-target.js';
import {catalogPositionKey} from './catalog-position.js?v=launch20261024';
import {purchaseProductText} from './purchase-copy.js?v=copy20261028';
import {renderRecommendations} from './product-recommendations.js?v=images20261215joins2senzohyggen';
import {productPagePaths,productPageUrl,safeCatalogReturn,productReturnLabel} from './product-page-model.js?v=kjopstur20261206';
import {mountPageAnchor} from './page-anchor.js?v=scrollrestore20261108b';
export const isProductPage=Object.values(productPagePaths).includes(location.pathname);
const primaryIds=new Set(['detail','modules','wall','saleDetail']);
let host,recommendationSource,selectedRecommendation;
// Content anchors wait for the rendered page; catalog returns keep their position.
const navigationType=performance.getEntriesByType('navigation')[0]?.type;
const refreshing=navigationType==='reload';
const pageAnchor=isProductPage?null:mountPageAnchor({restoreInitial:!refreshing&&navigationType!=='back_forward'});
// Reload position is separate from the return-to-catalogue bookmark.
const reloadKey=()=> 'reload:'+catalogPositionKey(location.href);
let reloadPosition=null,reloadInterrupted=false;
try{if(refreshing)reloadPosition=sessionStorage.getItem(reloadKey());}catch{}
addEventListener('pagehide',()=>{try{if(!document.querySelector('dialog[open]'))sessionStorage.setItem(reloadKey(),String(scrollY));}catch{}});
for(const type of ['wheel','touchstart','pointerdown','keydown'])addEventListener(type,()=>{reloadInterrupted=true;},{passive:true});
// Keep rental and purchase lists separate, even when both carts are used in one tab.
const enquiryPage=location.pathname==='/foresporsel.html';
const purchaseList=location.pathname==='/kjop.html'||(enquiryPage&&new URLSearchParams(location.search).get('type')==='kjop');
const listPath=purchaseList?'/kjop.html':'/utvalg.html';
const listKey='konsept-last-list:'+listPath;
const resumeKey=listKey+'-resume';
if(location.pathname===listPath)addEventListener('pagehide',()=>{
 try{
  if(!document.querySelector('dialog[open]'))
   sessionStorage.setItem(listKey,JSON.stringify({search:location.search,y:scrollY}));
  else sessionStorage.removeItem(listKey);
 }catch{}
});
if(enquiryPage)document.addEventListener('click',event=>{
 const link=event.target.closest('a.enquiry-back,a.cart-more-products');
 if(!link||event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 try{
  const saved=JSON.parse(sessionStorage.getItem(listKey));
  if(!saved||!Number.isFinite(saved.y))return;
  const params=new URLSearchParams(saved.search);
  const purpose=sessionStorage.getItem('konsept-purpose-v1');
  if(!purchaseList&&purpose&&params.get('bruk')!==purpose)return;
  const url=new URL(listPath,location.origin);
  url.search=params.toString();
  sessionStorage.setItem(resumeKey,JSON.stringify(saved));
  link.href=url.href;
 }catch{}
});
function restoreSavedPosition(position){
 if(position===null||reloadInterrupted)return;
 const y=Number(position)||0;let observer,frame,timer;
 const stop=()=>{observer?.disconnect();cancelAnimationFrame(frame);clearTimeout(timer);};
 const apply=()=>{if(reloadInterrupted){stop();return;}scrollTo({top:y,behavior:'instant'});};
 const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(apply);});};
 schedule();if(document.readyState!=='complete')addEventListener('load',schedule,{once:true});if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(schedule);observer.observe(document.querySelector('main')||document.body);}timer=setTimeout(stop,1500);
}


function setReturnLink(link){const dest=catalogReturn();link.href=dest;link.textContent=productReturnLabel(dest);}
function pageHost(){
 if(host)return host;
 host=document.getElementById('productPageHost');if(host){setReturnLink(host.querySelector('.product-page-back'));return host;}
 document.body.classList.add('product-page');document.body.classList.remove('catalog-page','occasion-page','home-page');host=document.createElement('div');host.id='productPageHost';
 const back=document.createElement('a');back.className='product-page-back';setReturnLink(back);const crumbs=document.createElement('nav');crumbs.className='product-breadcrumbs';crumbs.setAttribute('aria-label','Brødsmuler');const home=document.createElement('a');home.href='/';home.textContent='Hjem';crumbs.append(home,document.createTextNode(' / '),back);host.append(crumbs);
 const scope=document.getElementById('catalogPricingScope');if(scope)host.append(scope);
 const status=document.createElement('p');status.id='productPageStatus';status.setAttribute('role','status');status.textContent='Laster produkt …';host.append(status);document.querySelector('main').prepend(host);return host;
}
function rememberCatalogVisit(){
 try{
  sessionStorage.setItem(catalogPositionKey(location.href),String(scrollY));
  sessionStorage.setItem('konsept-last-catalog',location.href);
 }catch{}
}
export function catalogReturn(){
 const mode=location.pathname===productPagePaths.buy?'buy':'rent';
 return safeCatalogReturn(catalogProductContext(window,document.referrer).searchParams.get('retur'),mode,location.origin);
}
export function productLink(id,mode='rent',context={}){
 return productPageUrl(id,mode,{...context,origin:location.origin,returnTo:isProductPage?(location.pathname===productPagePaths[mode]?catalogReturn():context.returnTo||(mode==='buy'?'/kjop.html':'/utvalg.html')):context.returnTo||location.pathname+location.search+location.hash});
}
export function navigateProduct(id,mode,context={}){
 if(!isProductPage){rememberCatalogVisit();}
 location.assign(productLink(id,mode,context));
}
export function selectPageProduct(p,mode,context={}){
 if(!isProductPage)return;
 selectedRecommendation=p;
 const url=new URL(location.href);url.searchParams.set('produkt',p.id);for(const key of ['bruk','prisbruk','oppsett'])if(Object.hasOwn(context,key)&&(key==='oppsett'||url.searchParams.has(key)||url.searchParams.has('retur'))){if(context[key])url.searchParams.set(key,context[key]);else url.searchParams.delete(key);}history.replaceState({...history.state,catalogSource:catalogReturn()},'',url.pathname+url.search);
 document.title=(mode==='buy'?'Kjøp ':'Lei ')+p.name+' | Konseptuell';
 const description=document.querySelector('meta[name="description"]')||document.head.appendChild(document.createElement('meta'));description.name='description';description.content=[p.moduleSeries||p.name,mode==='buy'?purchaseProductText(p.material):p.material,mode==='buy'?'Send en uforpliktende kjøpsforespørsel. Ingen betaling eller bindende kjøp ved innsending.':'Velg antall og send en uforpliktende leieforespørsel.'].filter(Boolean).join(' · ');
 const canonical=new URL((mode==='buy'?'/kjopsprodukt.html':'/leieprodukt.html')+'?produkt='+encodeURIComponent(p.id),document.querySelector('link[rel=canonical]')?.href||location.origin).href;
 const link=document.querySelector('link[rel=canonical]');if(link)link.href=canonical;
 for(const [property,value] of [['og:title',document.title],['og:description',description.content],['og:url',canonical],['og:image',p.image?new URL(p.image,location.origin).href:'']]){const meta=document.querySelector('meta[property="'+property+'"]');if(meta)meta.content=value;}
 const schema=document.querySelector('script[type="application/ld+json"]');if(schema){try{const data=JSON.parse(schema.textContent);for(const node of data['@graph']||[]){if(['Product','Service'].includes(node['@type']))Object.assign(node,{'@id':canonical+'#'+(mode==='buy'?'product':'rental'),name:(mode==='buy'?'':'Leie av ')+p.name,description:description.content,url:canonical,...schemaPhotos(p,location.origin)});if(['Product','Service'].includes(node['@type'])){if(!p.image&&!p.gallery?.some(Boolean))delete node.image;if(p.brand?.trim())node.brand={'@type':'Brand',name:p.brand.trim()};else delete node.brand;}if(node['@type']==='Product'){node.sku=p.id;node.category=p.category;if(Number.isFinite(p.salePrice)&&p.salePrice>0)node.offers={'@type':'Offer',url:canonical,price:p.salePrice,priceCurrency:'NOK',seller:{'@id':'https://konseptuell.no/#organization'},description:'Pris inkl. mva. Frakt, levering og tilgjengelighet bekreftes i tilbudet.'};else delete node.offers;}if(node['@type']==='BreadcrumbList'){const last=node.itemListElement.at(-1);last.name=p.name;last.item=canonical;}}schema.textContent=JSON.stringify(data);}catch{schema.remove();}}
 refreshPageRecommendations();
}
function arrangeProduct(root,sale){
 const flow=sale?root:root.querySelector('.product-scroll');if(!flow||flow.querySelector(':scope>.product-page-media'))return;
 const intro=flow.querySelector(sale?'.sale-product-intro':'.product-intro');if(!intro)return;
 const media=document.createElement('div');media.className='product-page-media';const info=document.createElement('div');info.className='product-page-information';
 const copy=[...intro.children].find(x=>!x.matches('.sale-image-stage,.product-art,.product-image-stage'));if(copy)info.append(copy);
 media.append(intro);for(const selector of ['.sale-gallery','.product-gallery','#productPhotoCaption']){const gallery=flow.querySelector(selector);if(gallery)media.append(gallery);}
 for(const child of [...flow.children])info.append(child);if(!sale){const switcher=info.querySelector(':scope>.mode-switch');if(switcher)info.append(switcher);}if(!sale){const period=info.querySelector('[data-product-rental-period]');if(period)info.insertBefore(period,info.children[1]||null);}flow.append(media,info);
}
export function showSurface(node,label=''){
 if(!isProductPage||!primaryIds.has(node.id)){if(!node.open)node.showModal();return node;}
 document.getElementById('seoProduct')?.remove();
 const target=pageHost();let section=node;
 if(node.tagName==='DIALOG'){
  section=document.createElement('section');for(const attr of node.attributes)if(!['open','role','aria-modal'].includes(attr.name))section.setAttribute(attr.name,attr.value);
  section.classList.add('product-page-surface');section.append(...node.childNodes);node.replaceWith(section);target.insertBefore(section,target.querySelector('#productRecommendations'));
 }
 for(const other of target.querySelectorAll('.product-page-surface')){other.hidden=other!==section;other.open=other===section;}
 section.hidden=false;section.open=true;section.removeAttribute('inert');section.removeAttribute('data-initial-builder');
 for(const button of section.querySelectorAll('[data-close="'+section.id+'"]'))button.hidden=true;
 if(section.id==='saleDetail')arrangeProduct(section.querySelector('#saleDetailContent'),true);
 if(section.id==='detail')arrangeProduct(section.querySelector('#detailContent'),false);
 if(section.id==='modules'){const actions=section.querySelector('.module-actions'),controls=section.querySelector('.module-controls');if(actions&&controls){controls.append(actions);const heading=section.querySelector('.module-heading');if(heading)controls.prepend(heading);}}
 let heading=section.querySelector('h1,h2');if(heading?.tagName==='H2'){const h1=document.createElement('h1');for(const attr of heading.attributes)h1.setAttribute(attr.name,attr.value);h1.append(...heading.childNodes);heading.replaceWith(h1);heading=h1;}
 if(label&&heading&&['modules','wall'].includes(section.id))heading.textContent=label;
 const initial=document.getElementById('initialProductOverview');
 if(initial){
  const oldImage=initial.querySelector('[data-initial-product-photo]'),nextImage=section.querySelector('#saleDetailPhoto,.product-art img');
  if(oldImage&&nextImage&&oldImage.getAttribute('src')===nextImage.getAttribute('src')){for(const attr of [...oldImage.attributes])if(!nextImage.hasAttribute(attr.name))oldImage.removeAttribute(attr.name);for(const attr of nextImage.attributes)if(oldImage.getAttribute(attr.name)!==attr.value)oldImage.setAttribute(attr.name,attr.value);nextImage.replaceWith(oldImage);}
  const thumbnails=[...initial.querySelectorAll('[data-initial-gallery] img')];for(const next of section.querySelectorAll('.product-gallery img,.sale-gallery img')){const old=thumbnails.find(img=>img.getAttribute('src')===next.getAttribute('src'));if(old){old.alt=next.alt;next.replaceWith(old);}}
  const oldSummary=initial.querySelector('[data-product-summary]'),nextSummary=section.querySelector('[data-product-summary]');
  if(oldSummary&&nextSummary&&oldSummary.outerHTML===nextSummary.outerHTML)nextSummary.replaceWith(oldSummary);
  initial.remove();
 }
 document.getElementById('productPageStatus').hidden=true;
 refreshPageRecommendations();
 return section;
}
export function refreshPageRecommendations(){
 if(!isProductPage||!host||!selectedRecommendation||!recommendationSource)return;
 const {mode,getProducts,getContext}=recommendationSource,items=getProducts(),context=getContext();
 const source=catalogProductContext(window,document.referrer).searchParams.get('retur');
 const link=recommendationLinks(items,mode,{...context,oppsett:'',origin:location.origin},source&&catalogReturn(),productPageUrl);
 renderRecommendations(host,selectedRecommendation,items,mode,context,link);
}
export function closeSurface(node){if(node?.tagName==='DIALOG')node.close();}
export function productPageError(message){if(!isProductPage)return;const target=pageHost();const status=target.querySelector('#productPageStatus');status.hidden=false;status.textContent=message;}
export function restoreCatalogPosition(){
 if(isProductPage)return;
 if(pageAnchor.restore())return;
 if(refreshing){restoreSavedPosition(reloadPosition);return;}
 try{
  if(location.pathname===listPath){
   const resume=sessionStorage.getItem(resumeKey);
   sessionStorage.removeItem(resumeKey);
   if(resume&&navigationType==='navigate'){
    const saved=JSON.parse(resume);
    if(catalogPositionKey(listPath+saved.search)===catalogPositionKey(location.href)){
     restoreSavedPosition(saved.y);return;
    }
   }
  }
  const referrer=document.referrer?new URL(document.referrer):null;
  const fromProduct=referrer?.origin===location.origin&&Object.values(productPagePaths).includes(referrer.pathname);
  if(navigationType!=='back_forward'&&!fromProduct)return;
  const key=catalogPositionKey(location.href);
  const saved=sessionStorage.getItem(key);
  restoreSavedPosition(saved);
 }catch{}
}
export function installProductLinks(mode,getProducts,getContext=()=>({})){
 if(isProductPage){recommendationSource={mode,getProducts,getContext};pageHost();return;}
 let queued=false;
 const scan=()=>{queued=false;const products=getProducts();if(!products.length)return;
  for(const button of document.querySelectorAll('button[data-product],button[data-detail],button[data-build],button[data-rental-colour],#products button[data-wall]')){
   if(button.closest('dialog,.product-page-surface'))continue;
   const id=catalogLinkTarget(button.dataset,products);if(!products.some(p=>p.id===id))continue;
   const link=document.createElement('a');for(const attr of button.attributes)if(!['type','aria-pressed'].includes(attr.name))link.setAttribute(attr.name,attr.value);link.href=productPageUrl(id,mode);link.dataset.productLink='';link.append(...button.childNodes);button.replaceWith(link);
  }
  // Resolve variant and builder links to their canonical product.
  // Their final card geometry is already present, so no elements move here.
  if(mode==='rent')for(const link of document.querySelectorAll('a[data-rental-catalog-link]')){
   const id=catalogLinkTarget(link.dataset,products);
   if(id){const href=productPageUrl(id,mode);if(link.getAttribute('href')!==href)link.setAttribute('href',href);}
  }
  for(const card of document.querySelectorAll('#products>article,#saleProducts>article')){
   const photo=card.querySelector('a.product-art[data-product-link],a.sale-photo[data-product-link]');
   const heading=card.querySelector('h3');
   if(!photo||!heading)continue;
   card.classList.add('catalog-product-card');
   if(!heading.querySelector('.catalog-card-link')){
    const link=document.createElement('a');link.className='catalog-card-link';link.href=photo.href;link.dataset.productLink='';link.append(...heading.childNodes);heading.append(link);
   }
   if(mode==='rent'){const link=heading.querySelector('.catalog-card-link');if(link.getAttribute('href')!==photo.getAttribute('href'))link.setAttribute('href',photo.getAttribute('href'));}
   for(const action of card.querySelectorAll('.product-meta>.add,.product-meta>.module-build-button,:scope>.button[data-product]'))action.remove();
  }
 };
 new MutationObserver(()=>{if(!queued){queued=true;queueMicrotask(scan);}}).observe(document.body,{subtree:true,childList:true});
 document.addEventListener('click',e=>{if(e.target.closest('a[data-product-link]')){rememberCatalogVisit();e.stopPropagation();}},true);scan();
}
