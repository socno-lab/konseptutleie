import test from 'node:test';import assert from 'node:assert/strict';
import {readHtmlTemplate} from '../server/html-templates.mjs';
import {pageModel,renderSeo} from '../server/seo.mjs';
import {defaultSettings,configureSiteSettings} from '../public/site-settings.js?v=produktvalg2';
import {publicCatalog} from '../app-server.mjs';import {memoryStore} from './helpers/memory-store.mjs';
import {saleCatalogView} from '../public/sale-catalog-view.js?v=empty20261107';
import {readInitialCatalog} from '../public/catalog-card-markup.js';
import {renderArrowIcons} from '../server/arrow-icons.mjs';
import {pricePickerContent} from '../public/price-display-markup.js';
const store=await memoryStore(),data=publicCatalog({...await store.readCatalog(),settings:defaultSettings}),source=await readHtmlTemplate('kjop.html');
test('purchase HTML contains the same filtered count, categories and initial cards as the browser',()=>{
 configureSiteSettings(data.settings);
 for(const category of ['','Stoler','Bord','Belysning','missing'])for(const sub of ['','Spisestoler','Sidebord'])for(const query of ['','bord','no-match-xyz']){
  const params=new URLSearchParams({kategori:category,underkategori:sub,sok:query}),model=pageModel('/kjop.html',params,data.products),html=renderSeo(source,model,data.products,true,data.settings);
  const view=saleCatalogView({products:data.products,category,tableFilter:sub,query}),n=Math.min(view.shown.length,24);
  assert.ok(html.includes('>'+view.status+'</p>'));assert.ok(html.includes(view.categoryHtml));assert.ok(html.includes(view.subcategoryHtml));
  assert.equal((html.match(/data-catalog-render=/g)||[]).length,n);
  assert.equal((html.match(/class="header-favorite-toggle card-favorite-toggle"/g)||[]).length,n);
  assert.ok(html.includes(renderArrowIcons(view.shown.slice(0,n).map(view.renderItem).join(''))));
  assert.equal((html.match(/id="saleTableTypes"/g)||[]).length,1);assert.doesNotMatch(html,/Laster produkter/);
  const snap=html.match(/id="initialSaleCatalog">([\s\S]*?)<\/script>/)[1];
  assert.deepEqual(readInitialCatalog({getElementById:id=>id==='initialSaleCatalog'?{textContent:snap}:null}),JSON.parse(JSON.stringify({products:data.products,settings:data.settings})));
  assert.match(html,/<noscript><style>#saleProducts\{display:none!important\}/);
 }
});
test('first purchase batch is bounded; eager images and hearts exist before JavaScript',()=>{
 const p={...data.products.find(p=>p.saleEnabled),image:'/media/12345678901234567890123456789012',moduleSeries:'',variantGroup:''};
 const products=Array.from({length:61},(_,i)=>({...p,id:'test-'+i,name:'Stol '+i}));
 const view=saleCatalogView({products}),html=renderSeo(source,pageModel('/kjop.html',new URLSearchParams(),products),products,true,data.settings);
 assert.equal((html.match(/data-catalog-render=/g)||[]).length,24);
 for(let i=0;i<30;i++){
  const card=view.renderItem(view.shown[i],i);assert.match(card,new RegExp('loading="'+(i<4?'eager':'lazy')+'"'));
  assert.match(card,/class="[^\"]*catalog-product-card/);assert.doesNotMatch(card,/<button[^>]+data-product=/);
  assert.match(card,/class="catalog-card-link"/);assert.match(card,/card-favorite-toggle/);
 }
 assert.match(view.renderItem(view.shown[0],0),/fetchpriority="high"/);
 assert.match(html,/class="catalog-pagination"[^>]*><p[^>]*>Viser 24 av 61 produkter<\/p><button[^>]*aria-controls="saleProducts"[^>]*>Vis 24 flere<\/button>/);
});

test('purchase VAT controls and available colours match the live catalogue before modules run',()=>{
 const base=data.products.find(p=>p.saleEnabled),products=[{...base,id:'sale-green',name:'Stol grønn',material:'Grønn',moduleSeries:'',variantGroup:''},{...base,id:'rental-pink',name:'Stol rosa',material:'Rosa',saleEnabled:false,moduleSeries:'',variantGroup:''}];
 const html=renderSeo(source,pageModel('/kjop.html',new URLSearchParams(),products),products,true,data.settings);
 assert.equal((html.match(/data-price-location="purchase-catalog"/g)||[]).length,1);
 assert.ok(html.includes(pricePickerContent()));assert.ok(html.indexOf('data-price-location="purchase-catalog"')<html.indexOf('class="catalog-tools"'));
 const choices=html.match(/id="saleRefinements"[\s\S]*?<\/select>/)?.[0];assert.match(choices,/value="color:gronn"/);assert.doesNotMatch(choices,/value="color:rosa"/);
 assert.match(html,/class="catalog-pagination"[^>]*hidden/);
});
test('snapshot and search text cannot inject HTML, and detail pages retain their own loading flow',()=>{
 const products=[{...data.products.find(p=>p.saleEnabled),name:'</script><script>bad()</script> & $&'}],q='"><script>bad()</script>';
 const html=renderSeo(source,pageModel('/kjop.html',new URLSearchParams({sok:q}),products),products,true,data.settings);
 const raw=html.match(/id="initialSaleCatalog">([\s\S]*?)<\/script>/)[1];assert.ok(!raw.includes('<'));assert.equal(JSON.parse(raw).products[0].name,products[0].name);assert.doesNotMatch(html,/<script>bad/);
 const detail=renderSeo(source,pageModel('/kjopsprodukt.html',new URLSearchParams({produkt:products[0].id}),products),products,true,data.settings);assert.ok(!detail.includes('id="initialSaleCatalog"'));
});

test('preload matches the first visible purchase card and skips empty results',()=>{
 const base=data.products.find(p=>p.saleEnabled);
 const products=['Forma','Rocco'].map((name,i)=>({...base,id:'stol-'+i,name,variantGroup:'',moduleSeries:'',image:i?'/assets/rocco-oker-produkt.jpg':'/media/12345678901234567890123456789012'}));
 for(const query of ['Forma','Rocco','uten treff']){
  const model=pageModel('/kjop.html',new URLSearchParams({sok:query}),products);
  const html=renderSeo(source,model,products,true,data.settings);
  const hints=html.match(/<link rel="preload" as="image"[^>]*>/g)||[];
  if(query==='uten treff'){assert.equal(hints.length,0);continue;}
  const photo=html.split('id="saleProducts">')[1].match(/<img\b[^>]+>/)[0];
  assert.equal(hints.length,1);
  assert.ok(html.indexOf(hints[0])<html.indexOf('rel="stylesheet"'));
  for(const attr of ['srcset','sizes']){
   const value=photo.match(new RegExp(' '+attr+'="([^"]+)"'))[1];
   assert.ok(hints[0].includes(' image'+attr+'="'+value+'"'));
  }
  assert.doesNotMatch(hints[0],/ href=/);
 }
});
