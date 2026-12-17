import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {english} from '../public/en/translate.js';

const source = file => readFile(new URL('../public/'+file,import.meta.url),'utf8');

test('English notice includes body, accessible label, link and dismissal', async () => {
  const notice=await source('storage-notice.js');
  const parts=[...notice.matchAll(/<(?:strong|p|a|button)\b[^>]*>([^<]+)</g)].map(m=>english(m[1]));
  assert.equal(parts.length,4);
  assert.equal(parts[0],'Basket and privacy');
  assert.match(parts[1],/^We save your basket .*Hostinger uses your IP address .*We do not use advertising pixels\.$/);
  assert.equal(parts[2],'Read our privacy notice');
  assert.equal(parts[3],'Got it');
  assert.equal(english(notice.match(/'aria-label','([^']+)'/)[1]),'Browser storage and privacy');
});

test('Home delivery, closing panel and catalogue labels use English', async () => {
  const page=await source('index.html');
  const delivery=page.match(/class="home-delivery-compact">([^<]+)/)[1];
  assert.match(english(' · '+delivery),/^ · We deliver across Eastern Norway .*Collection in Strømmen is available by appointment\.$/);
  const closing=page.match(/<section class="closing">(.+?)<\/section>/)[1];
  const copy=[...closing.matchAll(/>([^<>]+)</g)].map(m=>english(m[1]));
  assert.deepEqual(copy,['ONE PIECE OR AN ENTIRE ROOM?','Let’s make room','for your plans.','Request a quote ↗']);
  assert.equal(english('Vi har 3 stk. totalt, hvorav 1 er ledig nå.'),'1 of 3 available now.');
  assert.equal(english('Vi har 3 stk. totalt. Ingen er ledige nå.'),'None of 3 available now.');
  assert.equal(english('Velg farge · Valgt: Metallisk mørkegrønn'),'Choose a colour · Selected: Metallic dark green');
});

test('Standalone proposal no longer offers or writes a personal draft', async () => {
  const form=await source('proposal-form.js');
  assert.doesNotMatch(form,/rememberDetails|saveDraft|Husk utkastet|setItem\(['"]konsept-proposal-draft/);
  assert.match(form,/submitEnquiry\(form/);
});

test('Category links display translated names',()=>{
  assert.equal(english('Senger til leie'),'Beds for hire');
  assert.equal(english('Speil til leie'),'Mirrors for hire');
  assert.equal(english('Skap til leie'),'Cabinets for hire');
  assert.equal(english('Barnemøbler til leie'),'Children’s furniture for hire');
});

test('Language switches do not replace the Norwegian search result',async()=>{
  const {createServer}=await import('../app-server.mjs');
  const store={enabled:true,readCatalog:async()=>({products:[],revision:1})};
  const server=createServer({origin:'https://konseptuell.no',env:{},store});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const headers={'x-forwarded-host':'konseptuell.no'};
  try {
    for(const path of ['/','/utvalg.html','/kjop.html','/om-oss','/en/']){
      const response=await fetch(base+path,{headers});
      assert.match(response.headers.get('x-robots-tag'),/^index/,path);
      const page=await response.text();
      assert.ok(page.includes('<link rel="canonical" href="https://konseptuell.no'+path+'"'),path);
      assert.ok(page.includes(path==='/en/'?'<html lang="en"':'<html lang="nb"'),path);
    }
    for(const lang of ['en','nb']){
      const response=await fetch(base+'/?lang='+lang,{headers});
      assert.equal(response.headers.get('x-robots-tag'),'noindex, follow');
      assert.match(response.headers.get('cache-control'),/private, no-store/);
      assert.match(response.headers.get('vary'),/Cookie/);
    }
  }finally{await new Promise(resolve=>server.close(resolve));}
});
