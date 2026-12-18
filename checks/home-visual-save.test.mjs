import {adminMailFixture,setupAdmin} from './helpers/admin-login.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createServer} from '../app-server.mjs';
import {defaultSettings,configureSiteSettings,validateSiteSettings} from '../public/site-settings.js?v=produktvalg2';
import {memoryStore} from './helpers/memory-store.mjs';

test('visual homepage drafts use the existing validated, revision-checked save and only publish on save',async()=>{
 const store=await memoryStore();
 const settings=structuredClone(defaultSettings);
 settings.home.products=[];settings.home.packages=[];
 settings.home.occasions.forEach(c=>{c.productId='';c.image='/assets/hero.jpg';});
 let site={revision:1,settings};
 store.readSiteSettings=async()=>structuredClone(site);
 store.saveSiteSettings=async(revision,settings)=>revision===site.revision?structuredClone(site={revision:revision+1,settings:structuredClone(settings)}):null;
 const origin='http://visual.example.invalid',key=randomBytes(24).toString('base64url');
 const mail=adminMailFixture(store),server=createServer({...mail.options,store,origin,setupKey:key,secureCookies:false});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 try{
  const post=(path,body,cookie='')=>fetch(base+path,{method:'POST',headers:{origin,'Content-Type':'application/json',cookie},body:JSON.stringify(body)});
  const setup=await setupAdmin(post,mail,{key,email:'admin@example.invalid',password:randomBytes(18).toString('base64url')});
  const cookie=setup.headers.get('set-cookie').split(';')[0];
  assert.equal((await fetch(base+'/api/admin/home-template')).status,401);
  const template=await fetch(base+'/api/admin/home-template',{headers:{cookie}});
  assert.equal(template.status,200);
  assert.match(await template.text(),/id="homeUseCases"/);
  const draft=structuredClone(settings);draft.home.occasions[0].title='Visuelt oppdatert kort';draft.home.occasions[0].image='/assets/camino-loungestol-beige-miljo.jpg';draft.home.occasions[1].visible=false;draft.home.seasonEnabled=false;
  draft.home.productsHeading='Møbler & ideer – lokal kontroll';draft.home.productsIntro='Velg møbler til ditt rom.\nVi hjelper med resten.';
  const before=await(await fetch(base+'/')).text();assert.doesNotMatch(before,/Visuelt oppdatert kort|Møbler &amp; ideer/);
  const put=(revision,value=draft)=>fetch(base+'/api/admin/site-settings',{method:'PUT',headers:{origin,cookie,'Content-Type':'application/json'},body:JSON.stringify({revision,settings:value})});
  assert.equal((await put(1)).status,200);
  assert.equal((await put(1)).status,409);
  const saved=await(await fetch(base+'/api/admin/site-settings',{headers:{cookie}})).json();
  assert.equal(saved.settings.home.occasions[0].title,draft.home.occasions[0].title);
  assert.equal(saved.settings.home.occasions[0].image,draft.home.occasions[0].image);
  assert.equal(saved.settings.home.occasions[1].visible,false);
  assert.equal(saved.settings.home.seasonEnabled,false);
  const html=await(await fetch(base+'/')).text();assert.match(html,/Visuelt oppdatert kort/);
  assert.match(html,/<h2 id="homeProductsHeading">Møbler &amp; ideer – lokal kontroll<\/h2>/);
  assert.match(html,/<p id="homeProductsIntro">Velg møbler til ditt rom.<br>Vi hjelper med resten.<\/p>/);
  assert.equal(saved.settings.home.productsHeading,draft.home.productsHeading);assert.equal(saved.settings.home.productsIntro,draft.home.productsIntro);
  const invalid=structuredClone(draft);invalid.home.seasonFromMonth=13;
  assert.equal((await put(2,invalid)).status,400);
  for(const [key,value] of [['productsHeading',''],['productsHeading','a'.repeat(161)],['productsIntro','<script>alert(1)</script>'],['productsIntro','a'.repeat(1001)]]){const invalidCopy=structuredClone(draft);invalidCopy.home[key]=value;assert.equal((await put(2,invalidCopy)).status,400);}
  assert.equal((await(await fetch(base+'/api/admin/site-settings',{headers:{cookie}})).json()).revision,2);
  // Older admin tabs must not erase newly introduced text fields when saving other settings.
  const legacy=structuredClone(draft);delete legacy.home.productsHeading;delete legacy.home.productsIntro;
  assert.equal((await put(2,legacy)).status,200);
  const preserved=await(await fetch(base+'/api/admin/site-settings',{headers:{cookie}})).json();
  assert.equal(preserved.settings.home.productsHeading,draft.home.productsHeading);assert.equal(preserved.settings.home.productsIntro,draft.home.productsIntro);
  const blankIntro=structuredClone(preserved.settings);blankIntro.home.productsIntro='';assert.equal((await put(3,blankIntro)).status,200);
  assert.match(await(await fetch(base+'/')).text(),/<p id="homeProductsIntro"><\/p>/);

  const info=structuredClone(blankIntro);
  info.informationPages={about:{copy:{intro:{heading:'Lokal side & team'}},people:[{id:'member-x',name:'Skjult profil',role:'Rolle',visible:false,image:''}]},temporary:{copy:{intro:{heading:'Midlertidig overskrift'}}},proposal:{copy:{intro:{text:'Ny skjematekst'}}}};
  info.home.layout={copy:{process_4:'2. Godkjenn forslaget'},hidden:['packages']};
  assert.equal((await put(4,info)).status,200);
  assert.equal((await put(4,blankIntro)).status,409);
  for(const [path,copy] of [['/om-oss','Lokal side &amp; team'],['/midlertidig-moblering.html','Midlertidig overskrift'],['/tilpasset-foresporsel.html','Ny skjematekst'],['/','2. Godkjenn forslaget'],['/api/catalog','products']]){
   const response=await fetch(base+path),text=await response.text();
   assert.equal(response.status,200,path);
   assert.ok(text.includes(copy),path);
   assert.ok(!text.includes('Skjult profil'),path);
  }
  assert.equal((await put(5,blankIntro)).status,200);
  assert.ok((await(await fetch(base+'/om-oss')).text()).includes('Lokal side &amp; team'));
 }finally{await new Promise(resolve=>server.close(resolve));configureSiteSettings();}
});

test('existing settings inherit the current product section copy',()=>{const legacy=structuredClone(defaultSettings);delete legacy.home.productsHeading;delete legacy.home.productsIntro;const result=validateSiteSettings(legacy);assert.equal(result.home.productsHeading,'Møbler til det du planlegger.');assert.equal(result.home.productsIntro,'Lei enkeltvis eller sett sammen flere produkter.\nVelg antall og leieperiode i forespørselen.');});
