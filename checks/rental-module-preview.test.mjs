import test from 'node:test';
import assert from 'node:assert/strict';
import {rentalModuleView,rentalModuleInitialState,rentalModuleSurface} from '../public/rental-builder-options.js';
import {moduleCardImage} from '../public/module-card-image.js';
const first={id:'a',name:'Midtmodul',active:true,category:'Sofaer',moduleSeries:'Testserie',moduleRole:'middle',stock:3,image:'/modul.webp',gallery:['/serie.webp'],price:100,weekPrice:250,monthPrice:500};
const render=(p,selection)=>rentalModuleView({products:[p]},{series:p.moduleSeries,selection});
test('the catalogue cover and the selected setup follow quantity in both directions',()=>{
 for(const p of [first,{...first,category:'Utemøbler'},{...first,gallery:[]},{...first,gallery:['/media/73c49cd2b92a987fb22ae340307580c7']}]){
  for(const selection of [{},{a:1},{a:0}]){
   const {preview,config}=render(p,selection);
   assert.equal(config.count,selection.a||0);
   assert.equal(preview.includes('data-module-catalogue-cover'),!selection.a);
   assert.ok(selection.a?preview.includes('data-photo-module="a"'):preview.includes(moduleCardImage([p])));
   assert.ok(!preview.includes('rental-status-badge'));
  }
 }
});
test('server-rendered rented-out series shows its cover without creating a bookable selection',()=>{
 const p={...first,stock:0,rentalRentedOut:true},context={products:[p]},state=rentalModuleInitialState(p.moduleSeries,[p]);
 const view=rentalModuleView(context,state);
 assert.equal(view.config.count,0);assert.equal(view.config.valid,false);
 assert.match(view.preview,/data-module-catalogue-cover/);assert.match(view.preview,/rental-status-badge/);
 assert.ok(rentalModuleSurface(context,state).includes(view.preview));
});
