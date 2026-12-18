import {frameCatalogMarkup} from './catalog-image-framing.js?v=images20261215joins2';
import {rentalContinuationText} from './rental-continuation-text.js';
import {periodPriceMarkup} from './rental-period-display.js?v=choicesfirst20261119';
import {priceMarkup} from './price-display-model.js?v=vatdefault20261116';
import {rentalStockMarkup} from './rental-stock.js?v=reading20261206';
import {responsiveImageAttributes} from './media-image.js?v=launch20261024';
import {isTablewareRental,ratePlan} from './catalog-model.js?v=longrent20261026';
import {kiDisclosure} from './image-provenance.js?v=fest20261114';
const html=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function homeProductCards(products,settings,rateGrid){
 const selected=settings.home.products.map(id=>products.find(p=>p.id===id&&p.active)).filter(Boolean),productTitle=p=>isTablewareRental(p,products)?'Servisepakke – sett sammen per person':p.name;
 return selected.map(p=>frameCatalogMarkup(`<article><button class="rental-product-photo" type="button" data-detail="${html(p.id)}" aria-label="Se detaljer om ${html(productTitle(p))}"><img src="${html(p.image)}" ${responsiveImageAttributes(p.image,'(max-width:640px) 50vw, (max-width:1000px) 33vw, 25vw')} alt="${html(productTitle(p))}" loading="lazy" decoding="async">${rentalStockMarkup(p,{products})}</button>${rentalStockMarkup(p,{products,belowImage:true})}<div class="rental-product-copy"><h3>${html(productTitle(p))}</h3><p>${html(p.material)}</p>${rateGrid(p)}<button type="button" class="text-button" data-detail="${html(p.id)}">Se produkt og velg antall ↗</button></div></article>`,p)).join('');
}
export function homeSeasonContent(products,home,month=new Date().getMonth()+1){
 const tree=products.find(p=>p.active&&p.id===home.seasonProductId)||(!home.seasonProductId?products.find(p=>p.active&&p.isPackage&&/^Klart til jul – (150|180|210|240) cm$/.test(p.name)):null);
 const theme=products.find(p=>p.active&&p.isPackage&&p.components?.length&&p.components.every(c=>products.find(x=>x.id===c.id)?.isService===true)&&p.name.startsWith('Temafest'));
 const inSeason=home.seasonEnabled&&(home.seasonFromMonth<=home.seasonToMonth?month>=home.seasonFromMonth&&month<=home.seasonToMonth:month>=home.seasonFromMonth||month<=home.seasonToMonth);
 return tree&&inSeason?`<figure><img src="${html(tree.image)}" ${responsiveImageAttributes(tree.image,'(max-width:640px) 100vw, 50vw')} alt="Inspirasjon til et ferdig pyntet juletre" loading="lazy" decoding="async"><figcaption>${kiDisclosure} · pynt og uttrykk kan variere</figcaption></figure><div><p class="eyebrow">SESONGENS HØYDEPUNKT</p><h2>Snart jul.<br><em>Vi skaper stemningen.</em></h2><p>Gjør arbeidsplassen, hjemmet eller julefesten klar for sesongen. Vi leverer ferdig oppsatte og pyntede juletrær, og kan hjelpe med styling og julepynt i flere områder.</p><p>Med «Klart til jul» velger du juletre i 180, 210 eller 240 cm. Ønsker du en helhet rundt julefesten, setter vi sammen et forslag etter dine ønsker.</p><p class="hint">Juletre, fot, lys, pynt, levering, oppsett, nedpakking og henting er inkludert i fastprisen.</p><div class="season-actions"><button type="button" class="button light" data-detail="${html(tree.id)}">Se Klart til jul <span aria-hidden="true">↗</span></button>${theme?`<button type="button" class="button button-outline" data-detail="${html(theme.id)}">Planlegg julefesten <span aria-hidden="true">↗</span></button>`:''}</div></div>`:'';
}

export function homeRateGrid(p,{confirmed=false,days=null,products=[]}={}){
 const rentalScopeConfirmed=confirmed,selectedRentalDays=()=>days,money=priceMarkup;
function textileUnit(p){return /tekstilpakke/i.test(p.name||'')?(/lenestol/i.test(p.name)?'stol':'sofa'):'';}
function decorUnit(p){return /^Dekorpakke til /i.test(p.name||'')?(/hylle/i.test(p.name)?'hylle':'bord'):'';}
function addonUnit(p){return textileUnit(p)||decorUnit(p)||(/^Vase med kunstige blomster/i.test(p.name||'')?'vase':'');}
function textilePriceLabel(p){return money(p.price)+' per '+addonUnit(p)+' / påbegynte 30 dager · inkl. mva.';}
function periodPrice(p){if(p.priceOnRequest)return '<p class="quote-only"><strong>Pris på forespørsel</strong><small>Du får et samlet, uforpliktende tilbud.</small></p>';if(p.rentalPricingMode==='fixed')return `<p class="cart-period-price"><strong>${money(p.price)} · fastpris inkl. mva.</strong><span>${html(p.servicePeriod||'For sesongen')}${p.deliveryIncluded?' · levering og henting inkludert':''}</span></p>`;return periodPriceMarkup(p,{kind:'period',days:selectedRentalDays(),products,unit:addonUnit(p)});}
function rateGrid(p,{showPeriod=true}={}){if(['period','fixed'].includes(p.rentalPricingMode))return periodPrice(p);if(!rentalScopeConfirmed)return '<p class="rental-price-pending">Velg bruk for å se leiepris</p>';if(p.priceOnRequest)return '<p class="quote-only"><strong>Pris på forespørsel</strong><small>Du får et samlet, uforpliktende tilbud.</small></p>';const continuation=rentalContinuationText(p,products),days=selectedRentalDays();return `${showPeriod?periodPriceMarkup(p,{days,products}):''}<div class="rate-grid"><div><span>Døgn</span><strong>${money(p.price)}</strong></div><div><span>Uke · 7 døgn</span><strong>${money(p.weekPrice??p.price*5)}</strong></div><div><span>${continuation?'Første 30 dager':'Måned · 30 døgn'}</span><strong>${money(p.monthPrice??p.price*15)}</strong></div></div>${continuation?'<p class="rate-caption">'+continuation+'</p>':''}`;}
 return rateGrid(p);
}
