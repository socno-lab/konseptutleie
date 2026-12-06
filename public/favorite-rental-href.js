import {rememberedRentalPurpose} from './rental-purpose-memory.js?v=focusstable20261122';
import {scopeForPurpose} from './rental-pricing-model.js?v=fest20261114';

export function favoriteRentalHref(href,host=window){
 const url=new URL(href,host.location.origin),purpose=rememberedRentalPurpose(host);
 url.searchParams.set('bruk',purpose);
 if(purpose==='alle')url.searchParams.delete('prisbruk');
 else url.searchParams.set('prisbruk',scopeForPurpose(purpose));
 return url.pathname+url.search+url.hash;
}
