import test from 'node:test';
import assert from 'node:assert/strict';
import {rememberRentalPurpose,rememberedRentalPurpose,rememberedPurposeState} from '../public/rental-purpose-memory.js';
const storage=values=>{const map=new Map(Object.entries(values||{}));return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)};};
test('a new tab restores the concrete purpose together with a persistent basket',()=>{
 const localStorage=storage(),first={localStorage,sessionStorage:storage()};rememberRentalPurpose('boligsalg',first);
 const reopened={localStorage,sessionStorage:storage()};assert.equal(rememberedRentalPurpose(reopened),'boligsalg');
 assert.equal(rememberedPurposeState('https://konseptuell.no/utvalg.html?bruk=alle',reopened,{hasItems:true}).purpose,'boligsalg');
 assert.equal(rememberedPurposeState('https://konseptuell.no/leieprodukt.html?produkt=chair',reopened,{hasItems:true}).purpose,'boligsalg');
 assert.equal(rememberedPurposeState('https://konseptuell.no/utvalg.html?bruk=messe',reopened,{hasItems:true}).purpose,'messe');
});
test('view all does not erase the remembered cart purpose; explicit all remains possible without a basket',()=>{
 const host={localStorage:storage(),sessionStorage:storage()};rememberRentalPurpose('fest',host);rememberRentalPurpose('alle',host);
 assert.equal(rememberedRentalPurpose(host),'fest');assert.equal(rememberedPurposeState('https://konseptuell.no/utvalg.html?bruk=alle',host).purpose,'alle');
});
test('legacy confirmed draft restores a purpose but an internal tariff alone never invents one',()=>{
 const host={localStorage:storage({'konsept-rental-scope-v1':'standard'}),sessionStorage:storage({'konsept-enquiry-draft-rent':JSON.stringify({occasion:'Boligfoto og visning',occasionConfirmed:true})})};assert.equal(rememberedRentalPurpose(host),'boligsalg');
 host.sessionStorage=storage({'konsept-enquiry-draft-rent':JSON.stringify({occasion:'Boligfoto og visning',occasionConfirmed:false})});assert.equal(rememberedRentalPurpose(host),'alle');
});
test('blocked or corrupt storage leaves a new visitor unconfirmed',()=>{
 const host={get localStorage(){throw Error('blocked');},sessionStorage:{getItem:()=>'{broken',setItem(){throw Error('blocked');}}};assert.equal(rememberedRentalPurpose(host),'alle');assert.doesNotThrow(()=>rememberRentalPurpose('messe',host));
});

test('favorite rental links remember purpose even with an empty cart, but a tariff alone cannot confirm it',async()=>{
 const {favoriteRentalHref}=await import('../public/favorite-rental-href.js');
 const host={location:{origin:'https://konseptuell.no'},localStorage:storage({'konsept-cart-v1':'{}','konsept-rental-scope-v1':'messe'}),sessionStorage:storage()};
 const link='/leieprodukt.html?produkt=chair&bruk=alle&prisbruk=messe#bilde';
 const target=()=>new URL(favoriteRentalHref(link,host),host.location.origin);
 assert.equal(target().searchParams.get('bruk'),'alle');assert.equal(target().searchParams.has('prisbruk'),false);
 rememberRentalPurpose('boligsalg',host);host.sessionStorage=storage();assert.equal(target().searchParams.get('bruk'),'boligsalg');assert.equal(target().searchParams.get('prisbruk'),'standard');
 rememberRentalPurpose('fest',host);assert.equal(target().searchParams.get('bruk'),'fest');assert.equal(target().searchParams.get('prisbruk'),'messe');assert.equal(target().searchParams.get('produkt'),'chair');assert.equal(target().hash,'#bilde');
});
test('desktop rental categories preserve the selected purpose after the basket is emptied',async()=>{
 const {renderPrimaryNavigation}=await import('../server/primary-navigation.mjs');
 const html=renderPrimaryNavigation('<nav aria-label="Hovedmeny"></nav>');
 for(const category of ['Bord','Stoler','Sofaer','Belysning','Utemøbler','Dekor']){
  const href=[...html.matchAll(/href="([^"]+)">([^<]+)<\/a>/g)].find(m=>m[2]===category)[1];
  const url=new URL(href.replaceAll('&amp;','&'),'https://konseptuell.no');
  const host={localStorage:storage(),sessionStorage:storage()};
  assert.equal(rememberedPurposeState(url.href,host).purpose,'alle');
  for(const purpose of ['boligsalg','messe','fest']){
   rememberRentalPurpose(purpose,host);
   const state=rememberedPurposeState(url.href,host,{hasItems:false});
   assert.equal(state.purpose,purpose);assert.equal(state.category,category);
  }
 }
});
test('mobile and desktop all and package menu links inherit purpose with an empty cart',async()=>{
 const {renderPrimaryNavigation}=await import('../server/primary-navigation.mjs');
 const {readFile}=await import('node:fs/promises');
 const desktop=renderPrimaryNavigation('<nav aria-label="Hovedmeny"></nav>');
 const mobile=await readFile(new URL('../public/mobile-navigation.js',import.meta.url),'utf8');
 for(const menu of [mobile,desktop])for(const category of ['Pakker','Alle']){
  const href='/utvalg.html?kategori='+category+'#utvalg';
  assert.ok(menu.includes(href));
  const host={sessionStorage:storage(),localStorage:storage()};
  for(const purpose of ['alle','messe','boligsalg','fest','produksjon','jul','bedrift']){
   rememberRentalPurpose(purpose,host);
   const state=rememberedPurposeState('https://konseptuell.no'+href,host,{hasItems:false});
   assert.equal(state.purpose,purpose);assert.equal(state.category,category);
  }
 }
});
test('package navigation prompts only for a saved purpose without matching packages',async()=>{
 const {packagePurposeChoice}=await import('../public/package-purpose-choice.js');
 const cards=[{id:'pack',category:'Pakker',isPackage:true,purposeOverrides:{messe:true,produksjon:false,fest:false,bedrift:false,jul:false}},{id:'off',active:false,purposeOverrides:{produksjon:true}}];
 const choice=(id,category='Pakker')=>packagePurposeChoice(category,id,cards,()=>true);
 assert.deepEqual(choice('boligsalg').available,['messe']);
 assert.match(choice('boligsalg').hint,/boligfoto og visning/);
 assert.deepEqual(choice('produksjon').available,['messe']);
 assert.equal(choice('boligsalg','Alle'),null);
 assert.equal(choice('messe'),null);assert.equal(choice('alle'),null);
});
