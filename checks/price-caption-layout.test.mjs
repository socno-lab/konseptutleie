import test from 'node:test';
import assert from 'node:assert/strict';
import {rentalProductOptions} from '../public/rental-product-options.js';
test('rental tariffs only add a caption when it explains a specific pricing rule',()=>{
 const renderer=rentalProductOptions({rentalScopeConfirmed:true});
 for(const stylingContinuation of [true,false]){
  const html=renderer.rateGrid({price:100,weekPrice:300,monthPrice:500,stylingContinuation});
  assert.equal((html.match(/class="rate-caption"/g)||[]).length,stylingContinuation?1:0);
  assert.doesNotMatch(html,/Leiepriser (?:inkl|ekskl)|Tilgjengelighet bekreftes i tilbudet/);
  if(stylingContinuation)assert.match(html,/<p class="rate-caption">Etter 30 dager: halv pris på videre leie\.<\/p>/);
 }
});

test('component package captions follow the included items in the selected usage',()=>{
 const discounted={id:'bed',name:'Kun seng',stylingContinuation:true};
 const addon={id:'linen',name:'Full sengeoppredning, dobbel'};
 const products=[discounted,addon];
 const render=(products,ids)=>rentalProductOptions({products,rentalScopeConfirmed:true}).rateGrid({
  isPackage:true,rentalPricingMode:'components',stylingContinuation:true,price:100,
  components:ids.map(id=>({id,quantity:1}))
 });
 assert.match(render(products,['bed','linen']),/halv pris på sengeleien. Oppredningen har ordinær pris/);
 assert.match(render(products,['bed']),/halv pris på videre leie/);
 assert.doesNotMatch(render(products,['linen']),/halv pris/);
 assert.doesNotMatch(render(products.map(p=>({...p,stylingContinuation:false})),['bed','linen']),/halv pris/);
 assert.match(render([discounted,{id:'t',name:'Tekstilpakke til sofa'},{id:'d',name:'Dekorpakke til bord'}],['bed','t','d']),/unntatt tekstilpakken og dekorpakken/);
});

test('the outdoor module starting-price card keeps the scoped continuation rule',async()=>{
 const {rentalCatalogView}=await import('../public/rental-catalog-view.js');
 const {defaultSettings}=await import('../public/site-settings.js');
 for(const stylingContinuation of [true,false]){
  const products=['end','middle'].map((moduleRole,i)=>({id:'m'+i,name:'Copacabana '+moduleRole,
   category:'Utemøbler',moduleSeries:'Copacabana',moduleRole,stock:4,active:true,
   price:100,weekPrice:300,monthPrice:500,stylingContinuation}));
  const view=rentalCatalogView({products,settings:defaultSettings,purpose:'alle',filter:'Utemøbler',rentalScopeConfirmed:true});
  assert.equal(view.cards.length,1);
  assert.equal(view.cards[0].render().includes('halv pris på videre leie'),stylingContinuation);
 }
});
