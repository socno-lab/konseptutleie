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
