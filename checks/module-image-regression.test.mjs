import test from 'node:test';import assert from 'node:assert/strict';
import {publicCatalog} from '../app-server.mjs';
import {moduleCardImage} from '../public/module-card-image.js';
import {modulePhotoPreview,modulePhotoParts} from '../public/module-photo-preview.js';
import {productImageType} from '../public/catalog-image-framing.js';
const lagoon=[['31000586','left','2d89f4d3e04bee99eb0fb51ce70aa5a1'],['31000583','middle','109f838631f83ccdbb127d431059f178'],['31000585','right','157718c9ee5369b6f6c52d42612e7337']].map(([article,role,image])=>({id:'obj_broste_lagoon_'+article,name:role,active:true,category:'Sofaer',moduleSeries:'Broste Copenhagen Lagoon, lys blå',moduleRole:role,moduleWidth:90,image:'/media/'+image,stock:1,unavailable:0}));
test('public display derivatives preserve module coordinate systems and joined Lagoon covers',()=>{
 const visible=publicCatalog({products:lagoon}).products;
 assert.deepEqual(visible.map(p=>p.image),lagoon.map(p=>p.image));
 assert.equal(moduleCardImage(visible),'/assets/lagoon-connected-v1.webp');
 const markup=modulePhotoPreview(visible,Object.fromEntries(visible.map(p=>[p.id,1])));
 assert.equal((markup.match(/data-photo-module=/g)||[]).length,3);
 assert.match(markup,/KI-generert/);assert.doesNotMatch(markup,/href="\/media\//);
 const changed=visible.map((p,i)=>i? p:{...p,image:'/media/a-new-admin-photo'});
 assert.notEqual(moduleCardImage(changed),'/assets/lagoon-connected-v1.webp');
});
test('Hyggen crops touch, preserve proportions without known dimensions and mirror only its right end',()=>{
 const end={id:'obj_b5716d8c41bf470db26490d4a7102759',name:'Hyggen ende',image:'/media/ee693dc9e180c869575c5d490d61f233',moduleRole:'end',moduleWidth:0};
 const mid={id:'obj_67015f8839ff40c9b45792d15d7d38e9',name:'Hyggen midt',image:'/media/31950d7c10614b13c1b4a71c8b0237b9',moduleRole:'middle',moduleWidth:0};
 const modules=[end,mid],selection={[end.id]:2,[mid.id]:1},parts=modulePhotoParts(modules,selection);
 assert.deepEqual(parts.map(p=>p.role),['left','middle','right']);
 assert.ok(Math.abs(parts[0].width/parts[1].width-1081/805)<.001);
 const markup=modulePhotoPreview(modules,selection);
 assert.equal((markup.match(/scale\(-1 1\)/g)||[]).length,1);
 assert.match(markup,/viewBox="80 242 1025 797"/);assert.match(markup,/viewBox="273 242 700 797"/);
 assert.doesNotMatch(markup,/KI-generert/);
 const custom=modulePhotoPreview([{...end,builderImage:'/media/custom',builderCrop:[10,20,90,80]}],{[end.id]:1});assert.match(custom,/href="\/media\/custom"/);
});
test('custom cabinet and children categories receive measured furniture framing',()=>{
 assert.equal(productImageType({category:'custom-cabinet',name:'IKEA IVAR skap'}),'tall');
 assert.equal(productImageType({category:'custom-child',name:'Ibber barnestol'}),'chair');
 assert.equal(productImageType({category:'custom-child',name:'Marle barnebord'}),'table');
 assert.equal(productImageType({category:'Dekor',name:'Venture pidestall'}),'tall');
});

test('Hyggen keeps the outside silhouette and trims only adjacent recessed edges',async()=>{
 const {hyggenPhotoParts}=await import('../public/hyggen-photo-parts.js');
 const end={id:'obj_b5716d8c41bf470db26490d4a7102759',image:'/media/ee693dc9e180c869575c5d490d61f233',moduleRole:'end'};
 const mid={id:'obj_67015f8839ff40c9b45792d15d7d38e9',image:'/media/31950d7c10614b13c1b4a71c8b0237b9',moduleRole:'middle'};
 for(const [modules,selection,expected] of [[[end],{[end.id]:2},[[80,242,1105,1039],[80,242,1105,1039]]],[[mid],{[mid.id]:2},[[223,242,973,1039],[273,242,1028,1039]]],[[end,mid],{[end.id]:2,[mid.id]:1},[[80,242,1105,1039],[273,242,973,1039],[80,242,1105,1039]]]]){
 const parts=modulePhotoParts(modules,selection),widths=parts.map(p=>p.width);assert.equal(hyggenPhotoParts(parts),true);assert.deepEqual(parts.map(p=>p.photo.crop),expected);assert.equal(parts.at(-1).photo.mirror,modules.includes(end));assert.ok(parts.every((p,i)=>p.width<widths[i]));
 }
 const manual=modulePhotoParts([{...end,builderImage:'/media/manual'}],{[end.id]:2});assert.equal(hyggenPhotoParts(manual),false);
});
