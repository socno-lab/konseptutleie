import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewCatalog} from '../server/catalog-review-20261218.mjs';
import {measureLibraryMotif} from '../server/catalog-motif.mjs';
const pricing={price:.07,weekPrice:.18,monthPrice:.27,rounding:10};
const stool={id:'obj_68652fe0fe934e25b60f8f263b2f8642',name:'H&M HOME krakk i mangotre, mørkebrun, H39 cm',active:true,rentalEnabled:true,rentalPricingMode:'manual',priceOnRequest:false,price:0,weekPrice:0,monthPrice:0,stock:2,saleEnabled:false};
test('Zero-price stool receives ordinary retail rates once, preserving inventory and sale settings',()=>{
 const [fixed]=reviewCatalog([stool],pricing);
 assert.deepEqual(fixed,{...stool,purchaseUnitPrice:799,rentalPricingMode:'retail',price:60,weekPrice:150,monthPrice:220});
 for(const row of [fixed,{...stool,weekPrice:350},{...stool,purchaseUnitPrice:899},{...stool,deletedAt:'2026-12-17'},{...stool,id:'other'},{...stool,name:'Other'}])assert.equal(reviewCatalog([row],pricing)[0],row);
});
test('Venture references retain side photos and only replace the original covers',async()=>{
 for(const [id,image] of [['obj_venture_order_62031_120','/media/742e5a18f742f3a8e5fc1573bef2d0d9'],['obj_venture_order_19934_130','/media/9301cf0b5e247b70936fe5ac965121e8']]){
  const [out]=reviewCatalog([{active:true,id,image,name:'Stol'}],pricing);
  assert.deepEqual(out.gallery,[image]);
  assert.match(out.imageDescriptions[out.image],/forfra/);
  assert.ok(await measureLibraryMotif(out.image));
  assert.equal(reviewCatalog([out],pricing)[0],out);
 }
});
test('Refresh only dormant references on the two unpriced manual side tables',()=>{
 const p={...stool,id:'obj_jakobsdals_8152183',name:'Jakobsdals Elma sidebord, offwhite',priceOnRequest:true,purchaseUnitPrice:2749,saleEnabled:true,salePrice:2749};
 const [out]=reviewCatalog([p],pricing,true);
 assert.equal(out.purchaseUnitPrice,3199);
 assert.equal(out.salePrice,2749);
 assert.equal(out.price,230);
 assert.equal(out.priceOnRequest,false);
 for(const row of [stool,out,{...p,price:100},{...p,priceOnRequest:false}])assert.equal(reviewCatalog([row],pricing,true)[0],row);
});
