import {detailFrame,selectDetailPhoto} from './detail-photo-frame.js?v=detail20261218';
import {mountQuick,confirmQuick,needsColourChoice,showQuickNotice} from './catalog-quick.js?v=allnotice';
import {cartProductCount} from './cart-product-count.js';
import {mountEnquiryProductVisit} from './enquiry-product-visit.js?v=kjopstur20261206';
import {placeSelectedPrice} from './product-period-order.js?v=20261206';
import {photoAlt} from './product-image-descriptions.js';
import {catalogProductContext} from './catalog-product-context.js';
import {enquiryThumbnails} from './enquiry-thumbnails.js?v=kortbilder20261128';
import {stableFormUpdate} from './stable-form-update.js?v=focusstable20261122';
import {rememberedRentalPurpose,rememberRentalPurpose,rememberedPurposeState} from './rental-purpose-memory.js?v=focusstable20261122';
import {weekendRentalEnd} from './weekend-rental.js?v=weekendboth20261122';
import {rentalProductAvailabilityHint} from './rental-availability-hint.js';
import {rentalModuleView,rentalModuleInitialState,rentalWallView} from './rental-builder-options.js?v=images20261215joins2senzohyggen';
import {rentalProductOptions} from './rental-product-options.js?v=modultomt20261206';
import {readRefinement,writeRefinement,normalizeRefinement} from './catalog-refinement-model.js?v=compactsort20261119b';
import {mountCatalogRefinements} from './catalog-refinements.js?v=compactsort20261119b';
import {mobileCategoryCaption,mobileCategoryKey} from './mobile-category-caption.js?v=kategorivalg20261206sok';
import {countedSubcategoryButtons as subcategoryButtons} from './catalog-filter-count.js?v=counts20261118';
import {priceMarkup,saveDefaultPriceMode} from './price-display-model.js?v=vatdefault20261116';
let catalogManualOrder=[];
import {requiredModuleQuantity,moduleStartCandidates} from './module-builder-settings.js';
import {homeSeasonContent} from './managed-season.js';
import {homeProductCards,homeRateGrid} from './home-sections.js?v=framed20261218';
import {setInitialMarkup} from './initial-markup.js?v=sitefirst20261106';
import {occasionLandingView} from './occasion-landing-view.js?v=seasoncopy20261120';
import {productIllustrationText} from './product-illustration.js?v=productcontent20261106';
import {productSummary} from './product-summary.js?v=continuation20261206';
import {rentalScopeMarkup,purposeButtons,rentalPurposeLabel,purposeForOccasion} from './rental-scope-markup.js?v=purposemodal20261122';
import {detailImageMarkup} from './product-image-loading.js?v=detailfirst20261106';
import {renderCatalogCard,readInitialCatalog} from './catalog-card-markup.js?v=images20261215joins2';
import {rentalCatalogView} from './rental-catalog-view.js?v=stockfirst20261216senzohyggen';
import {catalogFilters,rentalSubcategoryCounts} from './catalog-filters.js?v=stockfirst20261216senzohyggen';
import {renderMesseLanding} from './messe-landing.js?v=fest20261114';
import {isRentedOut,rentalGroupRentedOut,rentalSeriesRentedOut,rentalStatusBadge} from './rental-status.js?v=reading20261206';
import {mountCatalogUsage} from './catalog-usage.js?v=packagepurpose20261207';
import {packagePurposeChoice} from './package-purpose-choice.js';
import {catalogIntroHtml,decorHeading} from './catalog-intro.js?v=decorbrand20261126';
import {mountProductRentalPeriod,productPeriodState,periodChangeNotice} from './product-rental-period.js?v=choicesfirst20261119';
import {setRentalPeriodImpact} from './mobile-rental-dates.js?v=enquiryoverview20261122';
import {sofaCardConfiguration} from './sofa-card-model.js?v=images20261215joins2senzohyggen';
import {mountEnquiryFlow} from './enquiry-flow.js?v=utkast20261216';
import {mountSubmitSummary} from './enquiry-submit-summary.js?v=transportreceipt20261122';
import {packageLineRentalPrice} from './enquiry-price-model.js?v=longrent20261026';
import {detailSelectionPrices} from './detail-price-model.js?v=longrent20261026';
import {packageBuyoutOption,addonBuyoutPrice} from './buyout-model.js?v=longrent20261026';
import {syncCatalogSchema} from './sync-schema.js';
import {mountCatalogPagination} from './catalog-pagination.js?v=schema20261216';
import {orderRentalCards} from './catalog-order-model.js?v=fest20261114';
import {osloToday,addDateDays,MAX_RENTAL_DAYS,validateRentalPeriod} from './rental-dates.js?v=launch20261024';
import {enquiryCopy} from './enquiry-copy.js?v=launch20261024';
import {homeOccasionCards} from './home-occasions.js?v=fest20261114';
import {responsiveImageAttributes} from './media-image.js?v=launch20261024';
import {mountPricingScopeHint} from './pricing-scope-hint.js?v=utkast20261216';
import {syncEnquiryTerms} from './enquiry-terms.js?v=launch20261024';
import {receiptEntries} from './receipt-layout.js?v=transportreceipt20261122';
import {inheritsPackageAddons,packageAddonChoices} from './package-addon-model.js?v=launch20261024';
import {isServiceOffering,serviceVariants,groupedServiceCards} from './service-model.js?v=launch20261024';
import {rentalModuleRequirementError} from './sofa-layout.js?v=launch20261024';
import {submitEnquiry,showEnquiryConfirmation} from './submission-ui.js?v=attachment1';
import {decorExamples} from './decor-examples.js?v=fest20261114';
import {getSiteSettings,configureSiteSettings,categoryLabel} from './site-settings.js?v=produktvalg2';
import {packageCartView,changePackageItem,removePackageGroup,packageGroupRates,packageGroupPeriodTotal,validPackageBasket} from './package-cart-model.js?v=longrent20261026';
import {rentalDeliveryExport,rentalDeliveryReceipt,rentalDeliverySummary} from './customer-info.js?v=attachmentprivacy1';
import {isProductPage,productLink,navigateProduct,selectPageProduct,showSurface,closeSurface,installProductLinks,restoreCatalogPosition,productPageError,refreshPageRecommendations} from './product-pages.js?v=utkast20261216';
import {moduleQuantityLimit} from './sofa-layout.js?v=launch20261024';
import {modulePhotoPreview} from './module-photo-preview.js?v=images20261215joins2';
import {moduleCardImage,sofaCardArt} from './module-card-image.js?v=images20261215joins2senzohyggen';
import {joinedModuleCover} from './module-joined-profiles.js?v=lagoon20261025';
import {productSubcategory,availableSubcategories} from './catalog-subcategories.js?v=fest20261114';
import {cartThumbnail as renderCartThumbnail,productPlaceholder} from './cart-thumbnail.js?v=launch20261024';
import {sofaCartRow} from './sofa-cart-row.js?v=images20261215joins2';
import {mountStorefrontFeedback} from './storefront-feedback.js?v=enquiry20261115';
import {rentalUsageLabels,rentalUsageDescriptions,rentalUsageExplanation,rentalUsageState} from './rental-usage-model.js?v=fest20261114';
import {mountDiscount} from './discount-ui.js?v=vat20261115b';
let discount;
import {applyRentalScope,scopeForPurpose,scopeForOccasion} from './rental-pricing-model.js?v=fest20261114';
import {variantFields,productVariants,rentalVariants,groupedRentalCards,variantColour} from './product-variants.js?v=fest20261114';
import {businessPackageIds,configureBusinessPackages,packagePurchasePrice,acquisitionPurchasePrice,packagePurchaseSelectionPrice,acquisitionLabels,acquisitionMode,cleanBusinessChoices,splitAcquisitionBasket} from './business-purchase-model.js';
import {kiDisclosure,isKiPhoto} from './image-provenance.js?v=fest20261114';
const isEnquiryPage=location.pathname==='/foresporsel.html';
window.konseptProductClientReady=true;
if(isEnquiryPage)mountEnquiryProductVisit(document.getElementById('requestForm'));
const enquiryFlow=mountEnquiryFlow({cartId:'cart',formId:'requestForm',mode:'rent'});
window.konseptRentalPeriodClientReady=true;
setRentalPeriodImpact((start,end,previousStart,previousEnd)=>periodChangeNotice(start,end,previousStart,previousEnd,Object.keys(rentalBasket()).length>0));
function rentalOptionsContext(){return {products,cart,purpose,rentalScope,rentalScopeConfirmed,businessChoices,productLink,days:selectedRentalDays(),mode:el('businessAcquisition')?.value||'rent'};}
function rentalOptions(){return rentalProductOptions(rentalOptionsContext());}
function cartPricingEnd(start=el('start').value,end=el('end').value){const form=el('requestForm'),delivery=form.querySelector('[name="delivery"]:checked')?.value||'Henter og returnerer selv',mode=delivery==='Henter og returnerer selv'?'pickup':delivery.startsWith('Kun levering')?'deliveryOnly':delivery.startsWith('Kun henting')?'collectionOnly':'delivery';return weekendRentalEnd({start,end,scope:rentalScope,mode,deliveryDate:form.elements.namedItem('deliveryDate')?.value||'',pickupDate:form.elements.namedItem('pickupDate')?.value||''});}
function selectedRentalDays(){return rentalDays(el('start')?.value||'',cartPricingEnd(el('start')?.value||'',el('end')?.value||''));}
const submitSummary=mountSubmitSummary(document.getElementById('requestForm'));
const isCatalogPage=location.pathname==='/utvalg.html';
const isOccasionPage=location.pathname==='/anledning.html';
const compactCatalog=matchMedia('(max-width:640px)'),wideCatalog=matchMedia('(min-width:1050px)');
for(const breakpoint of [compactCatalog,wideCatalog])breakpoint.addEventListener('change',()=>{if(isCatalogPage)renderProducts();});
const legacyCatalogUrl=new URL(location.href);
if(isOccasionPage&&(legacyCatalogUrl.searchParams.get('anledning')==='boligfoto'||legacyCatalogUrl.searchParams.get('bruk')==='boligsalg'))location.replace('/utvalg.html?bruk=boligsalg&kategori=Enkeltprodukter#utvalg');
if(!isEnquiryPage&&!isProductPage&&!isCatalogPage&&!isOccasionPage&&(['bruk','kategori','sok'].some(key=>legacyCatalogUrl.searchParams.has(key))||location.hash==='#utvalg')){legacyCatalogUrl.pathname='/utvalg.html';location.replace(legacyCatalogUrl.pathname+legacyCatalogUrl.search+legacyCatalogUrl.hash);}
import {addonRequirementError,cartChange} from './addon-model.js?v=launch20261024';
import {purposes,validPurpose,matchesPurpose,readPurposeState,purposeUrl} from './rental-purpose-model.js?v=produktvalg2';
import {isWall,wallLabel,frameSketch,presetFrames} from './wall-model.js?v=launch20261024';
import {sofaBasket,withoutSofas,sofaConfiguration,saveSofa,restoreSofas,migrateSofas} from './sofa-model.js?v=longrent20261026';
import {remaining,normalizeBasket,rentalEstimate,rentalDays,ratePlan,planText,moduleConfiguration,modulePreset,selectionDraft as baseSelectionDraft,packageSelectionDraft as basePackageSelectionDraft,changeProposalCart,isStylingService,isTablewareRental,groupedCart} from './catalog-model.js?v=longrent20261026';
let savedRentalScope=null;try{savedRentalScope=localStorage.getItem('konsept-rental-scope-v1');}catch{}
let catalogLoaded=false;
let catalogProducts=[],rentalScope='messe',rentalScopeConfirmed=false,lastPricingPurpose=null,pendingUsageAction=null;
let reservationRequest=0,reservationKey='';
let enquiryStock=null;
function stockSlot(ids){
 return isEnquiryPage?'<div hidden class="period-stock" data-stock-ids="'+html(JSON.stringify(ids))+'"></div>':'';
}
function updateStockWarnings(){
 if(!isEnquiryPage)return;
 const root=el('cartItems'),basket=rentalBasket();
 const ready=enquiryStock?.key===el('start').value+'|'+el('end').value&&selectedRentalDays();
 for(const slot of root.querySelectorAll('[data-stock-ids]')){
  slot.hidden=true;slot.replaceChildren();
  if(!ready)continue;
  const ids=JSON.parse(slot.dataset.stockIds);
  for(const id of ids){
   const wanted=basket[id],p=products.find(x=>x.id===id);
   if(!wanted||!p||p.isService)continue;
   const free=remaining(id,{...basket,[id]:0},enquiryStock.products);
   if(free>=wanted)continue;
   const notice=document.createElement('div');
   notice.className=free?'limited':'unavailable';
   const label=document.createElement('strong');
   label.textContent=(ids.length>1||p.moduleSeries?p.name+' – ':'')+(free?'Kun '+free+' av '+wanted+' ledige i valgt periode':'Utleid i valgt periode');
   notice.append(label);
   const picker=slot.parentElement.querySelector('.cart-count-picker');
   if(free&&picker?.dataset.countId===id&&Number(picker.querySelector('input').value)===wanted&&cart[id]===wanted){
    const adjust=document.createElement('button');
    adjust.type='button';adjust.textContent='Endre til '+free+' stk.';
    adjust.onclick=()=>{
     const input=picker.querySelector('input[type="number"]');
     input.value=String(free);input.dispatchEvent(new Event('change',{bubbles:true}));
    };
    notice.append(adjust);
   }
   slot.append(notice);slot.hidden=false;
  }
 }
 let info=root.querySelector('.period-stock-info');
 if(root.querySelector('.period-stock:not([hidden])')){
  if(!info){
   info=document.createElement('div');info.className='period-stock-info';info.setAttribute('role','status');
   root.insertBefore(info,root.querySelector('.cart-more-products'));
   info.textContent='Du kan endre leieperioden eller sende forespørselen som den er. Vi avklarer tilgjengelighet og alternativer i tilbudet.';
  }
 }else info?.remove();
}

let products=[];let livingPackage=null;let offerBaseId='sofa';let offerPackageId='stuepakke';
function html(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function textileUnit(...args){return rentalOptions().textileUnit(...args);}
function decorUnit(...args){return rentalOptions().decorUnit(...args);}
function addonUnit(...args){return rentalOptions().addonUnit(...args);}
function textilePriceLabel(...args){return rentalOptions().textilePriceLabel(...args);}
function periodPrice(...args){return rentalOptions().periodPrice(...args);}
function cardRateGrid(p){
 if(isCatalogPage&&!rentalScopeConfirmed)return '<p class="rental-price-pending">Velg bruk for å se leiepris</p>';
 if(p.rentalPricingMode==='period'&&!p.priceOnRequest)return `<div class="rate-grid"><div><span>Døgn</span><strong aria-hidden="true">&nbsp;</strong></div><div><span>Uke · 7 døgn</span><strong aria-hidden="true">&nbsp;</strong></div><div><span>Måned · 30 døgn</span><strong>${priceMarkup(p.price)}</strong></div></div><p class="rate-caption">Fastpris per påbegynte 30 dager.</p>`;
 if(!isServiceOffering(p)||p.rentalPricingMode!=='fixed')return rateGrid(p);
 const variants=serviceVariants(p,products),options=variants.length?variants:[p];
 return `<div class="rate-grid">${options.map(x=>`<div><span>${html(x.serviceVariant||'Fastpris')}</span><strong>${x.priceOnRequest?'Avklares':priceMarkup(x.price)}</strong></div>`).join('')}</div><p class="rate-caption">Fastpris inkl. mva.${options.every(x=>x.deliveryIncluded)?' · levering, oppsett og henting inkludert.':''}</p>`;
}
function rateGrid(...args){return rentalOptions().rateGrid(...args);}
function packageContents(...args){return rentalOptions().packageContents(...args);}
function packageIncluded(...args){return rentalOptions().packageIncluded(...args);}
function upgradeToPackage(){const pack=products.find(p=>p.id===offerPackageId);if(!pack)return;const base=pack.components.find(c=>c.id===offerBaseId);const baseCount=loosePackageBasket()[offerBaseId]||0;const draft={...cart};draft[offerBaseId]=(draft[offerBaseId]||0)-baseCount;if(!draft[offerBaseId])delete draft[offerBaseId];const capacity=remaining(pack.id,draft,products);const requested=baseCount?Math.ceil(baseCount/(base?.quantity||1)):1;const count=Math.min(requested,capacity);if(!count){toast('Pakken kan ikke tilbys med valgt beholdning. Andre valgte objekter kan bruke samme lager.');return;}const consumed=count*(base?.quantity||1);if(baseCount>consumed)draft[offerBaseId]=(draft[offerBaseId]||0)+baseCount-consumed;draft[pack.id]=(draft[pack.id]||0)+count;cart=normalizeBasket(draft,products);renderCart();renderProducts();if(el('detail').open)closeSurface(el('detail'));addedNotice('Forespørselen er oppdatert med '+pack.name);}

let offerShown=false;
function showPackageOffer(){if(isProductPage)return;if(purpose==='boligsalg'||offerShown||!livingPackage)return;offerShown=true;el('detail').classList.remove('product-mode');el('detail').classList.add('offer-mode');el('detailContent').innerHTML=`<div class="offer-heading"><p class="eyebrow">SOFA LAGT TIL · ET TIPS TIL DEG</p><h2>Oppgrader til <em>${html(livingPackage.name)}?</em></h2></div><div class="offer-body"><figure><img src="assets/hero.jpg" alt="Illustrert inspirasjonsmiljø for Stuepakken"><figcaption>Illustrasjonsbilde · eksempelpakke</figcaption></figure><div><h3>${html(livingPackage.name)}</h3><p>Sofaen du valgte, med sofabord, tekstiler og dekor som passer sammen.</p>${packageContents(livingPackage)}${rateGrid(livingPackage)}<p class="hint">Én pakke per valgt sofa. Sofaen erstattes i forespørselen. Andre enkeltprodukter beholdes som tillegg.</p></div></div><div class="offer-actions"><button class="button button-outline" data-close="detail">Behold kun sofa</button><button class="button dark" data-upgrade>Oppgrader til ${html(livingPackage.name)}</button></div>`;showSurface(el('detail'));el('detail').scrollTop=0;}
document.getElementById('detail').addEventListener('close',()=>el('detail').classList.remove('offer-mode','product-mode'));

const stylistProvider='Stylisttjenesten utføres av jentene fra Konsept Boligstyling AS.';
function stylistProviderNote(...args){return rentalOptions().stylistProviderNote(...args);}
function addonPrice(...args){return rentalOptions().addonPrice(...args);}
function proposalOptions(...args){return rentalOptions().proposalOptions(...args);}
function addonIcon(...args){return rentalOptions().addonIcon(...args);}
function packageOptions(...args){return rentalOptions().packageOptions(...args);}
function decorAddons(p){return ['Bord','Hyller'].includes(p.category)?(p.relatedAddOns||[]).map(id=>products.find(x=>x.id===id&&!x.isPackage)).filter(Boolean):[];}
function productPhotos(p){return [...new Set([p.image,...(p.gallery||[])].filter(Boolean))];}
function illustrationText(p,decor=false){return productIllustrationText(p,products,decor);}
function illustrationBadge(p){return isKiPhoto(p.image)?'<span class="illustration-badge ki-disclosure">'+kiDisclosure+'</span>':(isReadyPackage(p)&&p.isExample||isBedChoice(p)&&p.isPackage||isOakTable(p)||(p.category==='Kunstige blomster'||/^Vase med kunstige blomster/i.test(p.name||''))&&p.isService)?'<span class="illustration-badge">Bildet viser et eksempel</span>':'';}

function setProductPhoto(src,p,owner){
 const main=el('detailContent').querySelector('.product-intro .product-art'),img=main?.querySelector('img');if(!src||!img)return;
 const example=decorAddons(p).find(x=>[x.image,...(x.gallery||[])].includes(src));
 selectDetailPhoto(img,src);img.alt=photoAlt(owner||(productPhotos(p).includes(src)?p:example||p),src);main.dataset.zoom=src;main.setAttribute('aria-label','Se '+img.alt+' i stor størrelse');
 for(const button of el('detailContent').querySelectorAll('[data-product-photo]'))button.setAttribute('aria-pressed',String(button.dataset.productPhoto===src));
 const caption=el('productPhotoCaption'),ki=isKiPhoto(src),text=illustrationText(p,!!example);if(caption){caption.hidden=!text&&!ki;caption.innerHTML=text||ki?'<strong>'+html(ki?kiDisclosure:'Bildet viser et eksempel')+'</strong>'+(text?'<span>'+html(text)+'</span>':''):'';}
}
function syncAddonPhoto(extra,base){if(['Bord','Hyller'].includes(base.category))return;if(!(base.relatedAddOns||[]).length)return;const main=el('detailContent').querySelector('.product-intro .product-art');if(!main)return;const chosen=extra?.id||'';if(main.dataset.addonSelection===chosen)return;main.dataset.addonSelection=chosen;setProductPhoto(extra?.image||base.image,base,extra?.image?extra:base);}

function selectedAddon(){return products.find(p=>p.id===document.querySelector('[name="productAddon"]:checked')?.value);}
function selectedPackageAddons(){const chosen=[...document.querySelectorAll('[name="packageAddon"]:checked,[name="packageAddonWine"]:checked')].map(input=>{const p=products.find(p=>p.id===input.value),count=el('detailContent').querySelector('[data-package-addon-count="'+input.value+'"]');return p?{...p,...(count?{requestedQuantity:Number(count.value)}:{})}:null;}).filter(Boolean);const stylist=products.find(p=>p.id===el('tableStylistOccasion')?.value);if(el('requestTableStylist')?.checked&&isStylingService(stylist))chosen.push(stylist);return chosen;}
function stylingPackageTeaser(p){const idea=(p.relatedAddOns||[]).map(id=>products.find(x=>x.id===id)).find(x=>isStylingService(x)&&stylingTitle(x)==='Bursdag'&&x.image);return `<figure><img src="${html(idea?.image||p.image)}" alt="Eksempel på borddekking med stylist"><figcaption>${kiDisclosure} · dekor og oppsett kan variere</figcaption></figure><div><p class="eyebrow">BORDDEKKING MED STYLIST</p><h2>La en stylist stå for borddekkingen.</h2><p>Vi setter sammen planter, kunstige blomster og dekor med serviset og glassene du velger. Til jul, påske, nyttår, bursdag, bryllup eller en annen anledning.</p><p class="hint">${stylistProvider}</p><p class="hint">Se våre illustrerte forslag, eller fortell oss hva du ønsker. Leie av blomster og dekor, stylist og eventuelt oppsett på stedet avklares og prises i tilbudet.</p><button type="button" class="button dark" data-table-styling="${p.id}">Se forslag til borddekking ↗</button></div>`;}

function stylingTitle(...args){return rentalOptions().stylingTitle(...args);}
function tableStylingOptions(...args){return rentalOptions().tableStylingOptions(...args);}
function captureTableStyling(base,quantity,extras){const chosen=extras.find(isStylingService);if(!chosen)return;el('stylist').checked=true;el('stylingOptions').hidden=false;const notes=document.querySelector('[name="stylingNotes"]'),line=stylingTitle(chosen)+' – '+quantity+(base.isProposal?' personer':' pakker')+' – '+base.name+(el('tableStylistNotes')?.value.trim()?'\nØnsker: '+el('tableStylistNotes').value.trim():'')+'\nØnsker tilbud på planter/kunstige blomster, dekor, stylist og eventuelt oppsett på stedet.';notes.value+=(notes.value?'\n\n':'')+line;}
function syncTableStyling(){const checkbox=el('requestTableStylist'),select=el('tableStylistOccasion');if(!checkbox||!select)return;el('tableStylistFields').hidden=!checkbox.checked;if(checkbox.checked)document.querySelector('.styling-inspiration')?.setAttribute('open','');}

function mountDetailPrices(base){
 const content=el('detailContent'),actions=content.querySelector('.product-actions');
 if(content.querySelector('#selectionPrices'))return;
 if(!actions)return;
 content.querySelector('.business-acquisition [data-business-purchase-summary]')?.remove();
 const section=document.createElement('section');section.id='selectionPrices';section.className='rental-options';section.setAttribute('aria-label','Samlet pris for valget');section.setAttribute('aria-live','polite');actions.before(section);
}
function baseSelectionTotals(...args){return rentalOptions().baseSelectionTotals(...args);}
function rentalSelectionSummary(...args){return rentalOptions().rentalSelectionSummary(...args);}
function renderDetailPrices(base,quantity,extras,valid){
 const target=el('selectionPrices');if(!target)return;
 for(const note of el('detailContent').querySelectorAll('[data-detail-addon-buyout]'))note.hidden=el('businessAcquisition')?.value!=='try';
 for(const note of el('detailContent').querySelectorAll('[data-detail-addon-price]')){const extra=products.find(p=>p.id===note.dataset.detailAddonPrice);if(extra)note.innerHTML=el('businessAcquisition')?.value==='buy'?(acquisitionPurchasePrice(extra)===null?'Kjøp: pris på forespørsel':'Kjøp: '+priceMarkup(acquisitionPurchasePrice(extra))+' per sett · inkl. mva.'):addonPrice(extra);}
 if(!valid){
  target.innerHTML='<p class="hint">Velg gyldig antall for å se samlet pris.</p>';
 }else{
  const days=selectedRentalDays(),quote=detailSelectionPrices(base,quantity,extras,products,days),mode=el('businessAcquisition')?.value;
  const rental=mode==='buy'?'':rentalSelectionSummary(quote,extras,days);
  target.innerHTML=rental+(['try','buy'].includes(mode)?businessPurchaseSummary(base,quantity,extras,false,mode,true):'');
 }
 if(base.category==='Senger'||isBedChoice(base)){
  const content=el('detailContent');
  placeSelectedPrice(target,content.querySelector('[data-product-unit-price]'),content.querySelector('.product-actions'));
 }
}

function refreshPackageSelection(base,quantity,button){
 for(const c of packageAddonChoices(base,products)){const input=el('detailContent').querySelector('[data-package-addon-count="'+c.id+'"]');if(!input)continue;const checkbox=el('detailContent').querySelector('[name="packageAddon"][value="'+c.id+'"]'),max=Math.max(0,Math.min(99,c.quantity*(Number.isInteger(quantity)?quantity:0),remaining(c.id,cart,products)));if(input.dataset.edited!=='yes')input.value=max;else if(Number(input.value)>max)input.value=max;input.max=max;input.disabled=max<1;input.readOnly=!checkbox.checked;checkbox.disabled=max<1;}

 for(const count of document.querySelectorAll('[data-proposal-count]'))count.textContent=quantity*Number(count.dataset.perPerson||1);
 const extras=selectedPackageAddons(),draft=packageSelectionDraft(cart,products,base.id,quantity,extras.map(x=>({id:x.id,...(x.requestedQuantity!==undefined?{quantity:x.requestedQuantity}:{})})));
 if(el('selectionPrices')){
  const needsOccasion=el('requestTableStylist')?.checked&&!el('tableStylistOccasion').value,valid=!!draft&&!needsOccasion;
  el('selectionTotals').innerHTML=valid?baseSelectionTotals(base,quantity):'<p class="hint">'+(needsOccasion?'Velg anledning for borddekkingen.':'Velg et antall innenfor tilgjengelig beholdning for pakken og tilvalgene.')+'</p>';
  renderDetailPrices(base,quantity,Object.fromEntries(extras.map(x=>[x.id,draft?(draft[x.id]||0)-(cart[x.id]||0):0])),valid);
  button.disabled=!valid;button.textContent=el('businessAcquisition')?.value==='buy'?'Legg til kjøpsforespørsel':'Legg til leieforespørsel';
  for(const delta of [-1,1])el('detailContent').querySelector('[data-detail-step="'+delta+'"]').disabled=delta<0?quantity<=(base.isProposal?(base.minimumQuantity||4):1):quantity>=remaining(base.id,cart,products);
  return;
 }
 const total={...base,components:(base.components||[]).map(c=>({...c,quantity:c.quantity*quantity})),price:base.price*quantity,weekPrice:base.weekPrice*quantity,monthPrice:base.monthPrice*quantity,priceOnRequest:base.priceOnRequest};
 for(const extra of extras){if(isServiceOffering(base)||extra.rentalPricingMode==='period')continue;const count=(draft?.[extra.id]||0)-(cart[extra.id]||0);total.price+=extra.price*count;total.weekPrice+=extra.weekPrice*count;total.monthPrice+=extra.monthPrice*count;total.priceOnRequest||=extra.priceOnRequest;}
 el('selectionTotals').innerHTML=draft?`<p class="selection-total-label">${base.isProposal?quantity+' personer':quantity+' × '+html(base.name)}${extras.map(x=>`<br>+ ${draft?(draft[x.id]||0)-(cart[x.id]||0):(x.requestedQuantity??quantity)} × ${html(x.name)}`).join('')}</p>${rateGrid(total)}${isServiceOffering(base)?extras.map(x=>`<p class="hint">${html(x.name)} · ${addonPrice(x)}</p>`).join(''):''}`:'<p class="hint">Velg et antall innenfor tilgjengelig beholdning for pakken og tilvalgene.</p>';
 const purchaseSummary=el('detailContent').querySelector('[data-business-purchase-summary]');if(purchaseSummary)purchaseSummary.outerHTML=businessPurchaseSummary(base,Number.isInteger(quantity)&&quantity>0?quantity:1,Object.fromEntries(extras.map(x=>[x.id,draft?(draft[x.id]||0)-(cart[x.id]||0):0])),false,el('businessAcquisition')?.value);
 const needsOccasion=el('requestTableStylist')?.checked&&!el('tableStylistOccasion').value;if(needsOccasion)el('selectionTotals').innerHTML='<p class="hint">Velg anledning for borddekkingen.</p>';button.disabled=!draft||needsOccasion;button.textContent=el('businessAcquisition')?.value==='buy'?'Legg til kjøpsforespørsel':'Legg til leieforespørsel';
 for(const delta of [-1,1])el('detailContent').querySelector(`[data-detail-step="${delta}"]`).disabled=delta<0?quantity<=(base.isProposal?(base.minimumQuantity||4):1):quantity>=remaining(base.id,cart,products);
}
function refreshSelection(){mountProductRentalPeriod(el('detailContent'),{before:el('detailContent').querySelector('.product-quantity'),isPurchase:()=>el('businessAcquisition')?.value==='buy'});const content=el('detailContent');for(const status of content.querySelectorAll('.rental-status-badge,.rental-status-notice'))status.hidden=el('businessAcquisition')?.value==='buy';const button=content.querySelector('[data-add]'),base=products.find(p=>p.id===button?.dataset.add);if(!base||!el('productQuantity'))return;el('productQuantity').max=remaining(base.id,cart,products);const availabilityHint=content.querySelector('.product-quantity .hint');if(availabilityHint)availabilityHint.textContent=rentalProductAvailabilityHint(base,remaining(base.id,cart,products),{christmas:isChristmasTreePackage(base),custom:isCustomPackage(base),service:isServiceOffering(base)});const quantity=Number(el('productQuantity').value);const purchaseSummary=content.querySelector('[data-business-purchase-summary]');if(purchaseSummary&&!base.relatedAddOns?.length)purchaseSummary.outerHTML=businessPurchaseSummary(base,Number.isInteger(quantity)&&quantity>0?quantity:1,{},false,el('businessAcquisition')?.value);const included=content.querySelector('.package-included');if(included)included.outerHTML=packageIncluded(base,Number.isInteger(quantity)&&quantity>0?quantity:1);if((base.isPackage||isServiceOffering(base))&&base.relatedAddOns?.length){refreshPackageSelection(base,quantity,button);return;}const extra=selectedAddon(),extraQuantity=extra?Number(el('addonQuantity').value):0;syncAddonPhoto(extra,base);let valid=Number.isInteger(quantity)&&quantity>0&&quantity<=remaining(base.id,cart,products);if(el('beddingDetails')){el('beddingDetails').hidden=!extra;el('beddingDuvetGroup').hidden=!extra?.name.toLowerCase().includes('dobbel');if(extra){el('addonQuantity').max=remaining(extra.id,cart,products);valid=valid&&Number.isInteger(extraQuantity)&&extraQuantity>0&&extraQuantity<=remaining(extra.id,cart,products);}}const requirementDraft={...cart,[base.id]:(cart[base.id]||0)+quantity};if(extra)requirementDraft[extra.id]=(requirementDraft[extra.id]||0)+extraQuantity;const requirementError=addonRequirementError(requirementDraft,products);valid=valid&&!requirementError;const fixed=extra?.rentalPricingMode==='period',total={...base,components:(base.components||[]).map(c=>({...c,quantity:c.quantity*quantity})),price:base.price*quantity+(fixed?0:extra?.price||0)*extraQuantity,weekPrice:base.weekPrice*quantity+(fixed?0:extra?.weekPrice||0)*extraQuantity,monthPrice:base.monthPrice*quantity+(fixed?0:extra?.monthPrice||0)*extraQuantity,priceOnRequest:base.priceOnRequest||(!fixed&&extra?.priceOnRequest)};el('selectionTotals').innerHTML=valid?`<p class="selection-total-label">${quantity} × ${html(base.name)}</p>${rateGrid(total)}`:'<p class="hint">'+html(requirementError||'Velg et antall innenfor tilgjengelig beholdning.')+'</p>';if(el('selectionPrices')){el('selectionTotals').innerHTML=valid?baseSelectionTotals(base,quantity):'<p class="hint">'+html(requirementError||'Velg et antall innenfor tilgjengelig beholdning.')+'</p>';renderDetailPrices(base,quantity,extra?{[extra.id]:extraQuantity}:{},valid);}button.disabled=!valid;button.textContent='Legg til leieforespørsel';content.querySelector('[data-detail-step="-1"]').disabled=quantity<=1;content.querySelector('[data-detail-step="1"]').disabled=quantity>=remaining(base.id,cart,products);}
function isOakTable(...args){return rentalOptions().isOakTable(...args);}
function oakTables(...args){return rentalOptions().oakTables(...args);}
function oakTableOptions(...args){return rentalOptions().oakTableOptions(...args);}
function isChristmasTreePackage(...args){return rentalOptions().isChristmasTreePackage(...args);}
function christmasTreePackages(...args){return rentalOptions().christmasTreePackages(...args);}
function christmasTreeOptions(...args){return rentalOptions().christmasTreeOptions(...args);}
function serviceOptions(...args){return rentalOptions().serviceOptions(...args);}
document.addEventListener('change',event=>{if(event.target.id!=='serviceVariant')return;const current=products.find(p=>p.id===el('detailContent').querySelector('[data-add]')?.dataset.add),next=serviceVariants(current,products).find(p=>p.id===event.target.value);if(next)openProduct(next);});
function openProduct(p){if(!p)return;if(!isProductPage){navigateProduct(p.id,'rent',{bruk:purpose,prisbruk:rentalScopeConfirmed?rentalScope:''});return;}selectPageProduct(p,'rent',{bruk:purpose,prisbruk:rentalScopeConfirmed?rentalScope:''});if(!ensureRentalUsage(()=>openProduct(products.find(x=>x.id===p.id)||p)))return;if(isChristmasTreePackage(p)&&remaining(p.id,cart,products)<=0)p=christmasTreePackages().find(x=>remaining(x.id,cart,products)>0)||p;if(p.addonOnly){const base=products.find(x=>x.id===p.requiredProductId)||products.find(x=>x.relatedAddOns?.includes(p.id));if(base)openProduct(base);return;}el('detail').classList.remove('offer-mode');el('detail').classList.add('product-mode');el('detailContent').innerHTML=`<div class="product-scroll"><div class="product-intro">${p.image?`<button type="button" class="product-art image-zoom"${detailFrame(p)} data-zoom="${html(p.image)}" aria-label="Se ${html(productTitle(p))} i stor størrelse">${detailImageMarkup(art(p))}${rentalStatusBadge(isRentedOut(p))}<span class="zoom-affordance" aria-hidden="true">${zoomIcon()}</span></button>`:`<div class="product-art">${detailImageMarkup(art(p))}${rentalStatusBadge(isRentedOut(p))}</div>`}${productSummary(p,products,{confirmed:rentalScopeConfirmed,purpose,category:filter,stockProduct:catalogProducts.find(item=>item.id===p.id)})}</div>${productGallery(p)}<p id="productPhotoCaption" class="illustration-note" hidden></p>${p.image?'<p class="hint product-image-hint">Trykk på hovedbildet eller forstørrelsessymbolet for å se bildet større.</p>':''}${rentalOptions().productOptions(p)}</div>`;setProductPhoto(p.image,p);mountDetailPrices(p);mountProductRentalPeriod(el('detailContent'),{before:el('detailContent').querySelector('.product-quantity'),isPurchase:()=>el('businessAcquisition')?.value==='buy'});refreshSelection();showSurface(el('detail'));el('detail').scrollTop=0;}
function zoomIcon(){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5.5 5.5M10 6.5v7M6.5 10h7"/></svg>';}
function productGallery(p){const photos=productPhotos(p);return photos.length>1?`<div class="product-gallery" role="group" aria-label="Produktbilder">${photos.map((src,i)=>`<div class="gallery-item"><button type="button" data-product-photo="${html(src)}" aria-label="Vis bilde ${i+1}: ${html(photoAlt(p,src))}" aria-pressed="${i===0}"><img src="${html(src)}" ${responsiveImageAttributes(src,'68px')} alt="${html(photoAlt(p,src))}" loading="lazy" decoding="async"></button></div>`).join('')}</div>`:'';}
function catalogueArt(p){return sofaCardArt(p)||art(p.category==='Utemøbler'?p:{...p,builderImage:''});}
function art(p){if(p.moduleSeries&&p.builderImage){const [x,y,right,bottom]=p.builderCrop||[0,0,100,100];return `<svg viewBox="${x} ${y} ${right-x} ${bottom-y}" role="img" aria-label="${html(productTitle(p))}"><image href="${html(p.builderImage)}" width="100" height="100" preserveAspectRatio="none"/></svg>`;}if(p.image)return `<img class="package-photo" src="${html(p.image)}" ${responsiveImageAttributes(p.image)} alt="${html(photoAlt(p,p.image))}" loading="lazy" decoding="async">`;if(isServiceOffering(p)||p.placeholderIcon&&p.placeholderIcon!=='auto'||/juletre|klart til jul|julepynt|tekstilpakke|dekorpakke/i.test(p.name||''))return productPlaceholder(p);if(p.isPackage)return '<span class="generic-art">Møbelpakke</span>';if(p.type==='generic')return `<svg viewBox="0 0 360 300" role="img" aria-label="${html(productTitle(p))}"><rect x="110" y="100" width="140" height="110" rx="24" fill="${p.color}"/></svg>`;const shapes={bar:`<ellipse cx="180" cy="103" rx="87" ry="22" fill="${p.color}"/><path d="M174 119h12v116h-12z" fill="#31352f"/><ellipse cx="180" cy="240" rx="55" ry="12" fill="#3e413b"/><ellipse cx="180" cy="99" rx="87" ry="20" fill="#565950"/>`,sofa:`<path d="M63 135q0-27 27-27h180q27 0 27 27v73H63Z" fill="#b8b09e"/><rect x="76" y="113" width="101" height="78" rx="20" fill="${p.color}"/><rect x="183" y="113" width="101" height="78" rx="20" fill="${p.color}"/><rect x="67" y="177" width="223" height="44" rx="17" fill="#e1d9c9"/><rect x="51" y="157" width="34" height="69" rx="15" fill="${p.color}"/><rect x="277" y="157" width="34" height="69" rx="15" fill="${p.color}"/><path d="M76 225v15m208-15v15" stroke="#6e5b48" stroke-width="9"/>`,chair:`<path d="M113 221l-13 25m139-25 13 25" stroke="#60503c" stroke-width="10"/><rect x="116" y="88" width="122" height="128" rx="38" fill="#626d50"/><rect x="127" y="91" width="99" height="103" rx="30" fill="${p.color}"/><rect x="108" y="174" width="137" height="52" rx="23" fill="#86906e"/><rect x="95" y="146" width="31" height="80" rx="15" fill="${p.color}"/><rect x="229" y="146" width="31" height="80" rx="15" fill="${p.color}"/>`,coffee:`<path d="M111 190l-10 53h13l17-53m103 0 15 53h13l-9-53" fill="#614a37"/><ellipse cx="180" cy="184" rx="106" ry="33" fill="#654b37"/><ellipse cx="180" cy="177" rx="106" ry="31" fill="${p.color}"/><path d="M98 172q79-20 161 1m-153 10q76-19 144 1" fill="none" stroke="#97765a" opacity=".5"/>`,vase:`<path d="M164 137c-30 14-45 37-44 64 1 27 19 39 60 39s59-12 60-39c1-27-14-50-44-64v-31h-32Z" fill="${p.color}"/><ellipse cx="180" cy="107" rx="16" ry="5" fill="#8f7b61"/><path d="M178 108q-11-40 2-74m3 65q20-39 45-51m-48 29q-24-23-41-32" stroke="#6c7354" fill="none" stroke-width="3"/><g fill="#818b68"><ellipse cx="167" cy="45" rx="8" ry="18" transform="rotate(-35 167 45)"/><ellipse cx="192" cy="56" rx="8" ry="16" transform="rotate(35 192 56)"/><ellipse cx="220" cy="50" rx="8" ry="17" transform="rotate(55 220 50)"/><ellipse cx="146" cy="49" rx="8" ry="17" transform="rotate(-50 146 49)"/></g>`,stool:`<path d="M145 151l-17 95m83-95 18 95m-94-32h88m-70-62 5 94m43-94-5 94" fill="none" stroke="#343831" stroke-width="7"/><ellipse cx="180" cy="147" rx="58" ry="17" fill="#92744f"/><ellipse cx="180" cy="141" rx="58" ry="16" fill="${p.color}"/>`};return `<svg viewBox="0 0 360 300" role="img" aria-label="Illustrasjon: ${html(productTitle(p))}"><defs><radialGradient id="s-${p.id}"><stop stop-color="#aaa995" stop-opacity=".28"/><stop offset="1" stop-color="#aaa995" stop-opacity="0"/></radialGradient></defs><ellipse cx="180" cy="252" rx="128" ry="22" fill="url(#s-${p.id})"/>${shapes[p.type]}</svg>`;}
let businessChoices={};try{businessChoices=JSON.parse(localStorage.getItem('konsept-business-choices-v1')||'{}')||{};}catch{}
function rentalBasket(){return splitAcquisitionBasket(cart,businessChoices,products,cartLinks,packageGroups).rental;}
function purchaseBasket(){return splitAcquisitionBasket(cart,businessChoices,products,cartLinks,packageGroups).purchase;}
function needsRentalDates(){return Object.keys(rentalBasket()).length>0||customRequest.active||!Object.keys(cart).length;}
function acquisitionSelect(...args){return rentalOptions().acquisitionSelect(...args);}
function businessPurchaseSummary(...args){return rentalOptions().businessPurchaseSummary(...args);}
function businessAcquisitionOptions(...args){return rentalOptions().businessAcquisitionOptions(...args);}
function captureBusinessChoice(p){const select=el('businessAcquisition');if(!select||!businessPackageIds.has(p.id))return true;const mode=acquisitionMode(select.value);if(cart[p.id]&&(businessChoices[p.id]||'rent')!==mode){businessChoices[p.id]=businessChoices[p.id]||'rent';renderCart();toast('Pakken ligger allerede i forespørselen. Endre leie eller kjøp der før du legger til flere.');return false;}businessChoices[p.id]=mode;return true;}
function businessCartChoice(p){return businessPackageIds.has(p.id)&&businessChoices[p.id]?`<label class="business-cart-choice">Leie eller kjøpe?${acquisitionSelect(businessChoices[p.id],'data-business-mode="'+p.id+'" aria-label="Leie eller kjøp for '+html(p.name)+'"')}</label><p class="hint">${businessChoices[p.id]==='buy'?'Kjøpspris, hvilke varer som kan selges, tilstand og levering avklares i tilbudet.':businessChoices[p.id]==='try'?'Valgfritt kjøp etter leieperioden. Valgte tekstil- og dekorpakker følger med ved kjøp. Gi beskjed minst 2 dager før avtalt returdato.':'Leiepris og tilgjengelighet bekreftes i tilbudet.'}</p>`:'';}
let cartLinks={};try{const saved=JSON.parse(localStorage.getItem('konsept-cart-links-v1')||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))cartLinks=saved;}catch{}
let enquiryCompleted=false;
let editedCustom=false,customRequest={active:false,text:''};try{const saved=JSON.parse(sessionStorage.getItem('konsept-custom-request-v1')||'null');if(saved&&saved.active===true&&typeof saved.text==='string'){editedCustom=!!enquiryFlow.restoredField('customRequest');customRequest={active:true,text:editedCustom?document.getElementById('customRequestText').value:saved.preset===true?saved.text.slice(0,3000):''};}}catch{}
if(customRequest.text.trim()==='Jeg ønsker et forslag til julepynt tilpasset våre lokaler.')customRequest.text='';
function saveCustomRequest(){try{sessionStorage.setItem('konsept-custom-request-v1',JSON.stringify({active:customRequest.active,preset:!editedCustom,text:editedCustom?'':customRequest.text}));}catch{}}
let cart={};try{const saved=JSON.parse(localStorage.getItem('konsept-cart-v1')||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))cart=saved;}catch{}
let packageGroups=[];try{packageGroups=JSON.parse(localStorage.getItem('konsept-package-groups-v1')||'[]');}catch{}
let sofaSetups=[],savedSofas=null;try{const saved=JSON.parse(localStorage.getItem('konsept-sofas-v1')||'null');if(Array.isArray(saved))savedSofas=saved.filter(s=>s&&typeof s.id==='string'&&typeof s.series==='string'&&s.selection&&typeof s.selection==='object'&&!Array.isArray(s.selection)&&Object.values(s.selection).every(q=>Number.isInteger(q)&&q>0&&q<=99)).slice(0,50);}catch{}
let filter='Alle',tableFilter='',refinement=readRefinement(new URL(location.href).searchParams);const el=id=>document.getElementById(id);const money=n=>new Intl.NumberFormat('nb-NO').format(n)+'\u00a0kr';
function moduleGroups(){return [...new Set(products.filter(p=>p.moduleSeries&&!p.isPackage).map(p=>p.moduleSeries))];}
function catalogLink(category='Alle',area=purpose){const params=new URLSearchParams({bruk:validPurpose(area)});if(category!=='Alle')params.set('kategori',category);return '/utvalg.html?'+params+'#utvalg';}
function renderOccasionLanding(){if(!isOccasionPage)return;const view=occasionLandingView(location.href,getSiteSettings(),catalogProducts),host=el('occasionLanding');host.classList.toggle('messe-page-landing',view.messe);if(!host.dataset.firstPaint){host.innerHTML=view.html;}if(!host.dataset.firstPaint)document.title=view.title+' | Konseptuell';const action=host.querySelector('[data-occasion-custom]');if(action)action.onclick=event=>{event.preventDefault();openCustomRequest();};}
function renderRentalHome(){const product=id=>products.find(p=>p.id===id&&p.active),home=getSiteSettings().home;const cards=homeOccasionCards(products,getSiteSettings());const cardTemplate=document.createElement('template');cardTemplate.innerHTML=cards;if(el('homeUseCases').innerHTML!==cardTemplate.innerHTML)el('homeUseCases').replaceChildren(cardTemplate.content);setInitialMarkup(el('homeProducts'),homeProductCards(products,getSiteSettings(),p=>homeRateGrid(p,{confirmed:rentalScopeConfirmed,days:selectedRentalDays(),products})));}
function syncCatalogCategories(){const group=document.querySelector('[data-filter]')?.parentElement;if(!group)return;const template=document.createElement('template');template.innerHTML=catalogFilters(products,getSiteSettings(),filter,purpose,el('search').value,refinement);if(group.innerHTML!==template.innerHTML){const focused=group.contains(document.activeElement)?document.activeElement.dataset.filter:null;group.replaceChildren(template.content);if(focused!==null)[...group.querySelectorAll('[data-filter]')].find(b=>b.dataset.filter===focused)?.focus({preventScroll:true});}}

function renderHome(){if(isEnquiryPage||isProductPage||isCatalogPage||isOccasionPage)return;renderRentalHome();for(const link of document.querySelectorAll('.home-catalog-link'))link.href=catalogLink(link.dataset.category||'Alle',link.dataset.area||purpose);const picks=getSiteSettings().home.packages.map(id=>products.find(p=>p.id===id&&p.active)).filter(Boolean);el('homePackages').innerHTML=picks.map(p=>`<article><button type="button" class="home-package-photo" data-detail="${html(p.id)}" aria-label="Se detaljer om ${html(productTitle(p))}"><img src="${html(p.image)}" ${responsiveImageAttributes(p.image,'(max-width:640px) 50vw, (max-width:1000px) 33vw, 25vw')} alt="${html(photoAlt(p,p.image))}" loading="lazy" decoding="async"><span class="home-example">${isKiPhoto(p.image)?kiDisclosure:'Bildet viser et eksempel'}</span></button><div class="home-package-copy"><h3>${html(productTitle(p))}</h3>${['left','right','end'].includes(p.moduleRole)?`<p class="module-end-note">${p.moduleRole==='end'?'Universell ende · maks to per sofa':p.moduleRole==='left'?'Venstre ende · maks én per sofa':'Høyre ende · maks én per sofa'}</p>`:''}<p>${html(p.material)}</p>${rateGrid(p)}<button type="button" class="text-button" data-detail="${html(p.id)}">Se pakken og tilpass ↗</button></div></article>`).join('')||'<p>Vi hjelper deg å sette sammen en løsning. Fortell oss hva du trenger.</p>';const season=homeSeasonContent(products,getSiteSettings().home);el('homeSeason').hidden=!season;setInitialMarkup(el('homeSeason'),season);}
function isCustomPackage(...args){return rentalOptions().isCustomPackage(...args);}
function productTitle(...args){return rentalOptions().productTitle(...args);}
function isReadyPackage(...args){return rentalOptions().isReadyPackage(...args);}
function isBedChoice(...args){return rentalOptions().isBedChoice(...args);}
function catalogCardMembers(p,list){const variants=rentalVariants(p,list);const peers=isServiceOffering(p)?serviceVariants(p,products):isOakTable(p)?oakTables():isChristmasTreePackage(p)?christmasTreePackages():groupedRentalCards(variants).length===1?variants:[];return [p,...peers.filter(x=>x.id!==p.id&&matchesPurpose(x,purpose))];}
function rentalQuickState(id,card){
 const p=products.find(x=>x.id===id);
 if(!p||p.addonOnly||card.querySelector('.rental-status-badge'))return null;
 const quantity=cart[id]||0;
 const choose=p.moduleSeries||p.isPackage||p.isProposal||isServiceOffering(p)||isWall(p)||isTablewareRental(p,products)||p.category==='Senger'||isBedChoice(p)||isOakTable(p)||isChristmasTreePackage(p)||needsColourChoice(rentalVariants(p,products))||businessPackageIds.has(id)||cartLinks[id]||p.priceOnRequest;
 if(choose)return {choose:true,quantity:0};
 const full=remaining(id,cart,products)<=0;
 return full&&!quantity?null:{quantity,full};
}
function changeRentalQuick(id,delta){
 if(delta>0&&!ensureRentalUsage(()=>changeRentalQuick(id,delta)))return;
 const p=products.find(x=>x.id===id);
 if(!p||!matchesPurpose(p,purpose)||delta>0&&remaining(id,cart,products)<=0)return;
 const quantity=(cart[id]||0)+delta;
 if(quantity<0)return;
 if(delta<0&&reduceLinkedExtra(id,(loosePackageBasket()[id]||0)+delta)){renderCart();renderProducts();return;}
 const next=cartChange(cart,products,id,quantity);
 if(!next){toast('Kontroller tilvalgene i leieforespørselen.');return;}
 cart=next;renderCart();renderProducts();
 if(delta>0&&cart[id]===quantity)confirmQuick(el('products'),id);
}
function renderProducts(){if(isEnquiryPage)return;if(!catalogLoaded)return;if(isCatalogPage&&el('catalogIntro'))el('catalogIntro').innerHTML=catalogIntroHtml(purpose,filter);renderHome();renderOccasionLanding();el('utvalg').querySelector('.section-head h1,.section-head h2').innerHTML='<span class=desktop-catalog-title>'+html(el('search').value.trim()?'Søkeresultater':filter==='Dekor'?decorHeading:filter==='Pakker'?'Loungepakker og ferdige møbelpakker':!['Alle','Enkeltprodukter'].includes(filter)?categoryLabel(filter)+' til leie':purpose==='boligsalg'?'Møbelleie ved boligsalg':'Møbler til leie')+'</span><span class=mobile-catalog-title>'+html(el('search').value.trim()?'Søkeresultater':filter==='Dekor'?decorHeading:filter==='Pakker'?'Loungepakker og ferdige møbelpakker':!['Alle','Enkeltprodukter'].includes(filter)?categoryLabel(filter)+' til leie':purpose==='boligsalg'?'Møbelleie ved boligsalg':'Møbler til leie')+'</span>';const view=rentalCatalogView({products,settings:{...getSiteSettings(),catalogOrder:catalogManualOrder},purpose,filter,tableFilter,query:el('search').value,cart,days:selectedRentalDays(),rentalScopeConfirmed,rentalScope,businessChoices,refinement});const {scoped,types,list,groups,wallVisible,cards,orderedCards,tailHtml}=view;syncCatalogCategories();syncMobileCatalog();tableFilter=view.tableFilter;el('rentalTableTypes').hidden=!types.length;el('rentalTableTypes').innerHTML=subcategoryButtons(types,el('search').value.trim()?null:tableFilter,filter,rentalSubcategoryCounts(products,getSiteSettings(),purpose,filter,el('search').value,types,refinement));if(isCatalogPage)mountCatalogRefinements(el('mobileCatalogResults'),{state:refinement,products:scoped.filter(p=>!p.addonOnly),confirmed:rentalScopeConfirmed},state=>{refinement=state;writePurpose();});const query=el('search').value.toLocaleLowerCase('nb-NO');const housingPackages=purpose==='boligsalg'&&filter==='Pakker';el('housingStyling').hidden=!housingPackages;document.querySelector('.catalog-request:not(#housingStyling)').hidden=true;const decorOffering=!query.trim()&&filter==='Dekor';el('empty').hidden=decorOffering||housingPackages||list.length+groups.length+(wallVisible?1:0)>0;el('empty').querySelector('h3').textContent='Fant du ikke det du trenger?';el('empty').querySelector('p').textContent='Prøv færre filtre, eller fortell oss hva du ser etter. Vi hjelper deg å finne en løsning.';if(el('packagesComingSoon'))el('packagesComingSoon').hidden=products.some(isReadyPackage);mountCatalogPagination(el('products'),{items:orderedCards,onVisible:isCatalogPage?batch=>syncCatalogSchema(false,filter,purpose,batch.map(card=>card.product),products):undefined,key:JSON.stringify(['rent',location.pathname,purpose,filter,tableFilter,query,refinement.color,refinement.sort,refinement.period]),renderItem:renderCatalogCard,preserveInitialCards:true,preserveKey:location.pathname+location.search+location.hash,initialPageSize:tailHtml?(compactCatalog.matches&&filter==='Pakker'?22:23):24,countAlignment:compactCatalog.matches?2:wideCatalog.matches?4:3,tailHtml});if(isCatalogPage)mountQuick(el('products'),rentalQuickState,changeRentalQuick);if(el('mobileCatalogResults'))el('mobileCatalogResults').textContent=decorOffering?'':view.mobileCount;el('purposeResults').textContent=decorOffering?'':view.desktopCount;const feature=document.querySelector('.package-feature');const featuredPackage=products.find(isReadyPackage);feature.hidden=!featuredPackage||!matchesPurpose(featuredPackage,purpose);const stylingBase=scoped.find(p=>p.active&&p.isProposal&&(p.relatedAddOns||[]).some(id=>isStylingService(products.find(x=>x.id===id))));for(const [id,visible] of [['packageStylistTeaser',!!stylingBase],['catalogStylistTeaser',!!stylingBase&&filter==='Pakker'&&purpose!=='messe'&&!query]]){const teaser=el(id);teaser.hidden=!visible;teaser.innerHTML=visible?stylingPackageTeaser(stylingBase):'';}}
let moduleSeries='',moduleSelection={},moduleSelectionEdited=false,moduleTextile=false,editingSofaId='';
function outdoorSeries(series){return products.some(p=>p.moduleSeries===series&&p.category==='Utemøbler');}
function setupLabel(s,i){return (outdoorSeries(s.series)?'Lounge ':'Sofa ')+(i+1);}
function builderPresets(){if(builderConfig().modules.some(p=>requiredModuleQuantity(p)>0))return [{label:'Grunnsofa – 2 ender',ends:2,middle:0},{label:'2 ender + 1 midt',ends:2,middle:1},{label:'2 ender + 2 midt',ends:2,middle:2}];return builderConfig().modules.every(p=>p.moduleRole==='middle')?[{label:'1 modul',ends:0,middle:1},{label:'2 moduler',ends:0,middle:2},{label:'3 moduler',ends:0,middle:3}]:[{label:'2 ender',ends:2,middle:0},{label:'2 ender + 1 midt',ends:2,middle:1},{label:'2 midt',ends:0,middle:2}];}
function builderBase(){return withoutSofas(cart,sofaSetups.filter(s=>s.id===editingSofaId));}
function builderConfig(selection=moduleSelection){return sofaConfiguration({series:moduleSeries,selection,textileId:''},builderBase(),products);}

function moduleTextileProduct(){return products.find(p=>p.isService&&products.some(m=>m.moduleSeries===moduleSeries&&m.relatedAddOns?.includes(p.id)));}

function openModuleBuilder(series,setupId=''){const representative=products.find(p=>p.moduleSeries===series),current=products.find(p=>p.id===new URL(location.href).searchParams.get('produkt'));if(!representative)return;if(!isProductPage||current?.moduleSeries!==series){navigateProduct(representative.id,'rent',{bruk:purpose,prisbruk:rentalScopeConfirmed?rentalScope:'',oppsett:setupId});return;}selectPageProduct(representative,'rent',{bruk:purpose,prisbruk:rentalScopeConfirmed?rentalScope:'',oppsett:setupId});if(!ensureRentalUsage(()=>openModuleBuilder(series,setupId)))return;moduleSeries=series;const initial=rentalModuleInitialState(series,products,{cart,setups:sofaSetups,editingId:setupId});editingSofaId=initial.editingId;const saved=sofaSetups.find(s=>s.id===editingSofaId);moduleTextile=initial.textile;moduleSelection=initial.selection;moduleSelectionEdited=false;const number=saved?sofaSetups.indexOf(saved)+1:sofaSetups.length+1;el('modules').querySelector('.module-heading .eyebrow').textContent=outdoorSeries(series)?'UTEMODULER · DITT OPPSETT':'MODULSOFA · DITT OPPSETT';el('moduleTitle').textContent=(saved?'Endre ':'Bygg ')+(outdoorSeries(series)?'lounge ':'sofa ')+number;renderModuleBuilder();if(el('cart').open)el('cart').close();selectPageProduct(representative,'rent',{bruk:purpose,prisbruk:rentalScopeConfirmed?rentalScope:'',oppsett:editingSofaId});showSurface(el('modules'),series);el('modules').querySelector('.module-scroll').scrollTop=0;}
function moduleBasePricing(config){
 const components=Object.entries(moduleSelection).filter(([,quantity])=>quantity>0).map(([id,quantity])=>({id,quantity})),base={...config,isPackage:true,rentalPricingMode:'components',components};
 return rateGrid(base,{showPeriod:false});
}
function moduleSelectionPricing(config,textile){
 const days=selectedRentalDays(),extras=textile?{[textile.id]:1}:{},selection={...moduleSelection,...extras};
 const quote={hasExtras:!!textile,hasPeriodExtras:textile?.rentalPricingMode==='period',selectedTotal:days?packageGroupPeriodTotal({custom:true,selection},products,days):null};
 return rentalSelectionSummary(quote,extras,days);
}
function moduleTextileChoices(textile,config){
 if(!textile)return '';
 const available=remaining(textile.id,config.base,products)>0;
 return `<fieldset class="rental-options"><legend>2. Ønsker du tekstilpakke til sofaen?</legend><p class="hint">Valgfritt tillegg. Prisen kommer i tillegg til sofaen.</p><div class="addon-choices"><label class="addon-choice"><input type="radio" name="moduleTextileChoice" value="" ${moduleTextile?'':'checked'}><span><strong>Nei takk</strong><small>Kun sofaen</small></span></label><label class="addon-choice"><input type="radio" name="moduleTextileChoice" value="${html(textile.id)}" ${moduleTextile?'checked':''} ${available?'':'disabled'}>${addonIcon(textile)}<span><strong>${html(textile.name)}</strong><small>${addonPrice(textile)}</small><small>${html(textile.description)}</small></span></label></div><p class="hint">Én tekstilpakke gjelder hele sofaoppsettet, uansett antall moduler.</p></fieldset>`;
}
function renderModuleBuilder(){
 mountProductRentalPeriod(el('modulePresets').parentElement,{before:el('modulePresets')});
 const view=rentalModuleView(rentalOptionsContext(),{series:moduleSeries,selection:moduleSelection,selectionEdited:moduleSelectionEdited,textile:moduleTextile,editingId:editingSofaId,base:builderBase()});
 el('modulePresets').nextElementSibling.textContent=view.guidance;
 el('modulePreview').innerHTML=view.preview;
 el('modulePresets').innerHTML=view.presets;el('moduleReferences').innerHTML=view.references;el('moduleChoices').innerHTML=view.choices;
 let basePrices=el('moduleBasePrices');if(!basePrices){basePrices=document.createElement('div');basePrices.id='moduleBasePrices';basePrices.setAttribute('aria-live','polite');el('moduleTextileOptions').before(basePrices);}
 basePrices.innerHTML=view.basePrices;el('moduleTextileOptions').innerHTML=view.textileChoices;
 el('moduleSummary').className='rental-options';el('moduleSummary').setAttribute('aria-label','Samlet pris for valget');el('moduleSummary').innerHTML=view.summary;
 placeSelectedPrice(el('moduleSummary'),basePrices,el('modules').querySelector('.module-actions'));
 el('saveModules').disabled=!view.config.valid;el('saveModules').textContent=view.saveLabel;
}
document.addEventListener('click',e=>{const build=e.target.closest('[data-build]');if(build){openModuleBuilder(build.dataset.build);return;}const change=e.target.closest('[data-module-change]');if(change){const id=change.dataset.moduleChange,config=builderConfig();const next=(moduleSelection[id]||0)+Number(change.dataset.moduleDelta);if(next>=requiredModuleQuantity(config.modules.find(p=>p.id===id))&&next<=remaining(id,config.base,products)&&next<=moduleQuantityLimit(config.modules,moduleSelection,config.modules.find(p=>p.id===id))){moduleSelection[id]=next;moduleSelectionEdited=true;renderModuleBuilder();}return;}const preset=e.target.closest('[data-module-preset]');if(preset){const choice=builderPresets()[Number(preset.dataset.modulePreset)],config=builderConfig({});const selection=choice&&modulePreset(config.modules,choice.ends,choice.middle);if(selection&&builderConfig(selection).valid){moduleSelection=selection;renderModuleBuilder();}}});
el('saveModules').addEventListener('click',()=>{const textile=moduleTextileProduct(),candidate={id:editingSofaId||crypto.randomUUID(),series:moduleSeries,selection:Object.fromEntries(Object.entries(moduleSelection).filter(([,q])=>q>0)),textileId:moduleTextile?textile?.id||'':''};const next=saveSofa(sofaSetups,cart,products,candidate,editingSofaId);if(!next){toast('Oppsettet kan ikke legges til. Andre oppsett og produkter bruker samme beholdning.');return;}sofaSetups=next.setups;cart=next.cart;renderProducts();renderCart();closeSurface(el('modules'));if(isProductPage)renderModuleBuilder();addedNotice(editingSofaId?'Oppsettet er oppdatert':'Oppsettet er lagt til. Du kan legge til flere.',!!editingSofaId);});
function setupText(s){return products.filter(p=>s.selection[p.id]).map(p=>`${s.selection[p.id]} × ${p.name}`).join(' · ');}
function cartRateMarkup(daily,weekly,monthly){
 const day=priceMarkup(daily)+' / døgn',week=priceMarkup(weekly)+' / uke',month=priceMarkup(monthly)+' / måned';
 if(!isEnquiryPage)return day+' · '+week+' · '+month;
 return '<span class="enquiry-cart-daily">'+day+'</span><span class="enquiry-cart-rate">'+week+'</span> · <span class="enquiry-cart-rate">'+month+'</span>';
}
function cartThumbnail(product){return enquiryThumbnails(renderCartThumbnail(product),isEnquiryPage);}
function basketPeriodAmount(selection,days){
 if(!days)return null;
 let amount=0;
 for(const [id,quantity] of Object.entries(selection)){
  const product=products.find(item=>item.id===id);
  const plan=product&&!product.priceOnRequest?ratePlan(product,days,products):null;
  if(!plan)return null;
  amount+=plan.total*quantity;
 }
 return amount;
}
function periodSummary(days,amount,detail=''){
 const value=Number.isFinite(amount)?priceMarkup(amount):days?'Pris på forespørsel':'Velg leieperiode';
 return `<div class="cart-line-sum"><span>Leiesum${days?' for '+days+' døgn':''}</span><strong>${value}</strong>${days&&detail?'<small>'+html(detail)+'</small>':''}</div>`;
}
function additionalLineSummary(product,quantity,sofaId){
 if(!isEnquiryPage||businessChoices[product.id]==='buy')return '';
 const days=selectedRentalDays(),periods=Math.ceil(days/30);
 const basis=sofaId?'1 sofa':quantity+' stk.';
 const detail=product.rentalPricingMode==='period'?basis+' · '+periods+(periods===1?' påbegynt 30-dagersperiode':' påbegynte 30-dagersperioder'):basis;
 return periodSummary(days,basketPeriodAmount({[product.id]:quantity},days),detail);
}
function enquiryProductName(p,name,setup=''){
 const text=html(name);
 if(!isEnquiryPage||!p?.id||p.addonOnly||p.active===false||p.rentalEnabled===false||p.deletedAt)return text;
 const href=productLink(p.id,'rent',{returnTo:'/foresporsel.html',bruk:purpose,prisbruk:rentalScopeConfirmed?rentalScope:'',oppsett:setup});
 return `<a data-enquiry-product href="${html(href)}" style="color:inherit;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px">${text}</a>`;
}
function sofaCards(){const days=isEnquiryPage?selectedRentalDays():null;return sofaSetups.map((s,i)=>{const c=sofaConfiguration({...s,textileId:''},{},products),textile=s.textileId?products.find(p=>p.id===s.textileId):null;const row=enquiryThumbnails(sofaCartRow({setup:s,index:i,renderName:name=>enquiryProductName(products.find(p=>p.moduleSeries===s.series),name,s.id),modules:c.modules,count:c.count,width:c.width,widthKnown:c.widthKnown,periodSummary:isEnquiryPage?periodSummary(days,basketPeriodAmount(s.selection,days),'1 sofa · '+c.count+' moduler')+stockSlot(Object.keys(s.selection).filter(id=>s.selection[id])):'',priceHtml:c.priceOnRequest?'Pris på forespørsel':cartRateMarkup(c.price,c.weekPrice,c.monthPrice)}),isEnquiryPage);return textile?`<div class="cart-product-group has-addons">${row}${cartItem(textile,s,{[textile.id]:1},s.id)}</div>`:row;}).join('');}

document.addEventListener('click',e=>{const button=e.target.closest('[data-sofa-textile-remove]');if(!button)return;const setup=sofaSetups.find(s=>s.id===button.dataset.sofaTextileRemove);if(!setup)return;const next=saveSofa(sofaSetups,cart,products,{...setup,textileId:''},setup.id);if(!next)return;sofaSetups=next.setups;cart=next.cart;renderProducts();renderCart();});
document.addEventListener('click',e=>{const edit=e.target.closest('[data-sofa-edit]'),copy=e.target.closest('[data-sofa-copy]'),remove=e.target.closest('[data-sofa-remove]');const id=edit?.dataset.sofaEdit||copy?.dataset.sofaCopy||remove?.dataset.sofaRemove;if(!id)return;const setup=sofaSetups.find(s=>s.id===id);if(!setup)return;if(edit){openModuleBuilder(setup.series,id);return;}if(copy){const next=saveSofa(sofaSetups,cart,products,{...setup,id:crypto.randomUUID(),selection:{...setup.selection}});if(!next){toast('Kan ikke duplisere: det er ikke nok ledige moduler.');return;}sofaSetups=next.setups;cart=next.cart;}else{cart=withoutSofas(cart,[setup]);sofaSetups=sofaSetups.filter(s=>s.id!==id);}renderProducts();renderCart();if(copy)showQuickNotice(false);});


function loosePackageBasket(){return packageCartView(withoutSofas(cart,sofaSetups),products,packageGroups,cartLinks).loose;}
function protectPackageDraft(draft,basket){if(!draft)return null;const free=loosePackageBasket();for(const [id,q] of Object.entries(basket)){const reserved=q-(free[id]||0);if(reserved>0&&!products.find(p=>p.id===id)?.isPackage)draft[id]=Math.max(draft[id]||0,reserved);}return validPackageBasket(draft,products)?draft:null;}
function selectionDraft(basket,...args){return protectPackageDraft(baseSelectionDraft(basket,...args),basket);}
function packageSelectionDraft(basket,...args){return protectPackageDraft(basePackageSelectionDraft(basket,...args),basket);}
function packageExportLines(){return packageCartView(withoutSofas(cart,sofaSetups),products,packageGroups,cartLinks).groups.flatMap(g=>[`${g.custom?'Tilpasset fra ':''}${g.name} – ${g.quantity} ${g.custom?'opprinnelige pakker':'pakker'}${businessChoices[g.packageId]?' · '+acquisitionLabels[businessChoices[g.packageId]]:''}`,...Object.entries(g.selection).map(([id,q])=>`  ${q} × ${products.find(p=>p.id===id)?.name||'Produkt'} (tilhører pakken)`),...Object.entries(g.extras||{}).map(([id,q])=>`  ${q} × ${products.find(p=>p.id===id)?.name||'Tilvalg'} (tilvalg til pakken)`),...(g.acquisition==='try'?['  Leie med kjøpsmulighet ønskes. Kjøpspris for tilpasset innhold avklares i tilbudet.']:[]),...(g.custom?[g.product.packageCustomPricing==='quote'?'  Pris for tilpasset innhold avklares i tilbudet.':'  Tilpasset innhold prises som enkeltprodukter. Eventuell pakkerabatt gjelder ikke.']:[])]);}
function packageRentalPrices(group,rates,days,period){
 if(rates.priceOnRequest||group.custom&&group.product?.packageCustomPricing==='quote')return '<p>Pris på forespørsel</p>';
 if(group.product.rentalPricingMode==='fixed'&&!group.custom)return periodPrice({...group.product,price:group.product.price*group.quantity});
 let output=rates.hasTariffs?'<p>'+priceMarkup(rates.price)+' / døgn · '+priceMarkup(rates.weekPrice)+' / uke · '+priceMarkup(rates.monthPrice)+' / måned</p>':'';
 for(const {product,quantity,total} of rates.separateCharges)output+='<p class="hint">'+quantity+' × '+html(product.name)+'<br>'+priceMarkup(total)+(product.rentalPricingMode==='period'?' per påbegynte 30 dager':' · fastpris')+'</p>';
 if(days)output+='<p>Valgt leieperiode'+(rates.separateCharges.length?' med tilvalg':'')+': <strong>'+(period===null?'Avklares i tilbudet':priceMarkup(period))+'</strong></p>';
 return output;
}
function packageCartCard(g){
 const buy=businessChoices[g.packageId]==='buy',locked=g.product?.packageEditable===false,rates=packageGroupRates(g,products),days=selectedRentalDays(),period=packageGroupPeriodTotal(g,products,days);
 const extras=g.extras||{},hasExtras=Object.keys(extras).length>0;
 const extraTotal=hasExtras?basketPeriodAmount(extras,days):0;
 const sum=period===null||extraTotal===null||(g.custom&&g.product?.packageCustomPricing==='quote')?null:period+extraTotal;
 const summary=isEnquiryPage&&!buy?periodSummary(days,sum,hasExtras?'Inkludert valgte tilvalg':g.custom?'Tilpasset pakke':g.quantity+(g.quantity===1?' pakke':' pakker')):'';
 const row=([id,q],extra=false)=>{const p=products.find(x=>x.id===id);if(!p)return '';return `<div class="package-cart-line ${extra||p.addonOnly?'package-cart-addon':''}${textileUnit(p)?' cart-textile':''}">${cartThumbnail(p)}<div class="package-cart-copy"><h4>${enquiryProductName(p,p.name)}</h4><small>${extra?'Tilvalg til':'Tilhører'} ${html(g.name)}</small>${buy?(extra?'<p>Kjøp · '+(acquisitionPurchasePrice(p,q)===null?'Pris på forespørsel':priceMarkup(acquisitionPurchasePrice(p,q)))+'</p>':'<p>Kjøp · inngår i pakkeprisen</p>'):isEnquiryPage&&!g.custom&&!Object.hasOwn(extras,id)?'<p>Inkludert i pakken</p>':days?`<p>${packageLineRentalPrice(p,q,days,products,priceMarkup)}</p>`:['period','fixed'].includes(p.rentalPricingMode)?periodPrice(p):`<p>${packageLineRentalPrice(p,q,days,products,priceMarkup)}</p>`}<button type="button" class="remove" data-package-item="${html(g.id)}" data-package-product="${id}" data-package-set="0" ${buy||locked?'disabled':''} aria-label="Fjern ${html(p.name)} fra ${html(g.name)}">Fjern fra pakken</button></div><div class="quantity"><button type="button" data-package-item="${html(g.id)}" data-package-product="${id}" data-package-set="${q-1}" ${buy||locked?'disabled':''} aria-label="Færre ${html(p.name)} i ${html(g.name)}">−</button><output aria-label="Antall ${html(p.name)} i ${html(g.name)}">${q}</output><button type="button" data-package-item="${html(g.id)}" data-package-product="${id}" data-package-set="${q+1}" ${buy||locked?'disabled':''} aria-label="Flere ${html(p.name)} i ${html(g.name)}">+</button></div>${buy?'':stockSlot([id])}</div>`;};
 return `<section class="package-cart-card" aria-label="${g.custom?'Tilpasset fra ':''}${html(g.name)}"><div class="package-cart-head"><div><p class="eyebrow">${g.custom?'TILPASSET PAKKE':'FERDIG PAKKE'}</p><h3>${enquiryProductName(g.product,(g.custom?'Tilpasset fra ':'')+g.name)}</h3>${!g.custom?businessCartChoice(g.product):''}</div><button type="button" class="remove" data-package-remove="${html(g.id)}">Fjern hele pakken</button></div>${!g.custom?`<div class="package-cart-count"><span>Antall pakker</span><div class="quantity"><button type="button" data-package-count="${g.packageId}" data-package-delta="-1" aria-label="Færre pakker av ${html(g.name)}">−</button><output>${g.quantity}</output><button type="button" data-package-count="${g.packageId}" data-package-delta="1" aria-label="Flere pakker av ${html(g.name)}" ${remaining(g.packageId,cart,products)>0?'':'disabled'}>+</button></div></div>`:''}<p class="package-cart-notice">${locked?'Pakkens faste innhold kan ikke endres. Antall pakker kan endres, eller hele pakken fjernes.':buy?'Kjøpspris gjelder pakkens faste innhold. Velg leie for å tilpasse enkeltproduktene; kjøp av tilpasset innhold avklares i tilbudet.':g.custom?'Prisen beregnes fra produktene nedenfor. Eventuell pakkerabatt gjelder ikke.':'Produktene nedenfor følger med. Endrer du innholdet, beregnes ny pris som enkeltprodukter.'}</p>${receiptEntries([...Object.entries(g.selection).map(([id,q])=>({id,quantity:q,extra:!!products.find(p=>p.id===id)?.addonOnly})),...Object.entries(g.extras||{}).map(([id,q])=>({id,quantity:q,extra:true}))].map(line=>({...line,addonFor:line.extra?Object.keys(g.selection).filter(id=>products.find(p=>p.id===id)?.relatedAddOns?.includes(line.id)).map(id=>({id})):[]}))).filter(e=>e.type==='line').map(e=>row([e.line.id,e.line.quantity],e.line.extra)).join('')}<div class="package-cart-total"><strong>${buy?'Kjøpspris for pakken':g.custom?'Pris for tilpasset innhold':'Pakkepris'}${g.quantity>1&&!g.custom?' · '+g.quantity+' pakker':''}</strong>${buy?`<p>${packagePurchaseSelectionPrice(g.product,g.quantity,g.extras||{},products)===null?'Avklares i tilbudet':priceMarkup(packagePurchaseSelectionPrice(g.product,g.quantity,g.extras||{},products))}</p>`:packageRentalPrices(g,rates,isEnquiryPage?null:days,period)}<small>Inkl. mva.${g.extras&&Object.keys(g.extras).length?(buy?' · Inkluderer valgte tilvalg.':(isEnquiryPage?'':' · Valgfrie tilvalg kommer i tillegg.')):rates.separateCharges.length?' · Døgn-, uke- og månedspriser er uten tilvalg.':''}</small></div>${summary}${!buy&&(g.custom?g.acquisition==='try':businessChoices[g.packageId]==='try')?businessPurchaseSummary(g.product,g.quantity,g.custom?g.selection:g.extras,g.custom):''}</section>`;
}
function applyPackageChange(next){if(!next){toast('Endringen kan ikke gjennomføres. Sjekk beholdning og eventuelle tilvalg som krever et hovedprodukt.');return;}cart=next.basket;packageGroups=next.groups.map(g=>businessChoices[g.packageId]==='try'?{...g,acquisition:'try'}:g);for(const link of Object.values(cartLinks)){if(link.packageAllocations)for(const id of Object.keys(link.packageAllocations))if(!cart[id])delete link.packageAllocations[id];if(link.packageQuantity!==undefined&&!cart[link.parentId]){link.packageQuantity=0;link.parentId='';}}renderCart();renderProducts();}
document.addEventListener('click',event=>{
 const item=event.target.closest('[data-package-item]'),remove=event.target.closest('[data-package-remove]'),count=event.target.closest('[data-package-count]');
 if(item||remove||count){event.preventDefault();event.stopImmediatePropagation();
  if(item){const id=item.dataset.packageItem,pid=id.startsWith('fixed:')?id.slice(6):packageGroups.find(g=>g.id===id)?.packageId;if(businessChoices[pid]==='buy'||products.find(p=>p.id===pid)?.packageEditable===false)return;const next=changePackageItem(cart,products,packageGroups,id,item.dataset.packageProduct,Number(item.dataset.packageSet),cartLinks);if(next&&businessChoices[pid]==='try')for(const g of next.groups)if(g.packageId===pid)g.acquisition='try';applyPackageChange(next);}
  if(remove)applyPackageChange(removePackageGroup(cart,products,packageGroups,remove.dataset.packageRemove,cartLinks));
  if(count){const id=count.dataset.packageCount,q=(cart[id]||0)+Number(count.dataset.packageDelta);if(q===0){applyPackageChange(removePackageGroup(cart,products,packageGroups,'fixed:'+id,cartLinks));return;}const next=cartChange(cart,products,id,q);if(next&&validPackageBasket(next,products))applyPackageChange({basket:next,groups:packageGroups});else toast('Det er ikke nok ledige produkter til flere pakker.');}return;
 }
 // Independent lines may share a product with a customised package or a sofa setup.
 const r=event.target.closest('[data-remove]'),q=event.target.closest('[data-quantity]'),id=r?.dataset.remove||q?.dataset.quantity;if(!id)return;
 const owned=event.target.closest('[data-extra-parent]');
 if(owned){
  event.preventDefault();event.stopImmediatePropagation();
  changeFurnitureExtra(owned.dataset.extraParent,r?0:Number(owned.dataset.extraCount)+Number(q.dataset.delta));return;
 }
 if((r||Number(q.dataset.delta)<0)&&reduceLinkedExtra(id,r?0:(loosePackageBasket()[id]||0)+Number(q.dataset.delta))){
  event.preventDefault();event.stopImmediatePropagation();renderCart();renderProducts();return;
 }
 const free=loosePackageBasket(),reserved=(cart[id]||0)-(free[id]||0);if(!reserved)return;
 event.preventDefault();event.stopImmediatePropagation();const amount=r?reserved:(cart[id]||0)+Number(q.dataset.delta);if(q&&amount<reserved)return;const next=cartChange(cart,products,id,amount);if(next&&validPackageBasket(next,products)){cart=next;renderCart();renderProducts();}else toast('Endringen kan ikke gjennomføres med valgt beholdning og tilvalg.');
},true);

function quantitySummary(unit, quantity){
 return '<strong>'+priceMarkup(unit*quantity)+'</strong><small>'+quantity+' stk. × '+priceMarkup(unit)+' for perioden</small>';
}
function enquiryQuantity(product, quantity,parentId='',limit=Infinity){
 const max=Math.min(limit,quantity+remaining(product.id,cart,products));
 const days=selectedRentalDays();
 const plan=days&&!product.priceOnRequest?ratePlan(product,days,products):null;
 const id=html(product.id+(parentId?"-"+parentId:"")), name=html(productTitle(product));
 const picker=max===1?'<span class="cart-single-count">1 stk.</span>':`<div class="cart-count-picker" data-count-id="${id}">
 <div class="cart-count-label"><label for="count-${id}">Antall</label><small>Maks ${max} stk.</small></div>
 <div class="cart-count-controls">
 <button type="button" data-quantity="${id}" data-delta="-1" aria-label="Færre ${name}" ${quantity<=1?'disabled':''}>−</button>
 <input type="range" min="1" max="${max}" value="${quantity}" aria-label="Velg antall ${name}">
 <input id="count-${id}" type="number" inputmode="numeric" min="1" max="${max}" value="${quantity}" aria-label="Skriv antall ${name}">
 <button type="button" data-quantity="${id}" data-delta="1" aria-label="Flere ${name}" ${quantity>=max?'disabled':''}>+</button></div></div>`;
 return picker+`<div class="cart-line-sum"><span>Leiesum${days?' for '+days+' døgn':''}</span><div ${plan?'data-period-unit="'+plan.total+'"':''}>${plan?quantitySummary(plan.total,quantity):product.priceOnRequest?'Pris på forespørsel':days?'Avklares i tilbudet':'Velg leieperiode'}</div></div>`;
}
document.addEventListener('input',event=>{
 const picker=event.target.closest('.cart-count-picker');
 if(!picker||!event.target.matches('input'))return;
 const qty=event.target.valueAsNumber;
 if(!Number.isInteger(qty)||qty<1||qty>Number(event.target.max))return;
 for(const input of picker.querySelectorAll('input'))if(input!==event.target)input.value=qty;
 const sum=picker.parentElement.querySelector('[data-period-unit]');
 if(sum)sum.innerHTML=quantitySummary(Number(sum.dataset.periodUnit),qty);
});
document.addEventListener('change',event=>{
 const field=event.target,picker=field.closest('.cart-count-picker');
 if(!picker||!field.matches('input'))return;
 const id=picker.dataset.countId, loose=loosePackageBasket()[id]||0;
 const qty=field.value===''?loose:Math.min(Number(field.max),Math.max(1,Math.round(field.valueAsNumber)||1));
 const owned=picker.closest('[data-extra-parent]');
 if(owned){
  const restore=document.activeElement===field;
  changeFurnitureExtra(owned.dataset.extraParent,field.value===''?Number(owned.dataset.extraCount):qty);
  if(restore)document.getElementById('count-'+id)?.closest('.cart-count-picker')?.querySelector('input[type="'+field.type+'"]')?.focus({preventScroll:true});
  return;
 }
 if(qty>=loose||!reduceLinkedExtra(id,qty)){
 const next=cartChange(cart,products,id,cart[id]-loose+qty);
 if(next&&validPackageBasket(next,products))cart=next;
 else toast('Antallet kan ikke endres med valgte tilvalg og beholdning.');
 }
 const restore=document.activeElement===field;
 renderCart();renderProducts();
 if(restore)document.getElementById('count-'+id)?.closest('.cart-count-picker')?.querySelector('input[type="'+field.type+'"]')?.focus({preventScroll:true});
});
function furnitureExtra(base){
 if(!base||base.isPackage||base.moduleSeries||base.addonOnly||businessChoices[base.id]==='buy')return;
 return products.find(x=>base.relatedAddOns?.includes(x.id)&&x.active&&!x.deletedAt&&x.rentalEnabled!==false&&x.addonOnly&&/^(Tekstilpakke|Dekorpakke) til /i.test(x.name));
}
// A shared textile SKU is priced once in the basket, but belongs to individual furniture lines.
function extraParts(extra,basket){
 const link=cartLinks[extra.id]||{},parts={};
 let left=basket[extra.id]||0;
 for(const [id,n] of Object.entries(link.furniture||{})){
  if(left&&Number.isInteger(n)&&n>0&&basket[id]&&products.find(x=>x.id===id)?.relatedAddOns?.includes(extra.id)){
   parts[id]=Math.min(left,n);left-=parts[id];
  }
 }
 const base=products.find(x=>basket[x.id]&&x.id===link.parentId&&x.relatedAddOns?.includes(extra.id))||
  products.find(x=>basket[x.id]&&x.relatedAddOns?.includes(extra.id));
 if(left&&base)parts[base.id]=(parts[base.id]||0)+left;
 return parts;
}
function furnitureActions(p,basket,remove){
 const x=furnitureExtra(p);
 if(!x)return remove;
 const n=extraParts(x,basket)[p.id]||0,max=Math.min(basket[p.id],n+remaining(x.id,cart,products));
 if(n||!max)return remove;
 const kind=textileUnit(x)?'tekstilpakke':'dekorpakke',id=html(p.id);
 return `<div class="extra-actions"><button type="button" class="remove" data-extra-add="${id}" data-extra-max="${max}">+ Legg til ${kind}</button>${remove}</div>`;
}
// Only reduce this furniture line's share. Validate both quantities before committing either.
function reduceLinkedExtra(id,qty){
 const x=furnitureExtra(products.find(p=>p.id===id));
 if(!x||qty<0||!cart[x.id])return false;
 const loose=loosePackageBasket();
 if(!loose[id]||qty>=(extraParts(x,loose)[id]||0))return false;
 changeFurnitureExtra(id,qty,cart[id]-loose[id]+qty);
 return true;
}
function changeFurnitureExtra(id,n,baseQuantity=null){
 const base=products.find(p=>p.id===id),x=furnitureExtra(base),basket=loosePackageBasket();
 if(!x||!Number.isInteger(n)||n<0||n>basket[id])return;
 const parts=extraParts(x,basket),delta=n-(parts[id]||0);
 if(delta>remaining(x.id,cart,products))return;
 let next=cartChange(cart,products,x.id,(cart[x.id]||0)+delta);
 if(next&&baseQuantity!==null)next=cartChange(next,products,id,baseQuantity);
 if(!next||!validPackageBasket(next,products)){toast('Sjekk antall møbler og tilvalg.');return;}
 if(n)parts[id]=n;else delete parts[id];
 const keys=Object.keys(parts),old=cartLinks[x.id]||{};
 if(!next[x.id])delete cartLinks[x.id];
 else cartLinks[x.id]={...old,furniture:parts,parentId:keys.length===1?keys[0]:keys.length?'':Object.keys(old.packageAllocations||{})[0]||'',choices:[]};
 cart=next;
 if(baseQuantity===null){renderCart();if(delta>0&&n===delta)showQuickNotice(false);}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-extra-add]');
 if(!b)return;
 e.preventDefault();
 changeFurnitureExtra(b.dataset.extraAdd,Number(b.dataset.extraMax));
});
function enquiryGroups(basket){
 const groups=groupedCart(basket,products,cartLinks);
 if(!isEnquiryPage)return groups;
 const extras=new Set(groups.map(g=>furnitureExtra(g.product)).filter(Boolean));
 for(const extra of extras){
  if(!basket[extra.id])continue;
  const parts=extraParts(extra,basket);
  if(!Object.keys(parts).length)continue;
  for(const g of groups){
   g.children=g.children.filter(x=>x.id!==extra.id);
   if(parts[g.product.id])g.children.push({...extra,lineCount:parts[g.product.id]});
  }
  const idx=groups.findIndex(g=>g.product.id===extra.id);
  if(idx>=0)groups.splice(idx,1);
 }
 return groups;
}
function cartItem(p,parent=null,basket=cart,sofaId=''){
 if(p.lineCount)basket={...basket,[p.id]:p.lineCount};
 if(p.isProposal)return `<div class="cart-item proposal-cart"><div class="thumb">${cartThumbnail(p)}</div><div class="item-copy"><h3>${enquiryProductName(p,productTitle(p))}</h3><p class="hint">Serviset følger samlet. Antall personer: ${basket[p.id]}</p>${(p.components||[]).map(c=>{const x=products.find(x=>x.id===c.id);return `<div class="proposal-included-line"><strong>${html(x?.name)}</strong><span>${basket[p.id]*c.quantity} stk.</span></div>`;}).join('')}<p>Pris på forespørsel</p><button class="remove" data-remove="${p.id}" aria-label="Fjern ${html(productTitle(p))}">Fjern serviset</button></div><div class="quantity"><button data-quantity="${p.id}" data-delta="-1" aria-label="Færre personer" ${basket[p.id]<=p.minimumQuantity?'disabled':''}>−</button><span>${basket[p.id]}</span><button data-quantity="${p.id}" data-delta="1" aria-label="Flere personer" ${remaining(p.id,cart,products)<=0?'disabled':''}>+</button></div>${isEnquiryPage?periodSummary(selectedRentalDays(),null):''}${stockSlot([p.id])}</div>`;let available=basket[p.id];const raw=Array.isArray(cartLinks[p.id]?.choices)?cartLinks[p.id].choices:[];const choices=raw.map(c=>{const quantity=Math.min(available,Number.isInteger(c.quantity)&&c.quantity>0?c.quantity:0);available-=quantity;return {...c,quantity};}).filter(c=>c.quantity>0);if(isWall(p)||p.rentalPricingMode==='period')choices.length=0;if(raw.length&&available>0&&!isWall(p)&&p.rentalPricingMode!=='period')choices.push({quantity:available,color:isWall(p)?'Uttrykk avklares med stylist':'Farge og dyner avklares'});const editableLine=isEnquiryPage&&!parent&&!sofaId&&!p.isPackage&&!p.isService&&!p.addonOnly&&!isWall(p)&&businessChoices[p.id]!=='buy';return `<div ${p.lineCount?`data-extra-parent="${html(parent.id)}" data-extra-count="${p.lineCount}"`:''} class="cart-item ${editableLine||p.lineCount?'cart-count-line ':''}${parent&&!p.lineCount?'cart-addon':''}${parent&&!p.lineCount&&textileUnit(p)?' cart-textile':''}">${parent&&!p.lineCount?`<p class="cart-addon-label"><span aria-hidden="true">↳</span> ${parent.isProposal&&basket[p.id]>basket[parent.id]&&products.some(x=>x.isProposal&&x.id!==parent.id&&basket[x.id]&&x.relatedAddOns?.includes(p.id))?'Felles tilvalg til valgte serviseoppsett':'Tilvalg'}</p>`:''}<div class="thumb">${cartThumbnail(p)}</div><div class="item-copy"><h3>${enquiryProductName(p,p.rentalPricingMode==='period'?productTitle(p).split(' – ')[0]:productTitle(p))}</h3>${parent&&p.rentalPricingMode==='period'?'<p class="cart-addon-composition">'+(addonUnit(p)?html(p.description):'Stylistens sammensetning · '+basket[p.id]+' sett')+'</p>':''}${businessCartChoice(p)}${businessPackageIds.has(p.id)&&businessChoices[p.id]?businessPurchaseSummary(p,basket[p.id]):''}${['period','fixed'].includes(p.rentalPricingMode)?periodPrice(p):`<p class="cart-rate-prices">${businessChoices[p.id]==='buy'?'Kjøp · pris som angitt over':p.priceOnRequest?'Pris på forespørsel':cartRateMarkup(p.price,p.weekPrice??p.price*5,p.monthPrice??p.price*15)}</p>`}${choices.length?`<p class="cart-addon-details">${choices.map(c=>`${html(c.quantity)} ${isWall(p)?'bildevegg(er)':'sett'}: ${html(c.color)}${c.duvets?' · '+html(c.duvets):''}`).join('<br>')}</p>`:''}${isWall(p)?'<p class="cart-addon-details">Stylisten setter sammen helheten. Størrelser og plassering kan variere; helhetsuttrykket beholdes.</p>':''}${p.isPackage?packageIncluded(p,basket[p.id]):''}${editableLine?furnitureActions(p,basket,`<button type="button" class="remove" data-remove="${p.id}" aria-label="Fjern ${html(productTitle(p))}">Fjern</button>`):`<button class="remove" ${sofaId?`data-sofa-textile-remove="${html(sofaId)}"`:`data-remove="${p.id}"`} aria-label="Fjern ${html(productTitle(p))}">Fjern</button>`}${parent&&p.rentalPricingMode==='period'&&!addonUnit(p)?'<p class="cart-addon-note">Innhold og farger kan variere.</p>':''}</div>${p.lineCount?enquiryQuantity(p,p.lineCount,parent.id,basket[parent.id]):editableLine?enquiryQuantity(p,basket[p.id]):sofaId?'':`<div class="quantity"><button data-quantity="${p.id}" data-delta="-1" aria-label="Færre ${html(productTitle(p))}">−</button><span aria-label="Antall">${basket[p.id]}</span><button data-quantity="${p.id}" data-delta="1" aria-label="Flere ${html(productTitle(p))}" ${remaining(p.id,cart,products)<=0?'disabled':''}>+</button></div>`}${editableLine||p.lineCount?'':additionalLineSummary(p,basket[p.id],sofaId)}${stockSlot([p.id])}</div>`;}
function renderCart(){if(!catalogLoaded)return;if(isEnquiryPage&&!enquiryCompleted&&!Object.keys(cart).length&&!sofaSetups.length){openShortRequest(true);return;}enquiryFlow.ready();const packageView=packageCartView(withoutSofas(cart,sofaSetups),products,packageGroups,cartLinks);packageGroups=packageView.saved;document.dispatchEvent(new CustomEvent('rental-delivery-selection',{detail:{basket:rentalBasket(),products,customRequest:customRequest.active,acquisition:Object.keys(purchaseBasket()).length?(needsRentalDates()?'mixed':'purchase'):'rental'}}));refreshPageRecommendations();for(const id of Object.keys(businessChoices))if(!cart[id])delete businessChoices[id];try{localStorage.setItem('konsept-business-choices-v1',JSON.stringify(businessChoices));}catch{}el('customRequestItem').hidden=!customRequest.active;const productsHeading=el('customRequestProductsHeading');productsHeading.hidden=!(isEnquiryPage||customRequest.active)||(!Object.keys(cart).length&&!sofaSetups.length);if(isEnquiryPage)productsHeading.textContent=customRequest.active?'Produkter du har lagt til':'Dine produkter';el('customRequestText').disabled=!customRequest.active;el('customRequestText').required=customRequest.active;if(el('customRequestText').value!==customRequest.text)el('customRequestText').value=customRequest.text;el('moduleCartSummary').innerHTML=sofaCards();const ordinaryCart=packageView.loose,itemCount=cartProductCount(cart,sofaSetups);
 const productCount=el('enquiryProductCount');
 if(productCount){
  productCount.textContent=String(itemCount);
  productCount.setAttribute('aria-label',itemCount+(itemCount===1?' produkt':' produkter'));
 }
 el('count').textContent=itemCount+(customRequest.active?1:0);el('cartItems').innerHTML=packageView.groups.map(packageCartCard).join('')+(Object.keys(ordinaryCart).length?enquiryGroups(ordinaryCart).map(group=>`<div class="cart-product-group ${group.children.length?'has-addons':''}" role="group" aria-label="${html(group.product.name)}${group.children.length?' med tilvalg':''}">${cartItem(group.product,null,ordinaryCart)}${group.children.map(p=>cartItem(p,group.product,ordinaryCart)).join('')}</div>`).join(''):sofaSetups.length||customRequest.active||packageView.groups.length?'':'<div class="cart-empty" role="status"><h3>Forespørselen din er tom</h3><p>Velg produkter fra utvalget, eller beskriv behovet ditt i skjemaet nedenfor.</p><a class="button dark" href="/utvalg.html?bruk=alle#utvalg">Se produkter</a></div>')+(isEnquiryPage&&itemCount?'<a class="cart-line-action cart-more-products" href="/utvalg.html">+ Legg til flere produkter</a>':'');el('wallCartActions').innerHTML=products.some(p=>isWall(p)&&cart[p.id])?'<button type="button" class="button button-outline sofa-add-another" data-wall>+ Legg til en bildevegg til</button>':'';el('cartSuggestion').replaceChildren();el('cartSuggestion').hidden=true;renderEstimate();updateStockWarnings();try{localStorage.setItem('konsept-package-groups-v1',JSON.stringify(packageGroups));localStorage.setItem('konsept-cart-v1',JSON.stringify(cart));localStorage.setItem('konsept-sofas-v1',JSON.stringify(sofaSetups));localStorage.setItem('konsept-cart-links-v1',JSON.stringify(cartLinks));}catch{}}
const desktopNotice=mountStorefrontFeedback(()=>{if(!el('cart').open)openCart();});
function addedNotice(text,updated=false){
 if(!showQuickNotice(false,updated))desktopNotice(text);
}
let toastTimer;function toast(text){
 const notice=el('toast'),surface=document.activeElement?.closest('dialog[open]')||[...document.querySelectorAll('dialog[open]')].at(-1);
 clearTimeout(toastTimer);notice.classList.remove('visible');notice.setAttribute('aria-live','polite');notice.setAttribute('aria-atomic','true');notice.textContent=text;
 if(surface){surface.append(notice);const box=surface.getBoundingClientRect();notice.style.cssText='position:fixed;left:'+Math.max(12,box.left+16)+'px;bottom:16px;transform:none;width:'+Math.max(0,Math.min(box.width-32,innerWidth-24))+'px;max-width:none;box-sizing:border-box;white-space:normal;z-index:10000;text-align:left;pointer-events:none';surface.addEventListener('close',()=>{notice.classList.remove('visible');notice.style.cssText='';document.body.append(notice);},{once:true});}
 else{document.body.append(notice);notice.style.cssText='';}
 notice.classList.add('visible');toastTimer=setTimeout(()=>notice.classList.remove('visible'),surface?6500:2200);
}
function add(id){const product=products.find(p=>p.id===id);if(!product||product.addonOnly)return;if(product.isPackage){const base=(product.components||[]).find(c=>cart[c.id]&&products.find(x=>x.id===c.id)?.type==='sofa');if(base){offerPackageId=id;offerBaseId=base.id;upgradeToPackage();return;}}if(remaining(id,cart,products)<=0){toast('Maks tilgjengelig beholdning er valgt. Pakker og enkeltobjekter deler lager.');return;}cart[id]=(cart[id]||0)+1;renderCart();renderProducts();addedNotice(product.name+' lagt til');if(product.type==='sofa'&&!product.isPackage){const pack=products.find(p=>p.isPackage&&(p.components||[]).some(c=>c.id===id));if(pack){livingPackage=pack;offerBaseId=id;offerPackageId=pack.id;showPackageOffer();}}}
function hasQuotedPackage(){return packageGroups.some(g=>products.find(p=>p.id===g.packageId)?.packageCustomPricing==='quote');}
function renderSubmitSummary(){
 if(!catalogLoaded)return;
 const rental=needsRentalDates(),purchases=purchaseBasket(),hasPurchases=Object.keys(purchases).length>0;
 const quote=rentalEstimate(rentalBasket(),products,selectedRentalDays()===null?'':el('start').value,selectedRentalDays()===null?'':cartPricingEnd());
 const purchasePrices=products.filter(p=>purchases[p.id]).map(p=>acquisitionPurchasePrice(p,purchases[p.id]));
 const purchaseSubtotal=purchasePrices.reduce((sum,value)=>sum+(value??0),0);
 submitSummary.update({
  purpose,
  mode:hasPurchases?(rental?'mixed':'purchase'):'rental',
  hasItems:Object.keys(cart).length>0||sofaSetups.length>0||customRequest.active,
  needsDates:rental,datesReady:quote.days!==null,rentalStart:rental?el('start').value:'',confirmationLeadDays:getSiteSettings().confirmationLeadDays,
  subtotal:hasQuotedPackage()||(rental&&quote.knownSubtotal===null&&!hasPurchases)?null:(quote.knownSubtotal||0)+purchaseSubtotal,
  hasUnpriced:quote.hasUnpriced||hasQuotedPackage()||customRequest.active||purchasePrices.some(value=>value===null),
  discount:rental&&!hasQuotedPackage()?discount?.state():null,
  delivery:rentalDeliverySummary(),stylist:el('stylist').checked
 });
}
document.addEventListener('rental-delivery-updated',()=>{if(!enquiryCompleted){renderEstimate();renderSubmitSummary();}});
document.getElementById('requestForm').addEventListener('change',event=>{if(event.target.name==='stylist')renderSubmitSummary();});
function renderEstimate(){
 const empty=!Object.keys(cart).length&&!sofaSetups.length&&!customRequest.active;el('priceEstimate').hidden=empty;el('discountCode').hidden=empty;
 if(!hasQuotedPackage())discount?.refresh();el('discountCode').hidden=empty||hasQuotedPackage();
 const rental=needsRentalDates(),purchases=purchaseBasket(),hasPurchases=Object.keys(purchases).length>0;syncEnquiryTerms(el('requestForm'),{rental,purchase:hasPurchases});const acquisition=hasPurchases?(rental?'mixed':'purchase'):'rental';const wording=enquiryCopy(acquisition);el('cartPricingScope').hidden=acquisition==='purchase';el('discountCode').hidden=empty||hasQuotedPackage()||!rental;el('cartTitle').textContent=acquisition==='purchase'?'Din kjøpsforespørsel':acquisition==='mixed'?'Din forespørsel om leie og kjøp':'Din leieforespørsel';el('requestForm').querySelector('[type=submit]').textContent='Send '+wording.noun+' ↗';const eyebrow=el('cart').querySelector('.eyebrow');if(eyebrow)eyebrow.textContent='UFORPLIKTENDE '+wording.noun.toLocaleUpperCase('nb-NO');const paymentNote=el('requestForm').querySelector('#rentalPaymentNote');if(paymentNote)paymentNote.querySelector('[data-payment-copy]').textContent=rental?'Leieperioden forhåndsbetales via Vipps etter at avtalen er godkjent. Bedrifter kan be om faktura etter avtale. Du kan hente på lageret i Segelckes vei 15, 2010 Strømmen, eller avtale transport.':'Betalingsvilkår og eventuell transport fremgår av kjøpstilbudet før du godkjenner.';
 el('rentalDates').hidden=!rental;el('start').disabled=el('end').disabled=!rental;el('start').required=el('end').required=rental;
 el('occasion').disabled=acquisition==='purchase';el('occasion').required=acquisition!=='purchase';el('occasion').closest('label').hidden=true;
 el('purchaseDates').hidden=!hasPurchases;
 enquiryFlow.update();
 const quote=rentalEstimate(rentalBasket(),products,el('start').value,cartPricingEnd());
 if(hasQuotedPackage()){quote.hasUnpriced=true;quote.total=null;}if(customRequest.active){quote.hasUnpriced=true;quote.lines.push({quantity:1,name:'Tilpasset forespørsel',plan:null});}
 el('priceEstimate').innerHTML=`<div class="estimate-total"><span>${hasPurchases?'Samlet pris for forespørselen':'Samlet leiesum'}</span><strong>${hasPurchases?'Avklares i tilbud':quote.days===null?'–':quote.hasUnpriced?'Avklares i tilbud':priceMarkup(quote.total)}</strong></div>${quote.saving>0?`<div class="rate-saving"><span>Du sparer mot døgnpris på leieobjektene</span><strong>${priceMarkup(quote.saving)}</strong></div>`:''}<p>${rental?'Leie beregnes for begge valgte datoer. En uke = 7 døgn, en måned = 30 døgn. Tilvalg prises per påbegynte 30 dager. Vi bruker den rimeligste kombinasjonen for objekter med oppgitt leiepris. ':''}${hasPurchases?'Kjøpspris beregnes ikke ut fra leiepris. Hvilke varer som kan selges, tilstand og kjøpsvilkår avklares i tilbudet. ':''}Transport, oppsett og øvrige kostnader avklares i tilbudet. Forespørselen er uforpliktende.</p>`;
 renderSubmitSummary();
}


function openShortRequest(replace=false){try{localStorage.setItem('konsept-cart-v1',JSON.stringify(cart));localStorage.setItem('konsept-sofas-v1',JSON.stringify(sofaSetups));}catch{}saveCustomRequest();location[replace?'replace':'assign']('/tilpasset-foresporsel.html?bruk='+encodeURIComponent(purpose));}
function openCart(){if(!Object.keys(cart).length&&!sofaSetups.length){openShortRequest();return;}if(!ensureRentalUsage(openCart))return;renderPricingScope();el('result').textContent='';enquiryFlow.open();}
let savedPurpose=rememberedRentalPurpose();
let purpose='alle';
const catalogUsage=isCatalogPage?mountCatalogUsage(el('catalogUsage'),{
 state:()=>({currentPurpose:purpose,currentScope:rentalScope,confirmed:rentalScopeConfirmed,occasion:el('occasion').value,hasItems:Object.keys(rentalBasket()).length>0}),
 apply:next=>{purpose=next.purpose;lastPricingPurpose=purpose;syncPurposeField();setRentalScope(next.scope);writePurpose(false);},
 impact:next=>{
  if(!rentalScopeConfirmed||!next.scopeChanged||!Object.keys(rentalBasket()).length||!selectedRentalDays())return '';
  const before=rentalEstimate(rentalBasket(),products,el('start').value,cartPricingEnd()),after=rentalEstimate(rentalBasket(),applyRentalScope(catalogProducts,next.scope),el('start').value,cartPricingEnd());
  if(before.hasUnpriced||after.hasUnpriced||hasQuotedPackage())return '<p>Samlet pris avklares i tilbudet fordi forespørselen inneholder varer uten fast pris.</p>';
  return '<p><strong>Beregnet leiesum for valgt periode: '+priceMarkup(before.total)+' → '+priceMarkup(after.total)+'</strong><br>Inkl. mva., før eventuell rabatt og transport.</p>';
 }
}):null;
function pricingScopeLabel(){return rentalPurposeLabel(purpose,rentalScope);}
function usageButtons(){return purposeButtons(purpose);}
function renderPricingScope(){
 const productMobileControl=isProductPage?el('mobileChangeUsage')?.closest('.mobile-catalog-usage'):null;

 const catalog=el('catalogPricingScope');if(catalog)catalog.innerHTML=rentalScopeMarkup(rentalScope,rentalScopeConfirmed,purpose);
 if(isProductPage&&catalog){const desktop=document.createElement('div');desktop.className='product-pricing-desktop';desktop.append(...catalog.childNodes);catalog.replaceChildren(desktop);if(productMobileControl)catalog.prepend(productMobileControl);catalog.classList.add('product-pricing-scope');}
 const cartScope=el('cartPricingScope');
 if(cartScope){
  if(!cartScope.querySelector('strong')){
   cartScope.innerHTML=isEnquiryPage
    ?'<button type="button" class="enquiry-setting" data-change-rental-purpose aria-label="Endre formål" aria-haspopup="dialog"><svg class="enquiry-setting-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M9 21v-7h6v7"/></svg><span><span class="enquiry-overview-label">Skal brukes til</span><strong></strong></span><span class="enquiry-setting-action" aria-hidden="true">Endre</span></button>'
    :'<p class="rental-selected-usage">Leieformål: <strong></strong></p><button type="button" class="text-button" data-change-rental-purpose aria-haspopup="dialog">Endre formål</button>';
  }
  cartScope.querySelector('strong').textContent=rentalScopeConfirmed?rentalPurposeLabel(purpose,rentalScope):'Velg formål';
 }
 el('occasion').closest('label').hidden=true;
 el('pricingChoiceOptions').innerHTML=usageButtons();syncMobileCatalog();catalogUsage?.render();mountPricingScopeHint(catalogUsage?.host||catalog,{confirmed:rentalScopeConfirmed,label:pricingScopeLabel(),enabled:isCatalogPage||isProductPage,control:catalogUsage?.button});
}
function ensureRentalUsage(action){if(rentalScopeConfirmed&&purpose!=='alle')return true;if(catalogUsage){catalogUsage.open(action);return false;}pendingUsageAction=action;renderPricingScope();if(!el('pricingChoice').open)el('pricingChoice').showModal();return false;}
function setRentalScope(scope,confirmed=true){
 let priceLocal,priceSession;try{priceLocal=window.localStorage;}catch{}try{priceSession=window.sessionStorage;}catch{}
 const priceContext={purpose,scope,occasion:el('occasion').value};
 saveDefaultPriceMode(priceContext,priceLocal,priceSession);
 document.dispatchEvent(new CustomEvent('rental-price-display-context',{detail:priceContext}));
 rentalScope=scope==='messe'?'messe':'standard';rentalScopeConfirmed=confirmed;if(confirmed){savedRentalScope=rentalScope;try{localStorage.setItem('konsept-rental-scope-v1',rentalScope);}catch{}}
 products=applyRentalScope(catalogProducts,rentalScope);reservationKey='';void refreshReservedStock();if(isCatalogPage){const url=new URL(location.href);if(confirmed)url.searchParams.set('prisbruk',rentalScope);else url.searchParams.delete('prisbruk');history.replaceState(null,'',url.pathname+url.search+url.hash);}renderPricingScope();
 if(catalogProducts.length){for(const id of ['detail','modules','wall'])if(el(id).open)closeSurface(el(id));renderProducts();renderCart();if(isProductPage){const p=products.find(p=>p.id===new URL(location.href).searchParams.get('produkt'));if(el('modules').open)renderModuleBuilder();else if(el('wall').open)refreshWall();else if(el('detail').open&&p){const fields=[...el('detailContent').querySelectorAll('input,select,textarea')].map(field=>({value:field.value,checked:field.checked,edited:field.dataset.edited}));openProduct(p);[...el('detailContent').querySelectorAll('input,select,textarea')].forEach((field,index)=>{const saved=fields[index];if(saved){field.value=saved.value;field.checked=saved.checked;if(saved.edited)field.dataset.edited=saved.edited;}});refreshSelection();}if(p)selectPageProduct(p,'rent',{bruk:purpose,prisbruk:rentalScope});}}
}
function syncPurposeField(){const field=el('occasion'),label=purposes.find(p=>p.id===purpose&&p.id!=='alle')?.label;if(!label)return;let option=[...field.options].find(o=>o.value===label);if(!option){option=document.createElement('option');option.value=option.textContent=label;field.append(option);}if(field.value!==label){field.value=label;field.dispatchEvent(new Event('change',{bubbles:true}));}}
function syncRentalPurpose(){
 if(lastPricingPurpose===purpose)return;
 const initial=lastPricingPurpose===null,explicit=initial?catalogProductContext(window,document.referrer).searchParams.get('prisbruk'):null;
 lastPricingPurpose=purpose;syncPurposeField();const occasion=el('occasion').value,state=occasion?{scope:scopeForOccasion(occasion),confirmed:true}:rentalUsageState({purpose,explicit,saved:savedRentalScope});
 setRentalScope(state.scope,state.confirmed);
}
function applyOccasionChoice(){const occasion=el('occasion').value;if(!occasion)return;const next=purposeForOccasion(occasion);if(next!=='alle'){purpose=next;lastPricingPurpose=next;rememberPurpose();}setRentalScope(scopeForOccasion(occasion));}

document.addEventListener('click',event=>{if(event.target.closest('[data-change-rental-purpose]')){if(isProductPage){syncMobileCatalog();el('mobileUsageDialog').showModal();}else{el('pricingChoiceTitle').textContent='Velg formål';el('pricingChoice').showModal();}return;}const choice=event.target.closest('[data-rental-purpose-choice]');if(!choice)return;stableFormUpdate(()=>{if(el('pricingChoice').open)el('pricingChoice').close();if(el('mobileUsageDialog')?.open)el('mobileUsageDialog').close();purpose=validPurpose(choice.dataset.rentalPurposeChoice);lastPricingPurpose=purpose;rememberPurpose();syncPurposeField();setRentalScope(scopeForPurpose(purpose));if(isCatalogPage)writePurpose(false);if(el('pricingChoice').open)el('pricingChoice').close();if(el('mobileUsageDialog')?.open)el('mobileUsageDialog').close();const action=pendingUsageAction;pendingUsageAction=null;action?.();});});
document.addEventListener('change',event=>{if(event.target.id==='occasion')applyOccasionChoice();});

function syncMobileCatalog(){
 if((!isCatalogPage&&!isProductPage)||!el('mobileCategoryButton'))return;
 const categoryButtons=[...el('utvalg').querySelectorAll('.filters [data-filter]')].filter(b=>purpose!=='boligsalg'||b.dataset.filter!=='Pakker');
 const selectedCategory=categoryButtons.find(b=>b.dataset.filter===filter)?.textContent||'Alle';
 const caption=mobileCategoryCaption(el('search').value.trim()?'Alle':filter,selectedCategory,purpose);
 el('mobileCategoryButton').querySelector('span').textContent=caption.visible;
 el('mobileCategoryButton').setAttribute('aria-label',caption.accessible);
 if(el('mobileCatalogUsageLabel'))el('mobileCatalogUsageLabel').textContent=!rentalScopeConfirmed?'Velg bruk for å se leiepriser':pricingScopeLabel();
 if(el('mobileChangeUsage'))el('mobileChangeUsage').textContent=rentalScopeConfirmed?'Endre formål':'Velg formål';
 const selected=el('search').value.trim()?null:mobileCategoryKey(filter,purpose);
 el('mobileCategoryChoices').innerHTML=categoryButtons.filter(b=>mobileCategoryKey(b.dataset.filter,purpose)===b.dataset.filter).map(b=>`<button type="button" data-mobile-filter="${html(b.dataset.filter)}" aria-pressed="${selected===b.dataset.filter}">${purpose==='boligsalg'&&b.dataset.filter==='Alle'?'Alle produkter':b.innerHTML}</button>`).join('');
 if(el('mobileUsageChoices'))el('mobileUsageChoices').innerHTML=usageButtons();
}
function rememberPurpose(){savedPurpose=purpose;rememberRentalPurpose(purpose);}
function syncPurpose(){for(const b of document.querySelectorAll('[data-filter=Pakker]'))b.hidden=purpose==='boligsalg';syncRentalPurpose();syncMobileCatalog();for(const button of document.querySelectorAll('[data-purpose]'))button.setAttribute('aria-pressed',String(button.dataset.purpose===purpose));for(const button of document.querySelectorAll('[data-filter]')){const active=button.dataset.filter===filter;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));}catalogUsage?.render();if(el('purposeSummary'))el('purposeSummary').textContent='Du ser utvalg for: '+(purpose==='alle'?'Alle bruksområder':purposes.find(p=>p.id===purpose).label);}
function restorePurpose(){refinement=readRefinement(new URL(location.href).searchParams);const state=rememberedPurposeState(isProductPage?catalogProductContext(window,document.referrer).href:location.href,globalThis,{hasItems:Object.keys(cart).length>0||sofaSetups.length>0,fallback:isEnquiryPage&&el('occasion').value?purposeForOccasion(el('occasion').value):savedPurpose});purpose=state.purpose;filter=state.category==='Modulsofaer'?'Sofaer':(!catalogProducts.length||getSiteSettings().categories.some(c=>c.id===state.category)||['Alle','Enkeltprodukter'].includes(state.category))?state.category:'Alle';if(purpose==='boligsalg'&&filter==='Pakker')filter='Enkeltprodukter';el('search').value=state.query;tableFilter=state.category==='Modulsofaer'?'Modulsofaer':new URL(location.href).searchParams.get('underkategori')||'';rememberPurpose();syncPurpose();renderProducts();}
function writePurpose(push=true){if(purpose==='boligsalg'&&filter==='Pakker')filter='Enkeltprodukter';rememberPurpose();if(products.length&&!availableSubcategories(products.filter(p=>matchesPurpose(p,purpose)),filter).includes(tableFilter))tableFilter='';const nextUrl=new URL(purposeUrl(location.href,{purpose,category:filter,query:el('search').value}),location.href);if(tableFilter)nextUrl.searchParams.set('underkategori',tableFilter);else nextUrl.searchParams.delete('underkategori');writeRefinement(nextUrl.searchParams,refinement);const url=nextUrl.pathname+nextUrl.search+nextUrl.hash;if(url!==location.pathname+location.search+location.hash)history[push?'pushState':'replaceState'](null,'',url);syncPurpose();renderProducts();}
if(!el('rentalTableTypes'))el('utvalg').querySelector('.catalog-tools').insertAdjacentHTML('afterend','<div id="rentalTableTypes" class="catalog-subcategories" role="group" aria-label="Underkategorier" hidden></div>');
el('rentalTableTypes').onclick=e=>{const button=e.target.closest('[data-table-type]');if(!button)return;el('search').value='';tableFilter=button.dataset.tableType;writePurpose();};
const requestedCategory=isCatalogPage?new URL(location.href).searchParams.get('kategori'):null;
restorePurpose();if(isCatalogPage)writePurpose(false);
function checkPackagePurpose(){
 if(!catalogUsage||requestedCategory!=='Pakker')return;
 const choice=packagePurposeChoice(requestedCategory,purpose,products,(p,id)=>
  isServiceOffering(p)||p.category==='Pakker'&&(isReadyPackage(p)||id==='fest'&&isTablewareRental(p,products)));
 if(!choice)return;
 catalogUsage.open(()=>{filter='Pakker';tableFilter='';el('search').value='';writePurpose(false);},choice);
}
window.addEventListener('popstate',restorePurpose);
if(isProductPage)el('mobileChangeUsage').onclick=()=>{syncMobileCatalog();el('mobileUsageDialog').showModal();};
if(isCatalogPage){
 el('mobileCategoryButton').onclick=()=>{syncMobileCatalog();el('mobileCategoryDialog').showModal();};
 document.addEventListener('click',event=>{const category=event.target.closest('[data-mobile-filter]');if(category){el('search').value='';filter=category.dataset.mobileFilter;tableFilter='';writePurpose();el('mobileCategoryDialog').close();el('mobileCategoryButton').focus();return;}});
}
if(el('changePurpose'))el('changePurpose').onclick=()=>{const open=el('purposeSwitcher').hidden;el('purposeSwitcher').hidden=!open;el('changePurpose').setAttribute('aria-expanded',String(open));if(open)el('purposeSwitcher').querySelector('[aria-pressed=true]').focus();};
document.addEventListener('click',event=>{const button=event.target.closest('[data-purpose]');if(!button)return;purpose=validPurpose(button.dataset.purpose);if(!isCatalogPage){rememberPurpose();location.href=catalogLink('Alle',purpose);return;}writePurpose();if(button.closest('.purpose-grid'))el('utvalg').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});
el('showAllFurniture').onclick=()=>{purpose='alle';filter='Alle';tableFilter='';refinement=normalizeRefinement();el('search').value='';writePurpose();(catalogUsage?.button||el('changePurpose')).focus();};
document.addEventListener('click',event=>{const b=event.target.closest('[data-filter]');if(!b)return;el('search').value='';filter=b.dataset.filter;tableFilter='';writePurpose();});let searchTimer;el('search').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>writePurpose(false),120);});

document.addEventListener('click',e=>{const photo=e.target.closest('[data-product-photo]');if(photo){const id=el('detailContent').querySelector('[data-add]')?.dataset.add||new URL(location.href).searchParams.get('produkt');const base=products.find(p=>p.id===id);if(base)setProductPhoto(photo.dataset.productPhoto,base);return;}if(e.target.closest('[data-upgrade]')){upgradeToPackage();return;}const step=e.target.closest('[data-detail-step]');if(step){const input=el('productQuantity');input.value=Math.max(Number(input.min),Math.min(Number(input.max),Number(input.value)+Number(step.dataset.detailStep)));refreshSelection();return;}const a=e.target.closest('[data-add]');if(a){const packageBase=products.find(x=>x.id===a.dataset.add);if((packageBase?.isPackage||isServiceOffering(packageBase))&&packageBase.relatedAddOns?.length){const quantity=Number(el('productQuantity').value),extras=selectedPackageAddons(),draft=packageSelectionDraft(cart,products,packageBase.id,quantity,extras.map(x=>({id:x.id,...(x.requestedQuantity!==undefined?{quantity:x.requestedQuantity}:{})})));if(!draft){toast('Velg et antall innenfor tilgjengelig beholdning.');return;}if(!captureBusinessChoice(packageBase))return;for(const extra of extras){const old=cartLinks[extra.id]||{},allocations={...(old.packageAllocations||{})};if(old.parentId&&!old.packageAllocations&&Number.isInteger(old.packageQuantity))allocations[old.parentId]=old.packageQuantity;allocations[packageBase.id]=(allocations[packageBase.id]||0)+(draft[extra.id]||0)-(cart[extra.id]||0);cartLinks[extra.id]={...old,parentId:packageBase.id,packageAllocations:allocations,packageQuantity:allocations[packageBase.id]};}cart=draft;captureTableStyling(packageBase,quantity,extras);renderCart();renderProducts();closeSurface(el('detail'));if(isProductPage)refreshSelection();addedNotice(quantity+' × '+productTitle(packageBase));return;}const p=products.find(x=>x.id===a.dataset.add),quantity=Number(el('productQuantity')?.value||1),extra=selectedAddon(),extraQuantity=extra?Number(el('addonQuantity').value):0,draft=selectionDraft(cart,products,p.id,quantity,extra?.id||'',extraQuantity);if(!draft){toast('Velg et antall innenfor tilgjengelig beholdning.');return;}const color=extra?((['Bord','Hyller'].includes(p.category)?'Stylistens sammensetning · dekor kan variere':isBedChoice(p)?'Stylistens sammensetning · tekstiler og farger kan variere':'Stylistens valg · bildeoppskrift inkludert')):'',duvets=extra?.name.toLowerCase().includes('dobbel')?el('beddingDuvet').value:'';if(!captureBusinessChoice(p))return;cart=draft;if(extra){const previous=cartLinks[extra.id]?.parentId===p.id&&Array.isArray(cartLinks[extra.id]?.choices)?cartLinks[extra.id].choices:[];cartLinks[extra.id]={furniture:cartLinks[extra.id]?.furniture,packageAllocations:cartLinks[extra.id]?.packageAllocations,parentId:p.id,choices:[...previous,{quantity:extraQuantity,color,duvets}]};}renderCart();renderProducts();closeSurface(el('detail'));if(isProductPage)refreshSelection();addedNotice(quantity+' × '+productTitle(p));if(p.type==='sofa'&&!p.isPackage){const pack=products.find(x=>x.isPackage&&(x.components||[]).some(c=>c.id===p.id));if(pack){livingPackage=pack;offerBaseId=p.id;offerPackageId=pack.id;showPackageOffer();}}return;}const d=e.target.closest('[data-detail]');if(d){const p=products.find(p=>p.id===d.dataset.detail);if(p){if(isWall(p))openWall(p.id);else openProduct(p);}else toast('Produktet er ikke tilgjengelig.');return;}const c=e.target.closest('[data-close]');if(c)closeSurface(el(c.dataset.close));const r=e.target.closest('[data-remove]');if(r){const next=products.find(p=>p.id===r.dataset.remove)?.isProposal?changeProposalCart(cart,products,r.dataset.remove,0):cartChange(cart,products,r.dataset.remove,0);if(!next){toast('Fjern eller reduser tilvalgene før du fjerner hovedproduktet.');return;}cart=next;delete cartLinks[r.dataset.remove];renderCart();renderProducts();}const q=e.target.closest('[data-quantity]');if(q){if(Number(q.dataset.delta)>0&&remaining(q.dataset.quantity,cart,products)<=0)return;const next=products.find(p=>p.id===q.dataset.quantity)?.isProposal?changeProposalCart(cart,products,q.dataset.quantity,(cart[q.dataset.quantity]||0)+Number(q.dataset.delta)):cartChange(cart,products,q.dataset.quantity,(cart[q.dataset.quantity]||0)+Number(q.dataset.delta));if(!next){toast('Tilvalget krever flere av hovedproduktet. Reduser tilvalget først, eller legg til flere.');return;}cart=next;if(!cart[q.dataset.quantity])delete cartLinks[q.dataset.quantity];renderCart();renderProducts();}});
['openCart','help'].forEach(id=>el(id)?.addEventListener('click',openCart));function openCustomRequest(){if(purpose==='jul'){el('occasion').value='Fest og sesong';el('occasion').dispatchEvent(new Event('change',{bubbles:true}));}if(purpose==='produksjon'){el('occasion').value='Foto, film og reklame';el('occasion').dispatchEvent(new Event('change',{bubbles:true}));}if(!Object.keys(cart).length&&!sofaSetups.length){openShortRequest();return;}customRequest.active=true;saveCustomRequest();renderCart();openCart();el('customRequestText').focus();}el('closingHelp').addEventListener('click',openCustomRequest);el('catalogHelp').addEventListener('click',openCustomRequest);document.addEventListener('click',event=>{if(event.target.closest('[data-catalog-custom]')){openCustomRequest();return;}if(!event.target.closest('[data-package-custom]'))return;const area=purpose==='alle'?'': ' til '+purposes.find(p=>p.id===purpose).label.toLocaleLowerCase('nb-NO');const message='Jeg ønsker en tilpasset ferdig pakke'+area+'.'+(purpose==='bedrift'?' Leiepris og eventuell kjøpspris etter leieperioden avklares når leietilbudet utarbeides.':'');if(!customRequest.text.includes(message))customRequest.text=[customRequest.text,message].filter(Boolean).join('\n\n');openCustomRequest();});el('housingStylingHelp').addEventListener('click',()=>{const message='Jeg ønsker tilbud på fullstyling eller delstyling til boligfoto og visning.';if(!customRequest.text.includes(message))customRequest.text=[customRequest.text,message].filter(Boolean).join('\n\n');openCustomRequest();});document.addEventListener('click',event=>{if(event.target.closest('[data-custom-request]'))openCustomRequest();});el('customRequestText').addEventListener('input',()=>{editedCustom=true;customRequest.text=el('customRequestText').value;el('customRequestText').setCustomValidity('');saveCustomRequest();});el('removeCustomRequest').addEventListener('click',()=>{editedCustom=false;customRequest={active:false,text:''};el('customRequestText').value='';el('customRequestText').dispatchEvent(new Event('change',{bubbles:true}));saveCustomRequest();renderCart();el('cart').querySelector('[data-close]').focus();});document.querySelectorAll('[data-occasion]').forEach(a=>a.addEventListener('click',()=>{if(a.dataset.occasion==='Event og selskap'||a.dataset.occasion==='Messe og stand'){purpose=a.dataset.occasion==='Event og selskap'?'event':'messe';writePurpose();}}));
for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
function refreshPeriodSelection(){void refreshReservedStock();const detail=el('detail');if(detail?.open)refreshSelection();if(el('modules')?.open)renderModuleBuilder();if(el('wall')?.open)refreshWall();for(const section of document.querySelectorAll('[data-product-rental-period]'))mountProductRentalPeriod(section.parentElement,{isPurchase:()=>el('businessAcquisition')?.value==='buy'});}
const today=new Date();const localDate=osloToday(today);el('start').min=localDate;el('end').min=localDate;el('start').addEventListener('change',()=>{el('start').min=osloToday();el('end').min=el('start').value||osloToday();el('end').max=el('start').value?addDateDays(el('start').value,MAX_RENTAL_DAYS-1):'';el('end').setCustomValidity('');renderCart();renderProducts();refreshPeriodSelection();});el('end').addEventListener('input',()=>{el('end').setCustomValidity('');renderCart();renderProducts();refreshPeriodSelection();});
function exportRentalPriceLines(d){if(!needsRentalDates())return ['','KJØPSPRIS','Pris avklares i tilbudet. Ingen leieperiode eller leiesum.'];const quote=rentalEstimate(rentalBasket(),products,d.start,cartPricingEnd(d.start,d.end));return ['','VEILEDENDE LEIEPRIS','Leieformål: '+pricingScopeLabel()+' · inkl. mva.','Antall leiedøgn: '+quote.days,'Leiesum: '+(customRequest.active||hasQuotedPackage()||quote.hasUnpriced?'Avklares i tilbud':money(quote.total)),...quote.lines.map(line=>`${line.quantity} × ${line.name}: ${line.plan?planText(line.plan)+' per enhet = '+money(line.plan.total*line.quantity):'Pris på forespørsel'}`),...(quote.saving>0?['Besparelse mot døgnpris: '+money(quote.saving)]:[]),'Leiepris beregnes kun for leieobjektene. Transport, oppsett og eventuelt kjøp avklares i tilbudet.'];}
el('requestForm').addEventListener('submit',async e=>{e.preventDefault();if(!hasQuotedPackage())await discount?.refresh(true);if(customRequest.active&&!customRequest.text.trim()){el('customRequestText').setCustomValidity('Beskriv hva du ønsker å leie.');el('customRequestText').reportValidity();return;}const requirementError=rentalModuleRequirementError(rentalBasket(),products)||addonRequirementError(cart,products);if(requirementError){el('result').textContent=requirementError;return;}el('end').setCustomValidity('');if(needsRentalDates()){try{validateRentalPeriod(el('start').value,el('end').value);}catch(error){el('result').textContent=error.message;return;}}const d=Object.fromEntries(new FormData(e.target));if(!Object.keys(cart).length&&!customRequest.active&&!d.notes.trim()){el('result').textContent='Legg til et møbel, eller beskriv hva du trenger i feltet «Andre ønsker eller praktisk informasjon».';return;}const lines=['KONSEPTUELL – LEIEFORESPØRSEL','Uforpliktende forespørsel.','',...(needsRentalDates()?[`Leieperiode: ${d.start} til ${d.end}`]:[]),...(Object.keys(purchaseBasket()).length?['Forventet leveringstid: 2–3 uker. Levering kan skje tidligere. Vi bekrefter leveringsdatoen i ordrebekreftelsen.']:[]),`Leieformål: ${d.occasion}`,'','ØNSKET UTVALG',...packageExportLines(),...products.filter(p=>loosePackageBasket()[p.id]).map(p=>`${loosePackageBasket()[p.id]} × ${p.name} (${p.material})${businessChoices[p.id]?"\n  Ønske: "+acquisitionLabels[businessChoices[p.id]]:""}${isWall(p)?"\n  Stylistens sammensetning. Størrelser og plassering kan variere; helhetsuttrykket beholdes.":""}${p.includes?"\n  Innhold per pakke: "+p.includes.join("; "):""}`),...sofaSetups.map((setup,i)=>`${setupLabel(setup,i)} – ${setup.series}\n  ${setupText(setup)}\n  ${setup.textileId?'Tekstilpakke med puter, eventuelt pledd og bildeoppskrift':'Uten tekstilpakke'}`),...(customRequest.active?['','TILPASSET FORESPØRSEL',customRequest.text.trim(),'Pris på forespørsel']:[]),'','KJØP OG KJØPSMULIGHET',...products.filter(p=>cart[p.id]&&businessChoices[p.id]).map(p=>`${cart[p.id]} × ${p.name}: ${acquisitionLabels[businessChoices[p.id]]}. Kjøpspris for fast innhold: ${packagePurchasePrice(p,cart[p.id])===null?'Avklares i tilbudet':money(packagePurchasePrice(p,cart[p.id]))}`),'For leie med kjøpsmulighet avtales kjøpsprisen før leieperioden starter. Betalt leie kommer i tillegg til kjøpesummen. Ved tilpasset innhold oppgis leiepris og kjøpspris når leietilbudet utarbeides.',...exportRentalPriceLines(d),...(hasQuotedPackage()?[]:discount?.lines()||[]),'','TILVALG',...Object.entries(cartLinks).filter(([id])=>withoutSofas(cart,sofaSetups)[id]&&!isWall(products.find(p=>p.id===id))).map(([id,link])=>`${products.find(p=>p.id===id)?.name||id}${cart[link.parentId]?' – til '+(products.find(p=>p.id===link.parentId)?.name||'produktet'):''}: ${(Array.isArray(link.choices)?link.choices:[]).map(c=>c.quantity+' sett, '+c.color+(c.duvets?', '+c.duvets:'')).join('; ')}`),'','STYLING',`Ønsker stylist: ${d.stylist?'Ja – ønsker tilbud på oppsett og styling':'Nei'}`,`Ønsker til styling: ${d.stylist?(d.stylingNotes||'Ikke oppgitt'):'Ikke aktuelt'}`,'Styling prises separat i tilbudet.','','KONTAKT',`Navn: ${d.name}`,`E-post: ${d.email}`,`Telefon: ${d.phone}`,`Firma: ${d.company}`,'',`Transport: ${d.delivery}`,...rentalDeliveryExport(),...(d.rentalTermsAccepted?[`Leiebetingelser godkjent: ${d.rentalTermsAccepted}`,`Tidspunkt: ${new Date().toISOString()}`]:[]),`Sted: ${d.address}`,'',`Beskrivelse: ${d.notes}`,'','Pris, tilgjengelighet, levering og retur må avklares i tilbudet.'];const button=e.target.querySelector('[type="submit"]');button.disabled=true;el('result').textContent='Sender forespørselen …';try{const sent=await submitEnquiry(e.target,{kind:'rental',basket:cart,customRequest:customRequest.active,lines,businessChoices,packageGroups,cartLinks,rentalSofas:sofaSetups,deliveryToken:rentalDeliveryReceipt(),discountCode:discount?.code()||''});const email=d.email;enquiryCompleted=true;enquiryFlow.clearDraft();discount?.clear();cart={};cartLinks={};packageGroups=[];sofaSetups=[];businessChoices={};customRequest={active:false,text:''};saveCustomRequest();renderCart();showEnquiryConfirmation({reference:sent.reference,kind:'rental',email,receipt:sent.receipt});}catch(error){el('result').textContent=error.message;}finally{button.disabled=false;}});
el('stylingOptions').hidden=!el('stylist').checked;el('stylist').addEventListener('change',()=>{el('stylingOptions').hidden=!el('stylist').checked;});el('stylingHelp').addEventListener('click',()=>{el('stylist').checked=true;el('stylingOptions').hidden=false;openCart();});
el('year').textContent=today.getFullYear();
installProductLinks('rent',()=>products,()=>({bruk:purpose,prisbruk:rentalScopeConfirmed?rentalScope:'',basket:cart}));
function sameBasket(a,b){const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(id=>Object.hasOwn(b,id)&&a[id]===b[id]);}
async function loadCatalog(){try{let data=readInitialCatalog(document);if(!data){const r=await fetch('/api/catalog',{cache:'no-store',signal:AbortSignal.timeout(12000)});if(!r.ok)throw new Error('Kunne ikke laste katalogen');data=await r.json();}configureSiteSettings(data.settings);catalogManualOrder=data.settings?.catalogOrder||[];catalogLoaded=true;catalogProducts=data.products.filter(p=>p.rentalEnabled!==false);products=applyRentalScope(catalogProducts,rentalScope);syncCatalogCategories();if(!['Alle','Enkeltprodukter'].includes(filter)&&!getSiteSettings().categories.some(c=>c.id===filter))filter='Alle';configureBusinessPackages(products);renderPricingScope();businessChoices=cleanBusinessChoices(businessChoices);const normalized=normalizeBasket(cart,products);let changed=!sameBasket(normalized,cart);const restored=savedSofas===null?migrateSofas(normalized,products,cartLinks):restoreSofas(normalized,savedSofas,products);cart=restored.cart;sofaSetups=restored.setups;changed=changed||!sameBasket(cart,normalized);savedSofas=sofaSetups;livingPackage=products.find(p=>p.id==='stuepakke'&&isReadyPackage(p))||products.find(p=>isReadyPackage(p)&&(p.components||[]).some(c=>products.find(x=>x.id===c.id)?.type==='sofa'))||null;el('adminLink').hidden=false;if(!isEnquiryPage){const featured=document.querySelector('.package-feature'),featuredPackage=products.find(isReadyPackage);featured.hidden=!featuredPackage;if(featuredPackage){const button=featured.querySelector('[data-detail]');button.dataset.detail=featuredPackage.id;button.textContent='Se '+featuredPackage.name+' ↗';featured.querySelector('div>p:not(.eyebrow)').textContent=featuredPackage.description;const photo=featured.querySelector('figure img');photo.src=featuredPackage.image||'assets/hero.jpg';photo.alt=featuredPackage.name;featured.querySelector('figcaption').textContent=isKiPhoto(featuredPackage.image)?kiDisclosure:featuredPackage.isExample?'Bildet viser et eksempel':'';featured.querySelector('div>p.hint').textContent=featuredPackage.isProposal?'Velg antall personer og tilpass forslaget.':'Velg antall pakker og eventuelle tilvalg.';}}el('catalogStatus').textContent='';if(isEnquiryPage&&!Object.keys(cart).length&&!sofaSetups.length){openShortRequest(true);return;}renderProducts();renderCart();if(isEnquiryPage)ensureRentalUsage(()=>{renderPricingScope();renderCart();});if(changed)toast('Kurven er tilpasset gjeldende beholdning og gyldige moduloppsett.');restoreCatalogPosition();checkPackagePurpose();const selectedId=new URL(location.href).searchParams.get('produkt');if(isProductPage||selectedId){const selected=products.find(p=>p.active&&!p.deletedAt&&p.id===selectedId);if(!selected)productPageError('Dette produktet er ikke tilgjengelig for leie. Se resten av utvalget.');else if(selected.moduleSeries)openModuleBuilder(selected.moduleSeries,new URL(location.href).searchParams.get('oppsett')||'');else if(isWall(selected))openWall(selected.id);else openProduct(selected);}}catch{enquiryFlow.fail();productPageError('Produktet kunne ikke lastes. Prøv å laste siden på nytt.');el('catalogStatus').innerHTML='Utvalget kunne ikke lastes. <button class="text-button" id="retryCatalog">Prøv igjen</button>';el('retryCatalog').onclick=loadCatalog;}}
Promise.resolve().then(loadCatalog).then(()=>refreshReservedStock());

document.addEventListener('change',e=>{if(e.target.closest('#detailContent')&&(['productQuantity','addonQuantity','businessAcquisition'].includes(e.target.id)||['productAddon','packageAddon','packageAddonWine','packageAddonCount'].includes(e.target.name)))refreshSelection();});document.addEventListener('input',e=>{if(e.target.name==='packageAddonCount'){e.target.dataset.edited='yes';refreshSelection();}else if(['productQuantity','addonQuantity'].includes(e.target.id))refreshSelection();});

document.addEventListener('change',e=>{if(e.target.name==='moduleTextileChoice'){moduleTextile=Boolean(e.target.value);renderModuleBuilder();}});

let wallSelection='',wallGroup='Bildevegg';
function wallGroups(){return [...new Set(products.filter(isWall).map(p=>p.wallGroup))];}
function wallProducts(group=wallGroup){return products.filter(p=>isWall(p)&&p.wallGroup===group).sort((a,b)=>(a.wallOrder||0)-(b.wallOrder||0)||a.name.localeCompare(b.name,'nb'));}
function wallSketch(p){return frameSketch(p.wallFrames?.length?p.wallFrames:presetFrames('gallery'),'Skisse: '+p.name);}
function wallCard(group){const variants=wallProducts(group),cover=variants.find(p=>p.wallCover)?.wallCover||variants[0]?.image||'/assets/bildevegg-illustrasjon-hvit.png',from={price:Math.min(...variants.map(p=>p.price)),weekPrice:Math.min(...variants.map(p=>p.weekPrice)),monthPrice:Math.min(...variants.map(p=>p.monthPrice))};return `<article class="wall-card"><button class="product-art" data-wall="${html(group)}" aria-label="Velg ${html(group.toLowerCase())}"><span>BILDER · ILLUSTRASJON</span>${rentalStatusBadge(rentalGroupRentedOut(variants))}<img src="${html(cover)}" alt="Illustrasjon av bildevegg">${isKiPhoto(cover)?'<span class="illustration-badge ki-disclosure">'+kiDisclosure+'</span>':''}</button><div class="product-meta"><div><h3>${html(group==='Bildevegg'?'Bildevegg satt sammen av stylist':group)}</h3><p>Velg oppsett – stylisten setter sammen helheten</p></div><button class="button dark module-build-button" data-wall="${html(group)}">Velg din bildevegg ↗</button></div><p class="stock-note">Fra-priser per bildevegg. Stylisten setter sammen helheten.</p>${rateGrid(from)}</article>`;}
function openWall(id='',group=''){const target=products.find(p=>isWall(p)&&p.id===id)||products.find(p=>isWall(p)&&(!group||p.wallGroup===group));if(!target)return;if(!isProductPage){navigateProduct(target.id,'rent',{bruk:purpose,prisbruk:rentalScopeConfirmed?rentalScope:''});return;}selectPageProduct(target,'rent',{bruk:purpose,prisbruk:rentalScopeConfirmed?rentalScope:''});if(!ensureRentalUsage(()=>openWall(id,group)))return;const chosen=products.find(p=>isWall(p)&&p.id===id);wallGroup=chosen?.wallGroup||group||wallGroups()[0];wallSelection=chosen?.id||wallProducts()[0]?.id;if(!wallSelection)return;el('wallQuantity').value='1';el('wallLayouts').innerHTML=rentalWallView(rentalOptionsContext(),wallSelection).layouts;refreshWall();if(el('cart').open)el('cart').close();showSurface(el('wall'),target.name);}
function refreshWall(){mountProductRentalPeriod(el('wallSummary').parentElement,{before:el('wallSummary')});const view=rentalWallView(rentalOptionsContext(),wallSelection,Number(el('wallQuantity').value));el('wallSummary').innerHTML=view.summary;el('addWall').disabled=!view.valid;}
document.addEventListener('click',e=>{const button=e.target.closest('[data-wall]');if(button)openWall('',button.dataset.wall);});
document.addEventListener('change',e=>{if(e.target.name==='wallLayout'){wallSelection=e.target.value;const p=products.find(p=>p.id===wallSelection);if(p)selectPageProduct(p,'rent',{bruk:purpose,prisbruk:rentalScope});}else if(e.target.id!=='wallQuantity')return;refreshWall();});
el('wallQuantity').addEventListener('input',refreshWall);
el('addWall').addEventListener('click',()=>{const p=products.find(p=>p.id===wallSelection),q=Number(el('wallQuantity').value);if(!p||!Number.isInteger(q)||q<1||q>remaining(p.id,cart,products))return;cart[p.id]=(cart[p.id]||0)+q;const previous=Array.isArray(cartLinks[p.id]?.choices)?cartLinks[p.id].choices:[];cartLinks[p.id]={parentId:'',choices:[...previous,{quantity:q,color:'Stylistens sammensetning'}]};renderProducts();renderCart();closeSurface(el('wall'));if(isProductPage)refreshWall();addedNotice('Bildeveggen er lagt til. Du kan legge til en annen.');});

document.addEventListener('change',e=>{if(e.target.id==='tableSize'){const p=oakTables().find(t=>t.id===e.target.value);if(p)openProduct(p);}});

document.addEventListener('change',event=>{if(!['requestTableStylist','tableStylistOccasion'].includes(event.target.id))return;syncTableStyling();refreshSelection();});

document.addEventListener('click',event=>{const button=event.target.closest('[data-table-styling]');if(!button)return;const base=products.find(p=>p.id===button.dataset.tableStyling);if(!base)return;openProduct(base);document.querySelector('.styling-inspiration')?.setAttribute('open','');document.querySelector('.table-styling')?.scrollIntoView({block:'start'});el('requestTableStylist')?.focus({preventScroll:true});});

document.addEventListener('change',event=>{if(event.target.id!=='christmasTreeSize')return;const pack=christmasTreePackages().find(p=>p.id===event.target.value);if(pack)openProduct(pack);});

document.addEventListener('change',event=>{const select=event.target.closest('[data-business-mode]');if(!select)return;const id=select.dataset.businessMode;if(!businessPackageIds.has(id)||!cart[id])return;businessChoices[id]=acquisitionMode(select.value);renderCart();});

document.addEventListener('click',event=>{const button=event.target.closest('[data-business-custom]');if(!button)return;const p=products.find(p=>p.id===button.dataset.businessCustom);if(!p||!businessPackageIds.has(p.id))return;const message='Jeg ønsker en tilpasset bedriftsløsning med utgangspunkt i '+p.name+'. Jeg ønsker leie med kjøpsmulighet etter leieperioden. Leiepris og kjøpspris avklares når leietilbudet utarbeides.';if(!customRequest.text.includes(message))customRequest.text=[customRequest.text,message].filter(Boolean).join('\n\n');closeSurface(el('detail'));openCustomRequest();});

function rentalCardTitle(p){return p.category==='Belysning'&&rentalVariants(p,products).length>1?variantFields(p).variantGroup:productTitle(p);}
function rentalColourChoices(...args){return rentalOptions().rentalColourChoices(...args);}
function productVariantOptions(...args){return rentalOptions().productVariantOptions(...args);}
document.addEventListener('click',event=>{const button=event.target.closest('[data-rental-colour]');if(!button)return;const next=products.find(p=>p.id===button.dataset.rentalColour);if(!next||!rentalVariants(next,products).some(p=>p.id===next.id))return;const quantity=el('detail').open?Number(el('productQuantity')?.value)||1:1;openProduct(next);el('productQuantity').value=Math.max(1,Math.min(quantity,remaining(next.id,cart,products)));refreshSelection();});


discount=mountDiscount(el('discountCode'),()=>({mode:'rent',basket:rentalBasket(),start:el('start').value,end:cartPricingEnd(),scope:rentalScope}),{onChange:renderSubmitSummary});
if(isEnquiryPage){
 const coupon=el('discountCode'),terms=el('rentalTermsLabel');
 if(terms){
  const disclosure=document.createElement('details'),summary=document.createElement('summary');
  summary.textContent='Har du en rabattkode?';
  disclosure.open=Boolean(discount.code());
  disclosure.append(summary,...coupon.childNodes);
  coupon.append(disclosure);
  terms.before(coupon);
 }
}


const requestStylistHint=document.querySelector('.styling-choice>.hint');if(requestStylistHint)requestStylistHint.textContent=stylistProvider+' Vi hjelper med møblene og dekoren du leier. Tjenesten prises separat i tilbudet.';

async function refreshReservedStock({force=false}={}){
 if(!catalogLoaded)return;
 const start=el('start')?.value,end=el('end')?.value,key=start+'|'+end;
 if(key===reservationKey&&!force)return;reservationKey=key;const request=++reservationRequest;
 if(isEnquiryPage&&enquiryStock?.key!==key){enquiryStock=null;updateStockWarnings();}
 if(!start||!end||end<start){products=applyRentalScope(catalogProducts,rentalScope);renderProducts();return;}
 try{const response=await fetch('/api/rental-availability?'+new URLSearchParams({start,end}),{cache:'no-store',signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error();const data=await response.json();if(request!==reservationRequest)return;
 const adjusted=catalogProducts.map(p=>({...p,unavailable:(p.unavailable||0)+(data.reserved[p.id]||0)}));if(isEnquiryPage){enquiryStock={key,products:applyRentalScope(adjusted,rentalScope)};updateStockWarnings();return;}
 products=applyRentalScope(adjusted,rentalScope);for(const p of products){p.maxQuantity=remaining(p.id,{},products);if(!p.isService&&p.maxQuantity===0)p.rentalRentedOut=true;}
 renderProducts();if(el('detail')?.open)refreshSelection();if(el('modules')?.open)renderModuleBuilder();if(el('wall')?.open)refreshWall();
 }catch{if(request===reservationRequest)reservationKey='';}
}

document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refreshReservedStock({force:true});});
addEventListener('pageshow',event=>{if(event.persisted)void refreshReservedStock({force:true});});
