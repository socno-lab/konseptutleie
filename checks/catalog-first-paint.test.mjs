import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readHtmlTemplate} from '../server/html-templates.mjs';
import {pageModel,renderSeo} from '../server/seo.mjs';
import {defaultSettings,configureSiteSettings} from '../public/site-settings.js?v=produktvalg2';
import {publicCatalog} from '../app-server.mjs';
import {memoryStore} from './helpers/memory-store.mjs';
import {rentalCatalogView} from '../public/rental-catalog-view.js?v=empty20261107';
import {applyRentalScope} from '../public/rental-pricing-model.js?v=stockmobile20261107';
import {renderCatalogCard,readInitialCatalog} from '../public/catalog-card-markup.js';
import {renderArrowIcons} from '../server/arrow-icons.mjs';
const source=await readHtmlTemplate('utvalg.html');
const store=await memoryStore(),data=publicCatalog({...await store.readCatalog(),settings:defaultSettings});

test('HTML contains the exact initial card batch and counts, with remaining cards deferred',()=>{
 configureSiteSettings(data.settings);
 for(const purpose of ['alle','messe','fest','jul','bedrift','boligsalg'])for(const filter of ['Alle','Enkeltprodukter','Stoler','Bord','Sofaer','Pakker'])for(const query of ['','bord','no-match-xyz']){
  const params=new URLSearchParams({bruk:purpose,kategori:filter,sok:query,prisbruk:'messe'}),model=pageModel('/utvalg.html',params,data.products);
  const effectiveFilter=purpose==='boligsalg'&&filter==='Pakker'?'Enkeltprodukter':filter;
  const view=rentalCatalogView({products:applyRentalScope(data.products.filter(p=>p.rentalEnabled!==false),model.catalogUsage.scope),settings:data.settings,purpose,filter:effectiveFilter,query,rentalScopeConfirmed:true,rentalScope:model.catalogUsage.scope});
  const html=renderSeo(source,model,data.products,true,data.settings),count=Math.min(view.count,view.tailHtml?23:24);
  assert.ok(html.includes('>'+view.desktopCount+'</p>'));
  assert.ok(html.includes('>'+view.mobileCount+'</p>'));
  assert.equal((html.match(/data-catalog-render=/g)||[]).length,count);
  assert.equal((html.match(/class="header-favorite-toggle card-favorite-toggle"/g)||[]).length,count);
  assert.ok(html.includes(renderArrowIcons(view.orderedCards.slice(0,count).map(renderCatalogCard).join(''))));
  assert.equal((html.match(/id="rentalTableTypes"/g)||[]).length,1);
  assert.equal((html.match(/class="catalog-pagination"/g)||[]).length,1);
  assert.ok(html.includes('Viser '+count+' av '+view.count+' produkter'));
  for(const card of html.matchAll(/<article data-catalog-render="[^"]*"[\s\S]*?<\/article>/g)){
   assert.match(card[0],/class="[^"]*catalog-product-card/);
   assert.match(card[0],/class="catalog-card-link"/);
   assert.doesNotMatch(card[0],/<button\b[^>]*data-(?:detail|build|wall|rental-colour)=/);
   assert.doesNotMatch(card[0],/class="(?:add|button dark module-build-button)"/);
  }
  assert.match(html,/<noscript><style>#products\{display:none!important\}<\/style>/);
  const serialized=html.match(/<script type="application\/json" id="initialRentalCatalog">([\s\S]*?)<\/script>/)[1];
  assert.deepEqual(readInitialCatalog({getElementById:()=>({textContent:serialized})}),JSON.parse(JSON.stringify({products:data.products,settings:data.settings})));
 }
});
test('initial public JSON safely roundtrips markup and cannot terminate the script element',()=>{
 const products=[{...data.products[0],name:'</script><script>alert(1)</script> & $&'}];
 const model=pageModel('/utvalg.html',new URLSearchParams({bruk:'messe'}),products),html=renderSeo(source,model,products,true,data.settings);
 const serialized=html.match(/<script type="application\/json" id="initialRentalCatalog">([\s\S]*?)<\/script>/)[1];
 assert.ok(!serialized.includes('<'));assert.deepEqual(JSON.parse(serialized).products,JSON.parse(JSON.stringify(products)));
 assert.doesNotMatch(html,/<script>alert/);
});
test('only the first four card images are eager; load-more cards stay lazy',()=>{
 const card={render:()=>'<article><img src="/assets/test.jpg" loading="lazy" decoding="async"></article>'};
 assert.match(renderCatalogCard(card,0),/fetchpriority="high"/);
 for(let i=0;i<8;i++)assert.match(renderCatalogCard(card,i),new RegExp('loading="'+(i<4?'eager':'lazy')+'"'));
 assert.equal(readInitialCatalog({getElementById:()=>null}),null);
 assert.equal(readInitialCatalog({getElementById:()=>({textContent:'broken'})}),null);
});

const mobileCategoryLabel=html=>html.match(/id="mobileCategoryButton"[^>]*><span>([\s\S]*?)<\/span>/)?.[1];
test('mobile housing overview uses an unnumbered prompt before JavaScript',()=>{
 configureSiteSettings(data.settings);
 for(const requested of ['Alle','Enkeltprodukter','Pakker']){
  const model=pageModel('/utvalg.html',new URLSearchParams({bruk:'boligsalg',kategori:requested}),data.products);
  const html=renderSeo(source,model,data.products,true,data.settings);
  assert.equal(mobileCategoryLabel(html),'Velg kategori');
  assert.match(html,/id="mobileCategoryButton"[^>]*aria-label="Velg kategori"[^>]*><span>Velg kategori<\/span><svg width="10" height="6"[^>]*aria-hidden="true"/);
 }
});

test('initial mobile category count follows colour and resets during search but not the chosen subcategory',()=>{
 const item=(id,name,subcategory)=>({id,name,category:'Stoler',subcategory,active:true,stock:4,maxQuantity:4,material:'Stoff',price:100,weekPrice:400,monthPrice:900,rentalEnabled:true,purposesExplicit:true,purposes:['messe']});
 const products=[item('green-chair','Spisestol grønn','Spisestoler'),item('green-lounge','Lenestol grønn','Loungestoler'),item('beige-chair','Spisestol beige','Spisestoler')];
 configureSiteSettings(data.settings);
 const params=new URLSearchParams({bruk:'messe',kategori:'Stoler',underkategori:'Spisestoler',farge:'gronn'});
 let model=pageModel('/utvalg.html',params,products),html=renderSeo(source,model,products,true,data.settings);
 assert.equal(mobileCategoryLabel(html),'Stoler (2)');
 assert.match(html,/>1 produkt<\/p>/);
 params.set('sok','Spisestol');model=pageModel('/utvalg.html',params,products);html=renderSeo(source,model,products,true,data.settings);
 assert.equal(mobileCategoryLabel(html),'Velg kategori');
 params.set('sok','ingen-treff');model=pageModel('/utvalg.html',params,products);html=renderSeo(source,model,products,true,data.settings);
 assert.equal(mobileCategoryLabel(html),'Velg kategori');
});

test('initial mobile label preserves custom category text as escaped text and retains the arrow',()=>{
 const customSettings=configureSiteSettings({...data.settings,categories:[...data.settings.categories,{id:'kategori_test',label:'Plater & "lys"',subcategories:[]}]});
 try{
  const products=[{id:'custom-board',name:'Plate beige',category:'kategori_test',active:true,stock:1,maxQuantity:1,material:'Tre',price:100,weekPrice:400,monthPrice:900,rentalEnabled:true}];
  const model=pageModel('/utvalg.html',new URLSearchParams({bruk:'alle',kategori:'kategori_test'}),products),html=renderSeo(source,model,products,true,customSettings);
  assert.equal(mobileCategoryLabel(html),'Plater &amp; &quot;lys&quot; (1)');
  assert.match(html,/id="mobileCategoryButton"[^>]*aria-label="Velg kategori: Plater &amp; &quot;lys&quot; \(1\)"/);
  assert.match(html,/id="mobileCategoryButton"[^>]*><span>[^<]*<\/span><svg width="10" height="6"[^>]*aria-hidden="true"/);
  assert.doesNotMatch(mobileCategoryLabel(html),/&amp;amp;/);
 }finally{configureSiteSettings(data.settings);}
});

 test('empty results expose recovery actions before JavaScript without duplicate custom cards',()=>{
  const model=pageModel('/utvalg.html',new URLSearchParams({bruk:'messe',kategori:'Stoler',sok:'no-match-xyz'}),data.products);
  const html=renderSeo(source,model,data.products,true,data.settings);
  assert.match(html,/<div id="empty" class="catalog-empty">/);
  assert.match(html,/id="showAllFurniture">Nullstill filtre/);
  assert.match(html,/data-catalog-custom>Fortell oss hva du trenger/);
  assert.doesNotMatch(html,/class="custom-package-card custom-product-card"/);
 });

test('rental image preload follows the first filtered card and skips image-free results',()=>{
 const render=query=>{
  const params=new URLSearchParams({sok:query});
  return renderSeo(source,pageModel('/utvalg.html',params,data.products),data.products,true,data.settings);
 };
 let matches=0;
 for(const query of ['','bord','no-match-xyz']){
  const html=render(query);
  const first=html.match(/<article data-catalog-render=[\s\S]*?<\/article>/)?.[0];
  const photo=first?.match(/<img\b[^>]*>/)?.[0];
  const candidates=photo?.match(/\ssrcset="([^"]+)"/)?.[1];
  const hints=html.match(/<link rel="preload" as="image"[^>]*>/g)||[];
  if(!candidates){assert.equal(hints.length,0);continue;}
  matches++;
  assert.equal(hints.length,1);
  assert.ok(hints[0].includes('imagesrcset="'+candidates+'"'));
  assert.ok(hints[0].includes('imagesizes="'+photo.match(/\ssizes="([^"]+)"/)[1]+'"'));
  assert.doesNotMatch(hints[0],/ href=/);
  assert.ok(html.indexOf(hints[0])<html.indexOf('rel="stylesheet"'));
 }
 assert.ok(matches>0);
});

test('rental catalogue ships the approved VAT picker styling with the controls',async()=>{
 const model=pageModel('/utvalg.html',new URLSearchParams({bruk:'boligsalg',kategori:'Belysning'}),data.products);
 const html=renderSeo(source,model,data.products,true,data.settings);
 const expected=await readFile(new URL('../public/price-display.css',import.meta.url),'utf8');
 assert.equal(html.match(/<style id="catalog-price-display-style">([\s\S]*?)<\/style>/)?.[1],expected);
 assert.doesNotMatch(html,/<link[^>]+href="\/price-display\.css/);
});

test('mobile default caption also covers Alle without changing the active filter',()=>{
 const model=pageModel('/utvalg.html',new URLSearchParams({bruk:'messe',kategori:'Alle'}),data.products);
 const html=renderSeo(source,model,data.products,true,data.settings);
 assert.equal(mobileCategoryLabel(html),'Velg kategori');
 assert.match(html,/aria-label="Velg kategori"/);
});

test('single products is a named selection in a rental collection with packages',()=>{
 const model=pageModel('/utvalg.html',new URLSearchParams({bruk:'messe',kategori:'Enkeltprodukter'}),data.products);
 assert.match(mobileCategoryLabel(renderSeo(source,model,data.products,true,data.settings)),/^Enkeltprodukter \(\d+\)$/);
});

test('rental categories put rented cards last before pagination and preserve explicit price sorting',()=>{

 const products=Array.from({length:30},(_,i)=>({id:'sofa'+i,name:'Sofa '+i,category:'Sofaer',material:'Ull',active:true,rentalEnabled:true,stock:1,price:100+i,weekPrice:500,monthPrice:900,rentalRentedOut:i%4===0}));
 const catalog=(items,refinement={})=>rentalCatalogView({products:items,settings:defaultSettings,filter:'Sofaer',rentalScopeConfirmed:true,refinement}).orderedCards;
 const ids=cards=>cards.map(c=>c.product.id);
 const original=catalog(products.map(p=>({...p,rentalRentedOut:false})));
 const rented=new Set(products.filter(p=>p.rentalRentedOut).map(p=>p.id));
 const expected=[...ids(original).filter(id=>!rented.has(id)),...ids(original).filter(id=>rented.has(id))];
 const result=catalog(products);
 assert.equal(result.length,30);
 assert.deepEqual(ids(result),expected);
 assert.ok(result.every(c=>c.rentedOut===c.render().includes('rental-status-badge')));
 assert.deepEqual(ids(catalog(products,{sort:'price-asc'})),products.map(p=>p.id));
});

test('rental and sale listings keep their controls styled during deployment and first paint',async()=>{
 for(const name of ['utvalg.html','kjop.html']){
  const raw=await readFile(new URL('../public/'+name,import.meta.url),'utf8');
  const model=pageModel('/'+name,new URLSearchParams({bruk:'boligsalg',kategori:'Enkeltprodukter'}),data.products);
  const page=renderSeo(await readHtmlTemplate(name),model,data.products,true,data.settings);
  const head=page.split('</head>')[0];
  assert.equal(head.split('/price-display-first.js?').length,2);
  assert.ok(!head.includes('catalog-static-start'));
  for(const sheet of ['catalog-quick','header-tools','catalog-refinements','price-display',...(name==='utvalg.html'?['catalog-usage','rental-status']:[])]){
   assert.ok(raw.split('</head>')[0].includes('href="/'+sheet+'.css?'),name+' static '+sheet);
   const css=await readFile(new URL('../public/'+sheet+'.css',import.meta.url),'utf8');
   assert.equal(head.split('<style id="catalog-'+sheet+'-style">'+css+'</style>').length,2,name+' '+sheet);
   assert.ok(!head.includes('href="/'+sheet+'.css'));
  }
 }
});

test('home and catalogue load the current app after all template rewrites',async()=>{
 const app=await readFile(new URL('../public/app.js',import.meta.url));
 const version=createHash('sha256').update(app).digest('hex').slice(0,12);
 for(const page of [source,await readHtmlTemplate('index.html')]){
  assert.deepEqual(page.match(/\/app\.js\?v=[^"']+/g),['/app.js?v='+version]);
 }
});
