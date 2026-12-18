import {retailRentalRates} from '../public/rental-pricing-model.js';

// Retail prices incl. VAT. Soller DKK 1899 and Puzzle DKK 1549 per pair,
// converted at NOK 1.4393 per DKK on 17 December 2026.
const stool='obj_68652fe0fe934e25b60f8f263b2f8642';
const references=new Map([
 [stool,['H&M HOME krakk i mangotre, mørkebrun, H39 cm',799,'https://www2.hm.com/no_no/productpage.1206311001.html']],
 ["obj_42e24ac05ee649a0abc05911ef61519f",["Hübsch Mush bordlampe Tall, sand",2749,"https://www.jollyroom.no/barnerommet/barnelamper-belysning/bordlamper/hubsch-bordlampe-mush-tall-sand"]],
 ["obj_jakobsdals_8152183",["Jakobsdals Elma sidebord, offwhite",3199,"https://dinboligstylist.no/produkt/elma-sidebord/"]],
 ["obj_bloomingville_soller_82064626",["Bloomingville Soller sidebord, beige",2733,"https://boligoghaven.dk/collections/sideborde/products/bloomingville-soller-sidebord-natur-aluminium-l56-h48-b43-cm"]],
 ["obj_d8f3c11f7dc244fcb060d70d82054b25",["Hübsch Solid gulvlampe, sand",3199,"https://www.husetbylone.no/solid-gulvlampe-sand/100352"]],
 ["obj_57a85da3733f410a9d644a57f957abc4",["Hübsch Oblique loungestol, natur",9595,"https://www.sleepo.no/produkter/oblique-loungestol-natur"]],
 ["obj_391c855c698e4d389cd3b87d43e3db6c",["Urban Nature Culture Wavy sidebord, Adobe",3895,"https://www.sleepo.no/produkter/wavy-sidebord-adobe-o30"]],
 ["obj_97238c2b09df44aba9bee810cc454b1a",["H&M HOME asymmetrisk sofabord i mangotre, beige",3499,"https://www2.hm.com/no_no/productpage.1059079006.html"]],
 ["obj_8a81b77647cf44fbb243973352f10e57",["Hübsch Library reol, natur, H90 cm",4849,"https://royaldesign.no/library-hylle-v560775"]],
 ["obj_f7c8f416ce9548bb83e7e8cb741404b8",["Hübsch Puzzle sidebord, natur – sett med 2",2229,"https://hubsch-interior.com/product/puzzle-side-table-natural-set-of-2/"]]
]);

// Venture Home 62031-120 and 19934-130. Preserve the original side views.
const chairs=new Map([
 ['obj_venture_order_62031_120',['/media/742e5a18f742f3a8e5fc1573bef2d0d9','/assets/venture-home-lazy-loungestol-hvitlasert-forfra.jpg']],
 ['obj_venture_order_19934_130',['/media/9301cf0b5e247b70936fe5ac965121e8','/assets/venture-home-polly-spisestol-hvitlasert-forfra.jpg']]
]);

const sideTables=new Set(['obj_jakobsdals_8152183','obj_bloomingville_soller_82064626']);
export function reviewCatalog(products,pricing,onlySideTables=false){
 return products.map(p=>{
  if(onlySideTables&&!sideTables.has(p.id))return p;
  if(!p.active||p.deletedAt||p.isPackage||p.isService||p.rentalEnabled===false)return p;
  const chair=chairs.get(p.id);
  if(chair&&p.image===chair[0]&&!p.gallery?.length){
   const image=chair[1];
   return {...p,image,gallery:[p.image],imageDescriptions:{...p.imageDescriptions,
    [image]:p.name+' sett forfra',[p.image]:p.name+' sett fra siden'}};
  }
  const ref=references.get(p.id);
  if(!ref||p.name!==ref[0]||(!p.priceOnRequest&&p.id!==stool)||p.price||p.weekPrice||p.monthPrice||
     (p.purchaseUnitPrice&&!onlySideTables)||!['manual',undefined,null].includes(p.rentalPricingMode))return p;
  return {...p,purchaseUnitPrice:ref[1],rentalPricingMode:'retail',...retailRentalRates(ref[1],'standard',pricing)};
 });
}
