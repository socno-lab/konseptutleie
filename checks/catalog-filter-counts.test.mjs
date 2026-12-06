import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogFilters,rentalSubcategoryCounts} from '../public/catalog-filters.js';
import {saleCatalogView} from '../public/sale-catalog-view.js';
import {configureSiteSettings,defaultSettings} from '../public/site-settings.js?v=produktvalg2';
const settings=configureSiteSettings(defaultSettings);
const item=(id,name,extra={})=>({id,name,category:'Stoler',subcategory:'Spisestoler',active:true,stock:40,maxQuantity:40,material:'Plast',price:100,saleEnabled:true,salePrice:700,purposesExplicit:true,purposes:['messe'],...extra});
const products=[item('green','Hagestol grønn'),item('beige','Hagestol beige'),item('home','Lenestol beige',{subcategory:'Loungestoler',purposes:['boligsalg']}),item('addon','Tekstil',{addonOnly:true}),item('sofa-a','Sofa hjørne',{category:'Sofaer',subcategory:'Modulsofaer',moduleSeries:'Modulsofa grå'}),item('sofa-b','Sofa midt',{category:'Sofaer',subcategory:'Modulsofaer',moduleSeries:'Modulsofa grå'})];
function number(markup,attribute,value){return Number(markup.match(new RegExp(attribute+'="'+value+'"[^>]*>[^<]*<span[^>]*>\\((\\d+)\\)'))?.[1]);}
test('rental counts follow purpose but ignore search, exclude add-ons, and count a module series once',()=>{
 const before=JSON.stringify(products);
 const markup=catalogFilters(products,settings,'Stoler','messe');
 assert.equal(number(markup,'data-filter','Stoler'),2);
 assert.equal(number(markup,'data-filter','Sofaer'),1);
 assert.equal(number(markup,'data-filter','Alle'),3);
 assert.equal(number(catalogFilters(products,settings,'Sofaer','messe'),'data-filter','Stoler'),2);
 assert.equal(number(catalogFilters(products,settings,'Stoler','boligsalg'),'data-filter','Stoler'),1);
 assert.equal(number(catalogFilters(products,settings,'Stoler','messe','grønn'),'data-filter','Stoler'),2);
 assert.equal(number(catalogFilters(products,settings,'Stoler','messe','zzzz'),'data-filter','Stoler'),2);
 assert.deepEqual(rentalSubcategoryCounts(products,settings,'messe','Stoler','beige',['Spisestoler','Loungestoler']),{'':2,Spisestoler:2,Loungestoler:0});
 assert.equal(JSON.stringify(products),before);
});
test('sale counts retain other categories when a subcategory is selected and ignore search',()=>{
 const saleProducts=products.filter(p=>!p.addonOnly);
 const view=saleCatalogView({products:saleProducts,category:'Stoler',tableFilter:'Spisestoler',query:'beige'});
 assert.equal(view.shown.length,2);
 assert.equal(number(view.categoryHtml,'data-sale-category','Stoler'),3);
 assert.equal(number(view.subcategoryHtml,'data-table-type','Loungestoler'),1);
 assert.equal(number(view.subcategoryHtml,'data-table-type',''),3);
 assert.equal(number(saleCatalogView({products:saleProducts,query:'zzzz'}).categoryHtml,'data-sale-category','Stoler'),3);
});
test('sofa search ranks sofas before tables and description hits across categories',async()=>{
 const {rentalCatalogView}=await import('../public/rental-catalog-view.js');
 const items=[item('copy','Stol',{description:'Passer til sofa'}),item('table','Sofabord',{category:'Bord'}),item('direct','Lys sofa',{category:'Sofaer'})];
 const query='sofa';
 const rent=rentalCatalogView({products:items,settings,purpose:'messe',filter:'Stoler',query});
 const buy=saleCatalogView({products:items,category:'Stoler',query});
 for(const ids of [rent.orderedCards.map(c=>c.product.id),buy.shown.map(p=>p.id)])assert.deepEqual(ids,['direct','table','copy']);
});

test('stol keeps poufs after chairs in header, rental and purchase results',async()=>{
 const {rentalCatalogView}=await import('../public/rental-catalog-view.js');
 const {buildHeaderCatalog,searchHeaderCatalog}=await import('../public/header-catalog-model.js');
 const items=[item('puff','Rocco puff, oker'),item('quinn','Quinn sittepuff'),item('chair','Dining Chair Natural'),item('seat','Spisestol i eik')];
 const query='stol';
 const rent=rentalCatalogView({products:items,settings,purpose:'messe',query});
 const buy=saleCatalogView({products:items,query});
 const header=searchHeaderCatalog(buildHeaderCatalog(items),query);
 for(const ids of [rent.orderedCards.map(c=>c.product.id),buy.shown.map(p=>p.id),header.map(e=>e.productIds[0])]){
  assert.equal(ids.length,4);
  assert.deepEqual(new Set(ids.slice(-2)),new Set(['puff','quinn']));
 }
});

test('sofa ranks indoor before outdoor before tables, utesofa finds outdoor series in all three searches',async()=>{
 const {rentalCatalogView}=await import('../public/rental-catalog-view.js');
 const {buildHeaderCatalog,searchHeaderCatalog}=await import('../public/header-catalog-model.js');
 const items=[item('table','Copacabana sofabord',{category:'Utemøbler'}),item('out','Copacabana utemodul',{category:'Utemøbler',moduleSeries:'Copacabana'}),item('in','Senzo',{category:'Sofaer',moduleSeries:'Senzo'}),item('regular','Vanlig sofa',{category:'Sofaer'})];
 for(const query of ['sofa','utesofa']){
  const rent=rentalCatalogView({products:items,settings,purpose:'messe',query});
  const buy=saleCatalogView({products:items,query});
  const header=searchHeaderCatalog(buildHeaderCatalog(items),query);
  for(const ids of [rent.orderedCards.map(c=>c.product.id),buy.shown.map(p=>p.id),header.map(e=>e.productIds[0])]){
   if(query==='utesofa')assert.deepEqual(ids,['out']);
   else {assert.deepEqual(new Set(ids.slice(0,2)),new Set(['in','regular']));assert.deepEqual(ids.slice(2),['out','table']);}
  }
 }
});

test('chair and table searches use outdoor subcategories in all three catalogues',async()=>{
 const {rentalCatalogView}=await import('../public/rental-catalog-view.js');
 const {buildHeaderCatalog,searchHeaderCatalog}=await import('../public/header-catalog-model.js');
 const items=[item('puff','Rocco puff'),item('garden','Hagestol i plast – stablebar',{category:'Utemøbler',subcategory:''}),item('patio','Copacabana sofabord',{category:'Utemøbler',subcategory:'Utebord'}),item('table','Spisebord',{category:'Bord',subcategory:'Spisebord'}),item('chair','Dining Chair')];
 for(const [query,expected] of Object.entries({stol:['chair','garden','puff'],bord:['table','patio'],utestol:['garden'],utebord:['patio']})){
  const rent=rentalCatalogView({products:items,settings,purpose:'messe',query});
  const buy=saleCatalogView({products:items,query});
  const header=searchHeaderCatalog(buildHeaderCatalog(items),query);
  for(const ids of [rent.orderedCards.map(c=>c.product.id),buy.shown.map(p=>p.id),header.map(e=>e.productIds[0])])assert.deepEqual(ids,expected);
 }
});
