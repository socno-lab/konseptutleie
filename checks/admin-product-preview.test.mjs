import test from 'node:test';
import assert from 'node:assert/strict';
import {productPreview} from '../public/admin/product-preview.js';

test('preview opens a published parent that actually offers the add-on',()=>{
 const addon={id:'cutlery',active:true,addonOnly:true,requiredProductId:'table-setting'};
 const other={id:'other',active:true,relatedAddOns:[addon.id]};
 const parent={...other,id:addon.requiredProductId};
 const preview=parents=>productPreview(addon,[addon,...parents])?.url;
 assert.equal(preview([other,parent]),'/leieprodukt.html?produkt=table-setting');
 assert.equal(preview([other,{...parent,active:false}]),'/leieprodukt.html?produkt=other');
 for(const change of [{active:false},{deletedAt:'today'},{addonOnly:true},{rentalEnabled:false},{relatedAddOns:[]}]){
  assert.equal(preview([{...parent,...change}]),undefined);
 }
});

test('preview follows public rental and sale visibility',()=>{
 const product={id:'chair',category:'Stoler',active:true,saleEnabled:true};
 assert.equal(productPreview(product,[]).url,'/leieprodukt.html?produkt=chair');
 assert.equal(productPreview({...product,rentalEnabled:false},[]).url,'/kjopsprodukt.html?produkt=chair');
 for(const change of [{active:false},{deletedAt:'today'},{rentalEnabled:false,saleEnabled:false}])
  assert.equal(productPreview({...product,...change},[]),null);
 assert.equal(productPreview(undefined,[]),null);
});

test('fixed contents link to their published rental package',()=>{
 const item={id:'plate',active:true,addonOnly:true};
 const bundle={id:'dinner',active:true,isPackage:true,components:[{id:'plate',quantity:1}]};
 const optional={id:'optional',active:true,relatedAddOns:['plate']};
 assert.deepEqual(productPreview(item,[item,bundle]),{url:'/leieprodukt.html?produkt=dinner',label:'Se pakken på nettsiden ↗'});
 assert.equal(productPreview(item,[item,bundle,optional]).url,'/leieprodukt.html?produkt=optional');
 for(const change of [{active:false},{deletedAt:'today'},{isPackage:false},{rentalEnabled:false},{addonOnly:true},{components:[]}]){
  assert.equal(productPreview(item,[item,{...bundle,...change}]),null);
 }
});
