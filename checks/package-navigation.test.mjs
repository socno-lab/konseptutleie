import {rememberedPurposeState} from '../public/rental-purpose-memory.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {pageModel,renderSeo} from '../server/seo.mjs';
import {readPurposeState} from '../public/rental-purpose-model.js?v=stockmobile20261107';
import {readHtmlTemplate} from '../server/html-templates.mjs';
test('global package links override a previously selected housing purpose while explicit housing links stay scoped',()=>{
 const source='<html><head><title>Konseptuell</title></head><body><main><section id="occasionLanding"></section></main></body></html>';
 const products=[{id:'pack',name:'Loungepakken',active:true,isPackage:true,category:'Pakker'}];
 for(const [pathname,query] of [['/',''],['/anledning.html','bruk=messe&anledning=messe']]){
  const html=renderSeo(source,pageModel(pathname,new URLSearchParams(query),products),products,true);
  const links=[...html.matchAll(/href="([^"]+)"[^>]*>(Se ferdige pakker|Se pakker|Loungepakker og ferdige møbelpakker)\s*</g)];assert.equal(links.length,pathname==='/'?1:2);
  // The approved messe landing scopes its package CTA; the global footer remains unscoped.
  for(const [,href,label] of links){const state=readPurposeState(new URL(href.replaceAll('&amp;','&'),'https://example.invalid'),'boligsalg');assert.equal(state.purpose,label==='Se pakker'?'messe':'alle');assert.equal(state.category,'Pakker');}
 }
 assert.deepEqual(readPurposeState('https://example.invalid/utvalg.html?bruk=boligsalg&kategori=Enkeltprodukter','alle'),{purpose:'boligsalg',category:'Enkeltprodukter',query:''});
});

test('rendered home links retain a saved housing purpose, while the housing card stays scoped',async()=>{
 const products=[{id:'pack',name:'Loungepakken',active:true,isPackage:true,category:'Pakker'}],source=await readHtmlTemplate('index.html');
 const html=renderSeo(source,pageModel('/',new URLSearchParams(),products),products,true);
 const anchors=[...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map(([,attributes,content])=>({href:attributes.match(/\bhref="([^"]+)"/)?.[1]?.replaceAll('&amp;','&'),text:content.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim()}));
 const allProducts=anchors.filter(anchor=>/^(?:Se alle produkter|Se hele utvalget)(?:\s*↗)?$/.test(anchor.text));
 assert.equal(allProducts.length,3,'catalogue button, catalogue text link and dropdown entry points must lead to the complete catalogue');
 for(const {href} of allProducts)assert.deepEqual(rememberedPurposeState(new URL(href,'https://example.invalid'),{localStorage:{getItem:()=> 'boligsalg'}}),{purpose:'boligsalg',category:'Alle',query:''});
 const housing=anchors.find(anchor=>anchor.href&&new URL(anchor.href,'https://example.invalid').searchParams.get('bruk')==='boligsalg');
 assert.ok(housing,'the explicit housing entry point must remain available');
 assert.deepEqual(readPurposeState(new URL(housing.href,'https://example.invalid'),'alle'),{purpose:'boligsalg',category:'Enkeltprodukter',query:''});
});
