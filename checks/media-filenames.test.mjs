import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {mediaFilenamePlan,imageFilename,validateFilenameSelection} from '../server/media-filenames.mjs';
import {memoryStore} from './helpers/memory-store.mjs';
import {adminMailFixture,setupAdmin} from './helpers/admin-login.mjs';
import {createServer} from '../app-server.mjs';
const image=(id,name='produktbilde-abcdef.jpg')=>({id:id.repeat(32),url:'/media/'+id.repeat(32),name,mime:'image/jpeg'});
test('Filename plan handles Norwegian product names, collisions, shared galleries and unknown/deleted files',()=>{
 const a=image('a'),b=image('b'),c=image('c'),d=image('d'),e=image('e','already-descriptive.jpg'),f=image('f');
 const products=[{id:'p',name:'Hübsch – Ærlig øk, blå',image:a.url,gallery:[b.url]},{id:'q',name:'Same image',image:a.url},{id:'deleted',name:'Deleted',image:d.url,deletedAt:'2026-01-01'}];
 const plan=mediaFilenamePlan([a,b,c,d,e,f],products,{imageNames:[{url:c.url,name:'Hugna sofabord Ø100'}]},new Set([f.url]));
 assert.deepEqual(plan.map(r=>r.name),['hubsch-aerlig-ok-bla.jpg','hubsch-aerlig-ok-bla-2.jpg','hugna-sofabord-o100.jpg']);
 assert.equal(plan.filter(r=>r.id===a.id).length,1);
 assert.equal(imageFilename('../../<script>\r\n', 'image/png'),'script.png');
 assert.equal(imageFilename('Name','image/svg+xml'),'');
 assert.deepEqual(validateFilenameSelection([plan[0]],plan),[plan[0]]);
 assert.throws(()=>validateFilenameSelection([{...plan[0],name:'unexpected.jpg'}],plan),{status:409});
 assert.throws(()=>validateFilenameSelection([plan[0],plan[0]],plan),{status:409});
});
test('Admin bulk renaming keeps IDs, image bytes, descriptions, catalog and product links; rejects foreign/stale requests',async()=>{
 const store=await memoryStore(),key=randomBytes(24).toString('base64url'),password=randomBytes(18).toString('base64url'),origin='http://admin.example.invalid',mail=adminMailFixture(store);
 const server=createServer({...mail.options,store,setupKey:key,origin,secureCookies:false});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const post=(url,body,cookie='',source=origin)=>fetch(base+url,{method:'POST',headers:{Origin:source,'Content-Type':'application/json',cookie},body:JSON.stringify(body)});
 try{
  assert.equal((await fetch(base+'/api/admin/media/filenames')).status,401);
  const setup=await setupAdmin(post,mail,{key,email:'owner@example.invalid',password}),cookie=setup.headers.get('set-cookie').split(';')[0];
  const bytes=await readFile(new URL('../public/assets/verticus-eik-hvit.jpg',import.meta.url)),upload=await store.addMedia('codex-clipboard-123.png','image/jpeg',bytes);
  const data=await store.readCatalog();data.products[0].image=upload.url;data.products[0].imageAlts={[upload.url]:'Approved alternative text'};await store.saveCatalog(data.revision,data.products);const before=await store.readCatalog();
  const plan=(await (await fetch(base+'/api/admin/media/filenames',{headers:{cookie}})).json()).entries;
  assert.equal(plan.length,1);assert.match(plan[0].name,/\.jpg$/);
  assert.equal((await post('/api/admin/media/filenames',{entries:plan},cookie,'https://foreign.invalid')).status,403);
  assert.equal((await post('/api/admin/media/filenames',{entries:[{...plan[0],name:'wrong.jpg'}]},cookie)).status,409);
  assert.equal((await post('/api/admin/media/filenames',{entries:plan},cookie)).status,200);
  assert.equal((await post('/api/admin/media/filenames',{entries:plan},cookie)).status,409);
  const imageResponse=await fetch(base+upload.url);assert.equal(imageResponse.status,200);assert.deepEqual(Buffer.from(await imageResponse.arrayBuffer()),bytes);assert.match(imageResponse.headers.get('content-disposition'),new RegExp(plan[0].name));
  assert.deepEqual(await store.readCatalog(),before);
  const library=await (await fetch(base+'/api/admin/media',{headers:{cookie}})).json(),renamed=library.images.find(m=>m.id===upload.id);assert.equal(renamed.name,plan[0].name);assert.equal(renamed.url,upload.url);assert.equal(renamed.usedBy[0].id,before.products[0].id);
 }finally{await new Promise(r=>server.close(r));}
});

test('standardised names are stable for non-generic files, shared sizes and repeats',async()=>{
 const {productFilenamePlan}=await import('../server/product-photo-names.mjs');
 const first=image('d','Bohus-sample.jpg'),second=image('a','legacy.jpg');
 const p={name:'Quadrato sofa fra Bohus',brand:'Jakobsen',image:first.url,gallery:[second.url]};
 const result=productFilenamePlan([second,first],[p]);
 assert.deepEqual(result.map(x=>x.name),['jakobsen-quadrato-sofa.jpg','jakobsen-quadrato-sofa-2.jpg']);
 assert.deepEqual(productFilenamePlan(result.map(x=>({...x,mime:'image/jpeg'})),[p]),[]);
 assert.equal(productFilenamePlan([first],[{name:'Teppe, natur, 230 × 160 cm',image:first.url},{name:'Teppe, natur, 200 × 290 cm',image:first.url}])[0].name,'teppe-natur.jpg');
});
test('new static photo paths reference the exact same on-disk sources without collisions',async()=>{
 const {originalPhotoPath,namedPhotoPath}=await import('../server/legacy-photo-paths.mjs');
 const names=JSON.parse(await readFile(new URL('../server/legacy-photo-filenames.json',import.meta.url),'utf8'));
 const {access}=await import('node:fs/promises');
 for(const [src,name] of Object.entries(names)){
  assert.match(name,/^[a-z0-9-]+\.(?:jpg|png|webp|avif)$/);
  assert.equal(originalPhotoPath(namedPhotoPath(src)),src);
  await access(new URL('../public'+src,import.meta.url));
 }
});
