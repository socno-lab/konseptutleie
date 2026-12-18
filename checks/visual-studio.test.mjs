import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateSiteSettings,defaultSettings} from '../public/site-settings.js?v=produktvalg2';
import {homeMarkup,homeBlocks,pageBlocks,templateFields} from '../public/content-layout.js';
import {renderContentPage} from '../public/content-page.js?v=venues20261120';
import {homeSeasonContent} from '../public/managed-season.js';
import {contentChanges} from '../public/admin/content-review.js';
const template=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
const base=()=>validateSiteSettings(structuredClone(defaultSettings));
test('Visual settings leave untouched markup alone and validate layout before render',()=>{
 const s=base();assert.equal(homeMarkup(template,{}),template);
 for(const layout of [{hidden:['hero']},{order:['season']},{copy:{hero_0:'<img>'}},{heroImage:'/assets/test.jpg);color:red'},{copy:{unknown:'data'}}]){
  s.home.layout=layout;assert.throws(()=>validateSiteSettings(s));
 }
});
test('Home copy, ordering and visibility survive validation and review',()=>{
 const s=base();
 s.home.layout={order:Object.keys(homeBlocks).reverse(),hidden:['faq','packages'],copy:{cards_0:'Fest & bryllup',season_heading:'God jul'},heroImage:'/assets/hero.jpg'};
 const next=validateSiteSettings(s);
 const html=homeMarkup(template,next.home.layout);
 assert.ok(html.includes('Fest &amp; bryllup'));
 assert.ok(html.indexOf('class="closing"')<html.indexOf('class="hero"'));
 assert.match(html,/data-managed-hidden hidden [^>]*class="faq section"/);
 const changes=contentChanges(base(),next,[],[],templateFields(template));
 assert.ok(changes.some(c=>c.to==='Skjult'));assert.ok(changes.some(c=>c.from==='Snart jul.'&&c.to==='God jul'));
 const home={...next.home,seasonEnabled:true,seasonProductId:'tree',seasonFromMonth:10,seasonToMonth:12};
 const products=[{id:'tree',active:true,image:'/assets/hero.jpg'}];
 assert.match(homeSeasonContent(products,home,11),/God jul/);
 assert.equal(homeSeasonContent(products,{...home,seasonEnabled:false},11),'');
});
test('Rearranging and hiding a page section keeps its editable data',()=>{
 const s=base(),p=s.contentPages[0];
 p.layout={order:Object.keys(pageBlocks).reverse(),hidden:['contact']};
 const page=validateSiteSettings(s).contentPages[0];
 assert.equal(page.contactTitle,p.contactTitle);
 const html=renderContentPage(page);
 assert.ok(!html.includes('content-contact'));
 assert.ok(html.indexOf('content-page-options')<html.indexOf('production-hero'));
 assert.throws(()=>validateSiteSettings({...s,contentPages:[{...page,layout:{hidden:['intro']}}]}));
});
