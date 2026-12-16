import test from 'node:test';
import assert from 'node:assert/strict';
import {pageModel,structuredData,renderSeo,siteOrigin} from '../server/seo.mjs';
import {readHtmlTemplate} from '../server/html-templates.mjs';
import {syncSchema,syncCatalogSchema,productCanonical} from '../public/sync-schema.js';
import {defaultSettings} from '../public/site-settings.js?v=produktvalg2';

const chair={id:'chair',active:true,category:'Stoler',name:'Stol',rentalEnabled:true,price:500,weekPrice:1500,monthPrice:2400,
 saleEnabled:true,salePrice:3490,color:'Blå',material:'Eik',brand:'Test',image:'/media/a',gallery:['/media/a','/assets/b.jpg'],
 imageDescriptions:{'/media/a':'Blå stol sett forfra'},dimensions:{width:42,depth:48,height:84,seatHeight:44,other:'Rygg 40 cm'}};
const model=(p,buy=false)=>pageModel(buy?'/kjopsprodukt.html':'/leieprodukt.html',new URLSearchParams({produkt:p.id}),[p],defaultSettings);
const graph=m=>JSON.parse(structuredData(m,defaultSettings))['@graph'];
const get=(g,type)=>g.find(n=>n['@type']===type);
const docFor=m=>{
 const script={textContent:structuredData(m,defaultSettings)},link={};
 return {script,link,location:{pathname:'/utvalg.html'},querySelector:s=>s.startsWith('script')?script:s.startsWith('link')?link:null,
  read:()=>JSON.parse(script.textContent)['@graph']};
};
test('physical rental has linked product and service, exact measurements, approved main photo and no retail claims',()=>{
 const g=graph(model(chair)),p=get(g,'Product'),s=get(g,'Service');
 assert.equal(get(g,'WebPage').mainEntity['@id'],p['@id']);
 assert.equal(s.isRelatedTo['@id'],p['@id']);assert.equal(p.isRelatedTo['@id'],s['@id']);
 assert.equal(p.width.value,42);assert.equal(p.depth.unitCode,'CMT');assert.equal(p.height.value,84);
 assert.deepEqual(p.additionalProperty.map(x=>x.value),[44,'Rygg 40 cm']);
 assert.equal(p.image.length,2);assert.equal(get(g,'ImageObject').caption,'Blå stol sett forfra');
 assert.deepEqual(get(g,'BreadcrumbList').itemListElement.map(e=>e.name),['Konseptuell','Møbler til leie','Stoler','Stol']);
 assert.doesNotMatch(JSON.stringify(g),/offers|InStock|priceCurrency|rating|3490|1500/);
});
test('only unambiguous explicit purchase prices have VAT-inclusive offers',()=>{
 const offer=get(graph(model(chair,true)),'Product').offers;
 assert.equal(offer.price,3490);assert.equal(offer.priceSpecification.valueAddedTaxIncluded,true);
 assert.equal(offer.availability,undefined);
 for(const change of [{moduleSeries:'Serie'},{salePrice:0},{salePrice:null,purchaseUnitPrice:4567}]){
  const g=graph(model({...chair,...change},true));
  assert.doesNotMatch(JSON.stringify(g),/4567|offers|availability/);
 }
});
test('malformed metadata, private fields, seller and script tokens cannot introduce a second script',()=>{
 const p={...chair,brand:'Bohus',description:'</script><script>alert(1)</script>',image:'javascript:alert(1)',gallery:['//other.example/test','/admin/','/media/a?token=hidden'],dimensions:{height:-5,secret:'private'},supplier:'private',qrStock:'private',purchasePrice:765432};
 const raw=structuredData(model(p)),g=JSON.parse(raw)['@graph'];
 assert.doesNotMatch(raw,/<|private|765432|Bohus|javascript:|hidden|other.example/);
 assert.equal(get(g,'Product').description,p.description);assert.equal(get(g,'ImageObject'),undefined);
 for(const change of [{active:false},{deletedAt:'2026-01-01'},{addonOnly:true},{rentalEnabled:false}])assert.deepEqual(graph(model({...chair,...change})),[]);
 assert.equal(get(graph(model({...chair,offeringType:'service'})),'Product'),undefined);
});
test('client replaces the page graph with no stale variant, brand, offers, images or crumb',()=>{
 const doc=docFor(model(chair,true)),stool={id:'stool',name:'Krakk',category:'Stoler',active:true};
 syncSchema(model(stool),doc);
 assert.doesNotMatch(doc.script.textContent,/chair|Blue|Blå|3490|ImageObject|offers/);
 const g=doc.read();assert.equal(get(g,'Product').url,siteOrigin+'/leieprodukt.html?produkt=stool');
 assert.equal(get(g,'BreadcrumbList').itemListElement.at(-1).name,'Krakk');
 assert.equal(g.filter(x=>x['@type']==='Organization').length,1);
 const modules=[chair,stool].map(x=>({...x,moduleSeries:'A'}));
 assert.match(productCanonical(modules[1],false,modules),/produkt=chair$/);
});
test('catalogue navigation follows visible order, expansion, filtering and empty results',()=>{
 const doc=docFor(model(chair)),items=[chair,{...chair,id:'second',name:'Annen stol'}];
 const show=batch=>syncCatalogSchema(false,'Stoler','alle',batch,items,doc);
 show([chair]);assert.equal(get(doc.read(),'ItemList').numberOfItems,1);
 show([items[1],chair,chair]);assert.deepEqual(get(doc.read(),'ItemList').itemListElement.map(x=>x.name),['Annen stol','Stol']);
 assert.equal(doc.link.href,siteOrigin+'/utvalg.html?kategori=Stoler');
 show([]);assert.equal(get(doc.read(),'ItemList'),undefined);
 assert.doesNotMatch(doc.script.textContent,/produkt=chair|#items/);
});
test('rendered first batch matches grids and one graph in the original HTML, including home and contact',async()=>{
 const products=Array.from({length:30},(_,i)=>({...chair,id:'id'+i,name:'Stol '+i}));
 for(const path of ['/','/kundeinfo.html','/utvalg.html','/kjop.html']){
  const m=pageModel(path,new URLSearchParams('kategori=Stoler'),products,defaultSettings);
  const html=renderSeo(await readHtmlTemplate(path==='/'?'index.html':path.slice(1)),m,products,true,defaultSettings);
  const scripts=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,1);assert(scripts[0].index<html.indexOf('</head>'));
  const g=JSON.parse(scripts[0][1])['@graph'];
  if(path==='/utvalg.html'||path==='/kjop.html'){
   const count=(html.match(/<article[^>]*data-catalog-render=/g)||[]).length;
   assert(count>0&&count<=24);assert.equal(get(g,'ItemList').numberOfItems,count);
  }else assert.equal(get(g,'ItemList'),undefined);
 }
});
