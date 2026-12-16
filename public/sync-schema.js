import {pageNodes,serializeGraph,siteOrigin} from './page-schema.js';
import {catalogMetadata} from './catalog-seo.js';
import {getSiteSettings,categoryLabel} from './site-settings.js?v=produktvalg2';
import {rentalRepresentatives} from './rental-product-links.js';

export function productCanonical(p,buy,products){
 const target=buy||!p.moduleSeries?p:rentalRepresentatives(products).get(p.moduleSeries)||p;
 return siteOrigin+(buy?'/kjopsprodukt.html':'/leieprodukt.html')+'?produkt='+encodeURIComponent(target.id);
}

// Keep only the three site-wide entities. Rebuild all page-specific references together.
export function syncSchema(model,doc=document){
 const script=doc.querySelector('script[type="application/ld+json"]');
 if(!script)return;
 try{
  const base=JSON.parse(script.textContent)['@graph'].filter(node=>['Organization','LocalBusiness','WebSite'].includes(node['@type']));
  const next=serializeGraph([...base,...pageNodes(model,getSiteSettings())]);
  if(script.textContent!==next)script.textContent=next;
 }catch{script.remove();}
}
export function syncCatalogSchema(buy,category,purpose,batch,products,doc=document){
 const path=buy?'/kjop.html':'/utvalg.html';
 if(doc.location?.pathname!==path)return;
 const valid=category==='Dekor'||category&&products.some(p=>p.category===category||category==='Pakker'&&p.isPackage);
 const model=catalogMetadata(path,buy,!buy&&purpose==='boligsalg',category,valid,categoryLabel);
 const series=buy?null:rentalRepresentatives(products);
 model.visibleItems=batch.map(p=>series?.get(p.moduleSeries)||p);
 const link=doc.querySelector('link[rel=canonical]');
 if(link)link.href=siteOrigin+model.canonical;
 doc.title=model.title;
 for(const [selector,value] of [['name="description"',model.description],['property="og:title"',model.title],['property="og:description"',model.description],['property="og:url"',siteOrigin+model.canonical]]){
  const meta=doc.querySelector('meta['+selector+']');
  if(meta)meta.content=value;
 }
 syncSchema(model,doc);
}
