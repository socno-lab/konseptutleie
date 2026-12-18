import test from 'node:test';import assert from 'node:assert/strict';
import {catalogImageFrame,frameCatalogMarkup,productImageType,imageFrameRules} from '../public/catalog-image-framing.js';
import {catalogImageBounds} from '../public/catalog-image-bounds.js';
import {renderCatalogCard} from '../public/catalog-card-markup.js';
test('source-bound framing keeps the complete measured object inside mobile and desktop cards',()=>{
 for(const src of Object.keys(catalogImageBounds))for(const [category,name] of [['Stoler','Spisestol'],['Bord','Bord'],['Hyller','Skap'],['Sofaer','Sofa'],['Belysning','Bordlampe'],['Tepper','Teppe']]){
  const f=catalogImageFrame({category,name,image:src}),[w,h,l,t,r,b]=f.bounds;
  assert.ok(w>0&&h>0&&l>=0&&t>=0&&r<=w&&b<=h&&r>l&&b>t);
  for(const [cw,ch] of [[138,115],[173,144],[273,228],[300,300]]){
   const iw=Math.min(cw*f.width/100,ch*f.height/100),ih=iw*h/w;
   const left=cw/2+iw*f.x/100+iw*l/w,right=left+iw*(r-l)/w;
   const bottom=ch*(1-f.bottom/100),top=bottom-ih*(b-t)/h;
   assert.ok(left>=-0.01&&right<=cw+.01&&top>=-.01&&bottom<=ch+.01,src);
  }
 }
});
test('unknown uploads, packages and module compositions retain safe original framing',()=>{
 const image=Object.keys(catalogImageBounds)[0],base={category:'Stoler',name:'Stol',image};
 assert.equal(catalogImageFrame({...base,image:'/media/new-upload'}),null);
 assert.equal(productImageType({...base,isPackage:true}),'');
 for(const markup of ['<article data-build="x"><img src="x"></article>','<img class="sofa-card-image" src="x">'])assert.equal(frameCatalogMarkup(markup,base),markup);
});
test('framing exists in the first paint hash, retains image priority and is stable',()=>{
 const p={category:'Stoler',name:'Stol',image:Object.keys(catalogImageBounds)[0]};const card={product:p,render:()=>'<article><img src="'+p.image+'" loading="lazy"></article>'};
 const a=renderCatalogCard(card,0);assert.match(a,/data-image-frame="chair"/);assert.match(a,/loading="eager"/);assert.match(a,/fetchpriority="high"/);assert.equal(a,renderCatalogCard(card,0));
 assert.notEqual(renderCatalogCard({...card,product:{...p,category:'Bord'}},0),a);
});

test('a new studio upload keeps its measured framing when its card is loaded later',async()=>{
 const {default:sharp}=await import('sharp');
 const {measureCatalogMotif}=await import('../server/catalog-motif.mjs');
 const body=await sharp({create:{width:320,height:400,channels:3,background:'white'}})
  .composite([{input:{create:{width:80,height:160,channels:3,background:'#554433'}},left:140,top:180}])
  .png().toBuffer();
 const imageBounds=await measureCatalogMotif(body);
 assert.deepEqual(imageBounds,[320,400,136,176,224,344]);
 const product={category:'Stoler',name:'Ny stol',image:'/media/new-chair',imageBounds};
 const card={product,render:()=>'<article><img src="'+product.image+'" loading="lazy"></article>'};
 const frame=catalogImageFrame(product);
 assert.equal(frame.bottom,imageFrameRules.chair.bottom);
 for(const index of [0,40])assert.match(renderCatalogCard(card,index),/data-image-frame="chair"/);
});

test('catalog cards offer small raster sources and retain the original for enlargement',()=>{
 const upload='/media/544e49c37f1d4bb8c9db5363ad67cb90';
 for(const [src,small,large] of [[upload,upload+'?thumb=320',upload+'?thumb=640'],['/assets/rocco-oker-produkt.jpg','/cart-image/320/rocco-oker-produkt.jpg','/cart-image/640/rocco-oker-produkt.jpg']]){
  const card={product:{name:'Stol',image:src},render:()=>`<article><img src="${src}" alt="Stol" loading="lazy"></article>`};
  const markup=renderCatalogCard(card,6);
  assert.ok(markup.includes(`src="${src}" alt="Stol"`));
  assert.ok(markup.includes(`srcset="${small} 320w, ${large} 640w"`));
  assert.match(markup,/loading="lazy"/);
  const responsive={...card,render:()=>`<article><img src="${src}" srcset="${large} 640w" sizes="100vw"></article>`};
  assert.equal(renderCatalogCard(responsive,0).match(/srcset=/g).length,1);
 }
});

test('library and uploaded three-seaters share the same visible width and baseline',async()=>{
 const {measureLibraryMotif,measureCatalogMotif}=await import('../server/catalog-motif.mjs');
 const {readFile}=await import('node:fs/promises');
 for(const name of ['quadrato','sando']){
  const image='/assets/'+name+'-3-seter.jpg';
  const bounds=await measureLibraryMotif(image);
  assert.deepEqual(catalogImageBounds[image],bounds);
  assert.deepEqual(bounds,await measureCatalogMotif(await readFile(new URL('../public'+image,import.meta.url))));
  const [w,h,l,t,r,b]=bounds;
  assert.ok(r-l<w*.85);
  const product={category:'Sofaer',name,image,imageBounds:bounds};
  const f=catalogImageFrame(product);
  assert.equal(f.bottom,32);
  for(const [cw,ch] of [[138,115],[196,136],[273,228],[300,300]]){
   const painted=Math.min(cw*f.width/100,ch*f.height/100);
   assert.ok(Math.abs(painted*(r-l)/w-cw*.86)<.01);
   assert.ok(painted*(b-t)/w<=ch*.54);
  }
  const card={product,render:()=>'<article><img src="'+image+'"></article>'};
  for(const index of [0,35])assert.match(renderCatalogCard(card,index),/data-image-frame="sofa"/);
 }
 for(const path of ['/assets/../x.jpg','/assets/hyggen-sand-3.svg','https://example.com/x.jpg','/media/abc','/assets/nonexistent.jpg'])assert.equal(await measureLibraryMotif(path),null);
});

import {homeProductCards} from '../public/home-sections.js';
import studio from '../server/catalog-studio-photos.json' with {type:'json'};
test('home product cards use catalogue frames and preserve unknown photos',()=>{
 const products=['Sofabord','Ståbord','Bord'].map((name,i)=>({id:String(i),category:'Bord',active:true,name,image:'/media/unknown'+i,...(i<2?{imageBounds:[1024,1024,264,352,760,672]}:{})}));
 const cards=homeProductCards(products,{home:{products:products.map(p=>p.id)}},()=> '');
 assert.deepEqual([...cards.matchAll(/data-image-frame="(\w+)"/g)].map(m=>m[1]),['table','tall']);
 assert.equal((cards.match(/<img /g)||[]).length,3);
 assert.equal((cards.match(/rental-stock-strip/g)||[]).length,3);
});
test('Verticus frame ends at the base of the table above its detached shadow',()=>{
 const {imageBounds:[,,left,top,right,bottom]}=studio['/media/192817af1c1368c0890367547d7787bd'];
 assert.ok(left<=358&&right>=664&&top<=214&&bottom>=748&&bottom<=760);
});

import reviewed from '../server/reviewed-image-bounds.json' with {type:'json'};
test('reviewed photographs have valid source coordinates and fit the card and detail layouts',()=>{
 for(const [src,bounds] of Object.entries({...reviewed,...Object.fromEntries(Object.values(studio).map(v=>[v.image,v.imageBounds]))})){
  const [w,h,l,t,r,b]=bounds;
  assert.ok(bounds.every(Number.isFinite)&&l>=0&&t>=0&&l<r&&t<b&&r<=w&&b<=h,src);
  for(const [category,name] of [['Bord','Bord'],['Stoler','Stol'],['Hyller','Hylle'],['Tepper','Teppe'],['Belysning','Lampe']]){
   const f=catalogImageFrame({category,name,image:src,imageBounds:bounds});
   for(const [width,height] of [[137,137],[365,304],[288,228],[604,430]]){
    const scale=Math.min(width*f.width,height*f.height)/100/w;
    assert.ok((r-l)*scale<=width && (b-t)*scale<=height*(1-f.bottom/100),src);
   }
  }
 }
});
