import test from 'node:test';
import assert from 'node:assert/strict';
import {pageModel,sitemap,structuredData} from '../server/seo.mjs';
import {productRecommendationsFirstPaint} from '../server/product-recommendations-first-paint.mjs';

const item=(id,extra={})=>({id,name:'Stol '+id,category:'Stoler',active:true,image:'/assets/test.jpg',stock:4,unavailable:0,rentalEnabled:true,saleEnabled:true,salePrice:1000,price:100,weekPrice:500,monthPrice:1500,...extra});
const series={category:'Sofaer',moduleSeries:'Modulsofa'};
const products=[item('inactive',{...series,active:false}),item('sale',{...series,rentalEnabled:false}),item('main',series),item('middle',series),...Array.from({length:28},(_,i)=>item('chair'+i))];
test('rental series share a public URL and latest change date, while purchase choices stay distinct',()=>{
 const xml=sitemap(products,true,undefined,undefined,new Map([['main','2026-12-04'],['middle','2026-12-07']]));
 assert.match(xml,/leieprodukt.html\?produkt=main<\/loc><lastmod>2026-12-07/);
 assert.doesNotMatch(xml,/leieprodukt.html\?produkt=(?:middle|sale)|inactive/);
 assert.match(xml,/kjopsprodukt.html\?produkt=middle/);
 const params=new URLSearchParams('produkt=middle&oppsett=saved&retur=%2Fforesporsel.html');
 const rental=pageModel('/leieprodukt.html',params,products);
 assert.equal(rental.canonical,'/leieprodukt.html?produkt=main');
 assert.equal(rental.product.id,'middle');
 assert.equal(rental.productReturn,'/foresporsel.html');
 assert.equal(pageModel('/kjopsprodukt.html',params,products).canonical,'/kjopsprodukt.html?produkt=middle');
 assert.equal(pageModel('/leieprodukt.html',new URLSearchParams('produkt=inactive'),products).status,404);
});
test('catalogue discovery includes items beyond the first batch without changing inventory or filters',()=>{
 for(const path of ['/utvalg.html','/kjop.html']){
  const m=pageModel(path,new URLSearchParams('kategori=Stoler'),products);
  const list=JSON.parse(structuredData(m))['@graph'].find(x=>x['@type']==='ItemList');
  assert.equal(list.itemListElement.length,28);
  assert.match(list.itemListElement.at(-1).url,/produkt=chair27$/);
 }
 const m=pageModel('/utvalg.html',new URLSearchParams('kategori=Sofaer'),products);
 assert.deepEqual(m.items.map(p=>p.id),['main','middle']);
 assert.deepEqual(JSON.parse(structuredData(m))['@graph'].find(x=>x['@type']==='ItemList').itemListElement.map(x=>x.url),['https://konseptuell.no/leieprodukt.html?produkt=main']);
});
test('direct recommendations link to canonical products but contextual visits keep the return route',()=>{
 const product=item('one',{rentalAlternatives:['two'],recommendedProducts:['two']});
 for(const buy of [true,false]){
  const render=productReturn=>productRecommendationsFirstPaint({product,buy,productReturn},[product,item('two')],{});
  assert.match(render(null),/produkt=two"/);
  assert.match(render(buy?'/kjop.html?kategori=Stoler':'/utvalg.html?kategori=Stoler'),/retur=.*Stoler/);
 }
});
