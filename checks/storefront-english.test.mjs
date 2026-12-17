import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {english} from '../public/en/translate.js';

const source = file => readFile(new URL('../public/'+file,import.meta.url),'utf8');
test('English team page uses CEO for the executive title', () => {
  assert.equal(english('Daglig leder'), 'CEO');
});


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
    for(const path of ['/','/utvalg.html','/kjop.html','/om-oss']){
      const response=await fetch(base+path,{headers});
      assert.match(response.headers.get('x-robots-tag'),/^index/,path);
      const page=await response.text();
      assert.ok(page.includes('<link rel="canonical" href="https://konseptuell.no'+path+'"'),path);
      assert.ok(page.includes('<html lang="nb"'),path);
    }
    for(const lang of ['en','nb']){
      const response=await fetch(base+'/?lang='+lang,{headers});
      assert.equal(response.headers.get('x-robots-tag'),'noindex, follow');
      assert.match(response.headers.get('cache-control'),/private, no-store/);
      assert.match(response.headers.get('vary'),/Cookie/);
    }
  }finally{await new Promise(resolve=>server.close(resolve));}
});

test('Exhibition furniture has one shared template and two indexable language versions',async()=>{
  const {createServer}=await import('../app-server.mjs');
  const store={enabled:true,readCatalog:async()=>({products:[],revision:1})};
  const origin='https://konseptuell.no';
  const server=createServer({origin,env:{},store});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const get=path=>fetch(base+path,{headers:{'x-forwarded-host':'konseptuell.no'},redirect:'manual'});
  const nb='/anledning.html?bruk=messe&anledning=messe';
  const en=nb+'&lang=en';
  const href=path=>origin+path.replaceAll('&','&amp;');
  try{
    for(const old of ['/en','/en/','/en/index.html']){
      const res=await get(old);
      assert.equal(res.status,301);
      assert.equal(res.headers.get('location'),en);
    }
    for(const path of [nb,en]){
      const res=await get(path);
      assert.equal(res.status,200);
      assert.match(res.headers.get('x-robots-tag'),/^index,/);
      const html=await res.text();
      assert.ok(html.includes('<link rel="canonical" href="'+href(path)+'">'));
      assert.ok(html.includes('hreflang="nb" href="'+href(nb)+'"'));
      assert.ok(html.includes('hreflang="en" href="'+href(en)+'"'));
      assert.match(html,/id="occasionLanding"/);
      assert.doesNotMatch(html,/id="eventQuote"/);
      if(path===nb){
        assert.match(html,/<html lang="nb"/);
        assert.match(html,/<title>Møbler til messe, stand og event – leie til fastpris/);
      }else{
        assert.match(html,/<html lang="en"/);
        assert.match(html,/<h1>Event furniture rental in Oslo<\/h1>/);
        assert.match(html,/"inLanguage":"en"/);
        assert.match(html,/data-custom-request/);
      }
    }
    const map=await (await get('/sitemap.xml')).text();
    for(const path of [nb,en])assert.ok(map.includes('<loc>'+href(path)+'</loc>'));
    assert.ok(!map.includes('<loc>'+origin+'/en/</loc>'));
    assert.doesNotMatch(await (await get('/?lang=en')).text(),/href="\/en\/"/);
  }finally{await new Promise(resolve=>server.close(resolve));}
});

test('team names and role labels are preserved across languages',async()=>{
 const {aboutTeam}=await import('../server/about-page.mjs');
 for(const [name] of aboutTeam)assert.equal(english(name),name);
 assert.equal(english('I permisjon'),'On leave');
 assert.equal(english('Bilde kommer'),'Photo coming soon');
});
test('rental options and charges retain their meaning',()=>{
 assert.equal(english('400 kr per sofa / påbegynte 30 dager · inkl. mva.'),'400 kr per sofa for each 30-day period or part thereof · incl. VAT');
 assert.equal(english('Valgfritt kjøp etter leieperioden'),'Option to buy after the rental period');
 assert.equal(english('Tekstilpakke for sofa'),'Sofa textile package');
 assert.equal(english('Sidebord og småbord (56)'),'Side tables and occasional tables (56)');
 assert.equal(english('Du ser leiepriser for Boligfoto og visning'),'Rental rates for Home staging');
 assert.match(english('Vi har ingen ferdige pakker for boligfoto og visning. Velg et annet formål for å se tilgjengelige pakker og tjenester.'),/packages for home staging\. Choose another occasion/);
 assert.equal(english('Angrerettskjema'),'Withdrawal form');
 assert.equal(english('9. Avbestilling og angrerett'),'9. Cancellation and the right of withdrawal');
});
