import test from 'node:test';import assert from 'node:assert/strict';
import {indexableEnvironment,pageModel,renderSeo,sitemap,robots,structuredData} from '../server/seo.mjs';
import {createServer} from '../app-server.mjs';
const products=[{id:'chair',name:'Hübsch <Arch> stol',category:'Stoler',material:'Eik',active:true,saleEnabled:true,salePrice:2499,rentalEnabled:true,image:'/assets/chair.jpg',price:100,weekPrice:250,monthPrice:400},{id:'secret',name:'Skjult',active:false,saleEnabled:true,category:'Stoler',salePrice:100},{id:'package',name:'Loungepakken',isPackage:true,isExample:true,active:true,category:'Sofaer',components:[]},{id:'addon',name:'Dekorpakke',active:true,addonOnly:true,category:'Dekor'}];
const source='<html lang="nb"><head><title>Old</title><meta name="robots" content="noindex,nofollow"><meta name="description" content="old"></head><body><main></main></body></html>';
test('production indexing is host and environment gated; previews and explicit launch blocks stay closed',()=>{assert.equal(indexableEnvironment('https://konseptuell.no',{},['konseptuell.no']),true);for(const [origin,env,hosts]of [['http://localhost',{},['localhost']],['https://preview.hostingersite.com',{},['preview.hostingersite.com']],['https://konseptuell.no',{SEO_INDEXING:'false'},['konseptuell.no']],['https://konseptuell.no',{NODE_ENV:'test'},['konseptuell.no']],['https://konseptuell.no',{},['preview.hostingersite.com']]])assert.equal(indexableEnvironment(origin,env,hosts),false);});
test('direct products get escaped HTML, stable metadata and no fabricated offers or stock',()=>{const m=pageModel('/leieprodukt.html',new URLSearchParams('produkt=chair&retur=/admin&oppsett=private'),products),html=renderSeo(source,m,products,true);assert.equal(m.canonical,'/leieprodukt.html?produkt=chair');assert.match(html,/Lei Hübsch &lt;Arch&gt; stol/);assert.match(html,/100 kr \/ døgn/);assert.match(html,/max-image-preview/);assert.doesNotMatch(html,/\/admin|oppsett=private|InStock|aggregateRating|"offers"/);const graph=JSON.parse(structuredData(m))['@graph'];assert.equal(graph.at(-1)['@type'],'Service');const sale=JSON.parse(structuredData(pageModel('/kjopsprodukt.html',new URLSearchParams('produkt=chair'),products)))['@graph'].at(-1);assert.equal(sale['@type'],'Product');assert.equal(sale.offers.price,2499);assert.equal(sale.offers.priceCurrency,'NOK');assert.equal(sale.offers.availability,undefined);});
test('sitemap includes clean public canonical URLs, separates buy/rent and excludes private/hidden/addons',()=>{const xml=sitemap(products,true);assert.match(xml,/leieprodukt.html\?produkt=chair/);assert.match(xml,/kjopsprodukt.html\?produkt=chair/);assert.doesNotMatch(xml,/secret|addon|oppsett|sok=|retur=|anledning=boligfoto/);assert.match(xml,/utvalg.html\?bruk=boligsalg/);assert.doesNotMatch(sitemap(products,false),/<loc>/);assert.match(robots(true),/Sitemap: https:\/\/konseptuell.no\/sitemap.xml/);assert.equal(robots(false),'User-agent: *\nDisallow: /\n');});
test('filters canonicalize to real category, unavailable products are true 404',()=>{assert.equal(pageModel('/utvalg.html',new URLSearchParams('kategori=Stoler&sok=arch&prisbruk=messe'),products).canonical,'/utvalg.html?kategori=Stoler');assert.equal(pageModel('/utvalg.html',new URLSearchParams('kategori=Fake'),products).canonical,'/utvalg.html');const packs=pageModel('/utvalg.html',new URLSearchParams('kategori=Pakker'),products);assert.equal(packs.canonical,'/utvalg.html?kategori=Pakker');assert.equal(packs.h1,'Loungepakker og ferdige møbelpakker');assert.equal(packs.items[0].id,'package');assert.equal(pageModel('/leieprodukt.html',new URLSearchParams('produkt=secret'),products).status,404);});
test('HTTP integration: public indexing, preview noindex, robots, sitemap, product HTML and 404 responses',async()=>{const store={enabled:true,readCatalog:async()=>({products,revision:1})};const server=createServer({origin:'https://konseptuell.no',env:{},store});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;try{const headers={'x-forwarded-host':'konseptuell.no'};const home=await fetch(base+'/',{headers});assert.match(home.headers.get('x-robots-tag'),/^index/);assert.match(await home.text(),/Lei møbler <em>og dekor<\/em>/);const preview=await fetch(base+'/');assert.match(preview.headers.get('x-robots-tag'),/^noindex/);const xml=await fetch(base+'/sitemap.xml',{headers});assert.match(await xml.text(),/produkt=chair/);const product=await fetch(base+'/leieprodukt.html?produkt=chair',{headers});assert.equal(product.status,200);assert.match(await product.text(),/id="seoProduct"/);const old=await fetch(base+'/anledning.html?anledning=boligfoto',{headers,redirect:'manual'});assert.equal(old.status,308);assert.equal(old.headers.get('location'),'/utvalg.html?bruk=boligsalg');const gone=await fetch(base+'/leieprodukt.html?produkt=secret',{headers});assert.equal(gone.status,404);assert.match(gone.headers.get('x-robots-tag'),/noindex/);assert.equal((await fetch(base+'/not-a-page',{headers})).status,404);const api=await fetch(base+'/api/site-settings',{headers});assert.match(api.headers.get('x-robots-tag'),/noindex/);}finally{await new Promise(resolve=>server.close(resolve));}});

import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {prepareHtmlTemplates,readHtmlTemplate,publicHtmlNames} from '../server/html-templates.mjs';
test('Hostinger templates leave the static root, remain readable and survive repeated startup',async()=>{const base=await mkdtemp(path.join(os.tmpdir(),'konsept-seo-'));try{await mkdir(path.join(base,'public'));for(const name of publicHtmlNames)await writeFile(path.join(base,'public',name),'page '+name);await prepareHtmlTemplates(base);for(const name of publicHtmlNames){await assert.rejects(readFile(path.join(base,'public',name)),{code:'ENOENT'});assert.equal(await readHtmlTemplate(name,base),'page '+name);}await prepareHtmlTemplates(base);assert.equal(await readHtmlTemplate('index.html',base),'page index.html');}finally{await rm(base,{recursive:true,force:true});}});

import {readFile as readSource} from 'node:fs/promises';
test('client catalog accepts its semantic H1 and keeps navigation and filters functional',async()=>{const app=await readSource(new URL('../public/app.js?v=review20261107',import.meta.url),'utf8');assert.match(app,/querySelector\('\.section-head h1,\.section-head h2'\)/);assert.doesNotMatch(app,/el\('utvalg'\)\.querySelector\('h2'\)/);const css=await readSource(new URL('../public/product-pages.css',import.meta.url),'utf8');assert.match(css,/:not\(#productPageHost\):not\(#seoProduct\)/);});

test('SEO preserves the customer-facing home heading and responsive card image sizes',async()=>{const home=await readSource(new URL('../public/index.html',import.meta.url),'utf8');const m=pageModel('/',new URLSearchParams(),products),html=renderSeo(home,m,products,true);assert.match(html,/<h1>Lei møbler <em>og dekor<\/em><\/h1>/);assert.equal(m.title,'Lei møbler og dekor | Konseptuell');assert.ok(html.includes('<title>'+m.title+'</title>'));assert.equal(m.description,'Lei møbler og dekor til boligfoto, visning, arbeidsplasser, messer og eventer. Velg enkeltprodukter eller en ferdig pakke. Du kan også kjøpe møbler.');for(const name of ['app.js','shop.js']){const app=await readSource(new URL('../public/'+name,import.meta.url),'utf8');assert.doesNotMatch(app,/loading="lazy" decoding="async" width="480" height="360"/);}const css=await readSource(new URL('../public/style.css',import.meta.url),'utf8');assert.match(css,/\.use-case-grid img\{height:auto;\}/);});


test('storefront footer has all customer links before JavaScript loads',async()=>{
 for(const name of publicHtmlNames){
  const html=await readHtmlTemplate(name),footer=html.match(/<footer\b[\s\S]*?<\/footer>/)?.[0];
  assert.ok(footer,name);assert.equal((footer.match(/class="customer-links"/g)||[]).length,1,name);
  for(const page of ['leiebetingelser','kjopsvilkar','personvern','informasjonskapsler'])assert.ok(footer.includes('href="/kundeinfo.html#'+page+'"'),name+' '+page);
 }
});

test('homepage social preview uses the branded delivery photo only on the homepage',()=>{
 const html=renderSeo(source,pageModel('/',new URLSearchParams(),products),products,true);
 assert.match(html,/og:title" content="Konseptuell – Møbler til anledningen"/);
 assert.match(html,/og:description" content="Lei eller kjøp møbler/);
 assert.ok(html.includes('https://konseptuell.no/assets/konseptuell-deling.jpg'));
 assert.ok(renderSeo(source,pageModel('/leieprodukt.html',new URLSearchParams('produkt=chair'),products),products,true).includes('og:image" content="https://konseptuell.no/assets/chair.jpg"'));
});

test('only rental sharing gets a short description, keeping title, photo and search metadata',()=>{
 for(const buy of [false,true]){
  const m=pageModel(buy?'/kjopsprodukt.html':'/leieprodukt.html',new URLSearchParams('produkt=chair'),products);
  const html=renderSeo(source,m,products,true);
  const meta=key=>html.match(new RegExp('<meta (?:name|property)="'+key+'" content="([^"]*)"'))[1];
  assert.equal(meta('og:title'),html.match(/<title>(.*?)<\/title>/)[1]);
  assert.equal(meta('og:image'),'https://konseptuell.no/assets/chair.jpg');
  assert.equal(meta('og:description'),buy?meta('description'):'Eik. Velg datoer og se leieprisen.');
  if(!buy)assert.match(meta('description'),/oppgitte fastpriser/);
 }
});
