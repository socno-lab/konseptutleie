// Only visible storefront copy is translated. No writes to metadata, forms or catalogue records.
const clean=s=>s.trim().replace(/\s+/g,' ').replace(/\s*↗$/,'').trim();
export function editorialTranslator(pairs,url,fallback){
 const bySource=new Map(),outputs=new Set();
 function add(key,source,text,person){
  const match=clean(source);
  if(!match)return;
  if(!bySource.has(match))bySource.set(match,[]);
  bySource.get(match).push({key,person,text:text.trim().replace(/\s*↗$/,'')});
  outputs.add(clean(text));
 }
 for(const [key,source,text,person] of pairs){
  add(key,source,text,person);
  // The indexed English event page also translates the first server render.
  if(key.startsWith('page.messe.')&&fallback(source)!==source)add(key,fallback(source),text);
  const a=source.split('\n'),b=text.split('\n');
  if(a.length>1&&a.length===b.length)a.forEach((line,i)=>add(key,line,b[i]));
 }
 const requested=url.searchParams.get('anledning')||url.searchParams.get('bruk');
 const pageId=requested==='event'?'messe':requested==='fest'?'bryllup':requested;
 const scope=({'/':'home','/om-oss':'info.about','/midlertidig-moblering.html':'info.temporary','/tilpasset-foresporsel.html':'info.proposal','/anledning.html':'page.'+pageId})[url.pathname];
 const primary=url.searchParams.get('produkt');
 function productId(el){
  const card=el.closest('article,.product-card,.sale-card,.cart-item,.product-recommendation');
  const link=card?.querySelector('a[href*="produkt="]');
  if(link)return new URL(link.getAttribute('href'),url).searchParams.get('produkt');
  const data=card?.querySelector('[data-detail],[data-product],[data-build],[data-sale-detail]');
  return data?.dataset.detail||data?.dataset.product||data?.dataset.build||data?.dataset.saleDetail||primary;
 }
 return (source,el)=>{
  const value=clean(source),matches=bySource.get(value);
  if(!matches&&!outputs.has(value)){
   // The event and party templates append a fixed SEO paragraph to the editable intro.
   if(scope?.startsWith('page.')&&el.matches?.('.occasion-intro')){
    const intro=pairs.find(([key])=>key===scope+'.intro');
    if(intro){
     for(const segment of [intro[1],fallback(intro[1])]){
      const index=source.indexOf(segment);
      if(index>=0)return fallback(source.slice(0,index))+intro[2]+fallback(source.slice(index+segment.length));
     }
    }
   }
   return fallback(source);
  }
  if(!el.closest('main,article,.cart-item,.product-card,.sale-card,dialog,.mobile-menu-areas')||el.closest('form,script,style,head,footer'))return fallback(source);
  if(!matches)return source;
  const id=productId(el);
  const role=el.closest('.about-team-grid article');
  const options=matches.filter(({key})=>{
   if(key.startsWith('product.'))return id?key.startsWith('product.'+id+'.'):!!el.closest('article,dialog,.cart-item,.product-card,.sale-card')&&key.endsWith('.name');
   if(key.startsWith('home.card.')&&el.closest('.mobile-menu-areas'))return true;
   if(role)return key.startsWith('info.about.team.member-')&&matches.find(m=>m.key===key)?.person===role.querySelector('h3')?.textContent.trim();
   if(key.startsWith('landing.'))return key.startsWith('landing.'+pageId+'.');
   return scope&&key.startsWith(scope+'.')&&!key.startsWith('info.about.team.member-');
  });
  const hit=options.find(x=>id&&x.key.startsWith('product.'))||options[0];
  if(!hit)return fallback(source);
  return source.replace(source.trim(),()=>hit.text+(/↗\s*$/.test(source)?' ↗':''));
 };
}
