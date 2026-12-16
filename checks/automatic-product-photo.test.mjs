import test from 'node:test';
import assert from 'node:assert/strict';
import {automaticPhotoText,uploadPhotoName} from '../public/automatic-product-photo.js';
import {saveFirstPhotoNames} from '../server/media-filenames.mjs';
import {catalogUpdate} from '../server/catalog.mjs';
import {memoryStore} from './helpers/memory-store.mjs';
const url=letter=>'/media/'+letter.repeat(32);
const sofa={name:'Bohus – Sando 3-seter sofa',brand:'Bohus',variantLabel:'grønn',category:'Sofaer',image:url('a'),gallery:[url('b')]};

test('upload names and descriptions discard retailer, preserve model, color and actual format',()=>{
 const used=new Set();
 assert.equal(uploadPhotoName(sofa,'image/jpeg',used),'sando-3-seter-sofa-gronn.jpg');
 assert.equal(uploadPhotoName(sofa,'image/jpeg',used),'sando-3-seter-sofa-gronn-2.jpg');
 assert.equal(automaticPhotoText(sofa,sofa.image),'Sando 3-seter sofa, grønn');
 assert.equal(automaticPhotoText({...sofa,name:'Sando 3-seter sofa fra Bohus.no'},url('a')),'Sando 3-seter sofa, grønn');
 assert.equal(uploadPhotoName({...sofa,name:''},'image/png',used),'');
 assert.equal(uploadPhotoName({...sofa,name:'JYSK SKIBBY'},'image/webp',used),'skibby-gronn.webp');
});
test('new main and gallery photos receive stored descriptions and preserve custom edits',async()=>{
 const {products}=await (await memoryStore()).readCatalog();
 const p=products.find(p=>!p.isPackage&&!p.isService&&!p.moduleSeries&&!p.deletedAt);
 const rows=products.map(x=>x.id===p.id?{...x,name:'Sando sofa fra Bohus',brand:'Bohus',image:url('a'),gallery:[url('b'),url('c')],imageDescriptions:{[url('b')]:'Min tekst'}}:x);
 const saved=catalogUpdate(rows,products);
 const result=saved.find(x=>x.id===p.id);
 assert.match(result.imageDescriptions[url('a')],/Sando sofa/);
 assert.doesNotMatch(result.imageDescriptions[url('a')],/bohus/i);
 assert.equal(result.imageDescriptions[url('b')],'Min tekst');
 assert.ok(result.imageDescriptions[url('c')]);
 assert.deepEqual(catalogUpdate(saved,saved).find(x=>x.id===p.id).imageDescriptions,result.imageDescriptions);
});
test('first library association names only unused photos without changing URLs or shared files',async()=>{
 const old={image:url('c'),gallery:[]};
 const files=['a','b','c','d','e'].map(key=>({id:key.repeat(32),name:key==='e'?'sando-3-seter-sofa-gronn.jpg':'IMG_'+key+'.jpg',mime:'image/jpeg'}));
 const writes=[];
 const connection={async execute(sql,args){
  if(sql.includes('ku_site_settings'))return [[{body:JSON.stringify({imageNames:[{url:url('d'),name:'Behold'}]})}]];
  if(sql.startsWith('SELECT'))return [files];
  writes.push(args);
 }};
 await saveFirstPhotoNames(connection,[{...sofa,gallery:[url('b'),url('c'),url('d')]},old],[old]);
 assert.deepEqual(writes.map(x=>x[0]),['sando-3-seter-sofa-gronn-2.jpg','sando-3-seter-sofa-gronn-3.jpg']);
 assert.equal(writes[0][1],url('a').slice(7));
});

test('brand and shop are distinguished consistently in files and alt text',()=>{
 for(const [brand,name,expected,file] of [
  ['Jakobsen','Quadrato 3-seter sofa, natur fra Bohus','Jakobsen Quadrato 3-seter sofa, natur','jakobsen-quadrato-3-seter-sofa-natur.jpg'],
  ['Jakobsdals','Jakobsdals Senzo modulsofa, offwhite','Jakobsdals Senzo modulsofa, offwhite','jakobsdals-senzo-modulsofa-offwhite.jpg'],
  ['Hübsch','Stilt barstol, sand','Hübsch Stilt barstol, sand','hubsch-stilt-barstol-sand.jpg'],
  ['Hübsch','HÜBSCH Stilt barstol, sand','HÜBSCH Stilt barstol, sand','hubsch-stilt-barstol-sand.jpg'],
  ['IKEA','IKEA Stockholm 2025 sofa','IKEA Stockholm 2025 sofa','ikea-stockholm-2025-sofa.jpg'],
  ['JYSK','Skibby sofa fra JYSK','JYSK Skibby sofa','jysk-skibby-sofa.jpg'],
  ['Kid / Forms & Objects','Kid Acacia spisestol','Forms & Objects Acacia spisestol','forms-objects-acacia-spisestol.jpg'],
  ['','Sando sofa hos Bohus','Sando sofa','sando-sofa.jpg']
 ]){
  const product={brand,name};
  assert.equal(automaticPhotoText(product,url('a')),expected);
  assert.equal(uploadPhotoName(product,'image/jpeg',new Set()),file);
 }
});
