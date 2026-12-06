import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {publicHtmlNames,readHtmlTemplate} from '../server/html-templates.mjs';
import {enquiryPageHtml} from '../server/enquiry-page.mjs';
import head from '../server/enquiry-head-manifest.json' with {type:'json'};
const asset='/mobile-reading.css';
const load=async path=>readFile(new URL('../'+path,import.meta.url),'utf8');
test('mobile reading rules reach storefront, checkout and standalone screens',async()=>{
 for(const name of publicHtmlNames)assert.ok((await readHtmlTemplate(name)).includes(asset),name);
 for(const file of ['public/404.html','server/templates/offer.html','server/templates/styling.html',...(await readdir(new URL('../public/admin/',import.meta.url))).filter(x=>x.endsWith('.html')).map(x=>'public/admin/'+x)])assert.ok((await load(file)).includes(asset),file);
 const rent=enquiryPageHtml(await readHtmlTemplate('utvalg.html'));
 assert.ok(rent.includes('/rental-enquiry-head.css?v='+head.cssHash));
 assert.ok(head.css.includes(asset));
 assert.ok((await load('public/rental-enquiry-head.css')).includes(await load('public/mobile-reading.css')));
 assert.ok(enquiryPageHtml(await readHtmlTemplate('kjop.html'),'buy').includes(asset));
});
test('mobile supporting text retains contrast on the storefront backgrounds',async()=>{
 const css=await load('public/mobile-reading.css');assert.match(css,/@media screen and \(max-width:640px\)/);
 const foreground=css.match(/--reading-muted:(#[a-f0-9]{6})/)[1];
 const luminance=c=>c.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=0.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
 for(const bg of ['#ffffff','#f6f4ee','#e8e9df','#e7ebdf','#e9eddf'])assert.ok((luminance(bg)+.05)/(luminance(foreground)+.05)>=4.5,bg);
});
