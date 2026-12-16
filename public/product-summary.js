import {rentalContinuationText} from './rental-continuation-text.js';
import {priceMarkup} from './price-display-model.js?v=vatdefault20261116';
import {dimensionsMarkup} from './product-dimensions.js?v=optionimages20261108';
import {rentalOwnedCount,rentalStockMarkup} from './rental-stock.js?v=reading20261206';
import {saleUnitPrice} from './sales-model.js?v=fest20261114';
import {purchaseProductText} from './purchase-copy.js?v=copy20261028';
import {isServiceOffering} from './service-model.js?v=launch20261024';
import {isTablewareRental} from './catalog-model.js?v=longrent20261026';
import {categoryLabel} from './site-settings.js?v=produktvalg2';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=priceMarkup;
export const isCustomProduct=p=>!!p?.isPackage&&p.components?.length>0;
export function productUnitPrice(p,{buy=false,confirmed=true,products=[]}={}){
 if(p.moduleSeries)return '<p class="hint">Velg oppsett for å se samlet pris.</p>';
 if(buy){const price=saleUnitPrice(p);return '<p class="sale-detail-price">'+(price===null?'Pris på forespørsel':money(price))+' <small>inkl. mva.</small></p>';}
 if(!confirmed)return '<p class="rental-price-pending">Velg bruk for å se leiepris</p>';
 if(p.priceOnRequest||!Number.isFinite(p.price)||p.price<=0)return '<p class="quote-only"><strong>Pris på forespørsel</strong><small>Du får et samlet, uforpliktende tilbud.</small></p>';
 const unit=p.isProposal?'per person':p.isPackage?'per pakke':'per enhet';
 if(['fixed','period'].includes(p.rentalPricingMode))return '<p class="cart-period-price"><strong>'+money(p.price)+(p.rentalPricingMode==='fixed'?' · fastpris':' / påbegynte 30 dager')+'</strong><span>'+esc(p.rentalPricingMode==='fixed'?(p.servicePeriod||'For sesongen'):unit)+' · inkl. mva.</span></p>';
 const continuation=rentalContinuationText(p,products);
 return '<div class="rate-grid">'+[['Døgn',p.price],['Uke · 7 døgn',p.weekPrice??p.price*5],[continuation?'Første 30 dager':'Måned · 30 døgn',p.monthPrice??p.price*15]].map(([label,value])=>'<div><span>'+label+'</span><strong>'+money(value)+'</strong></div>').join('')+'</div><p class="rate-caption">'+(continuation?continuation+'<br>':'')+'Leiepriser '+unit+', uten tilvalg, inkl. mva.</p>';
}
function detailStockMarkup(product,products){
 const total=rentalOwnedCount(product,products);
 if(!total||product.isPackage||product.moduleSeries)return rentalStockMarkup(product,{detail:true,products});
 if(product.category==='Tepper'&&product.rentalRentedOut===true)return rentalStockMarkup(product,{detail:true,products});
 const available=Math.max(0,total-(product.unavailable||0));
 const availability=available===0?'. Ingen er ledige nå.':`, hvorav ${available} er ${available===1?'ledig':'ledige'} nå.`;
 return `<p class="hint rental-stock">Vi har ${total} stk. totalt${availability}</p>`;
}
export function productSummary(p,products,{buy=false,confirmed=true,purpose='alle',category='Alle',stockProduct=p}={}){
 const service=isServiceOffering(p),tableware=!buy&&isTablewareRental(p,products),bed=p.id==='obj_41926e1953e546398f78ac60eeaf68a3'||p.isPackage&&p.components?.some(c=>c.id==='obj_41926e1953e546398f78ac60eeaf68a3');
 const brand=p.brand?.trim();
 const custom=!buy&&isCustomProduct(p)&&p.components.every(c=>products.find(x=>x.id===c.id)?.isService===true);
 const eyebrow=buy?'KJØPE · '+(p.moduleSeries?'MODULSOFA':'NYTT PRODUKT'):(bed?'Senger':tableware?(category==='Pakker'&&purpose==='fest'?'Ferdige pakker':'Servise'):service?'Tjeneste':p.isPackage?'Ferdige pakker':categoryLabel(p.category))+' · '+(service?'LEVERES ETTER AVTALE':p.isExample===false?'UTLEIEPRODUKT':'EKSEMPELPRODUKT');
 return '<div data-product-summary="'+esc(p.id)+'"><p class="eyebrow">'+esc(eyebrow)+'</p><h1'+(buy?' id="saleDetailTitle"':'')+'>'+esc(p.moduleSeries||(tableware?'Servisepakke – sett sammen per person':p.name))+'</h1>'+(brand?'<p class="product-measures">Merke: '+esc(brand)+'</p>':'')+'<p'+(buy?'':' class="product-measures"')+'>'+esc(p.moduleSeries?'Sett sammen modulene til ønsket størrelse og oppsett.':buy?purchaseProductText(p.material):p.material)+'</p>'+dimensionsMarkup(p)+(!buy?detailStockMarkup(stockProduct,products):'')+(custom?'<p>'+esc(p.description)+'</p>':'')+'<div data-product-unit-price>'+productUnitPrice(p,{buy,confirmed,products})+'</div></div>';
}
