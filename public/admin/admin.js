import {reviewEnglish,changedCopy} from './english-editor.js';
import {productRows} from '../english-records.js';
import {currentEnglish} from '../english-fields.js';
import {automaticPhotoText,uploadPhotoName} from '../automatic-product-photo.js?v=brand20261216';
const autoDescriptions=new Set();
import {mountFilenameReview} from './filename-review.js?v=allphotos20261216';
import {applyNewRentalPurposes} from '/new-rental-purposes.js';
import {approvedAlt,missingPhotos,photoAlt} from '../product-image-descriptions.js';
import {mountDescriptionReview} from './description-review.js?v=brand20261216';
import {productPreview} from './product-preview.js?v=pakkeinnhold1';
import './navigation.js?v=mobilmeny2';
import {foldProductSearch} from '../product-brand.js';
import {dimensionFields} from '../product-dimensions.js?v=optionimages20261108';
import {mountWorkflow,refreshWorkflow,packageCapacity,selectPanel,syncPanels} from './workflow.js?v=products-c0a30db';
import {addonBuyoutPrice} from '/buyout-model.js?v=longrent20261026';
import {purposeOrderScopes,validatePurposeOrder} from '/purpose-order-model.js?v=production20261107';
import {inheritsPackageAddons,packageAddonChoices} from '/package-addon-model.js?v=launch20261024';
import {isServiceOffering,serviceFields} from '/service-model.js?v=launch20261024';
import {getSiteSettings,configureSiteSettings,categoryLabel,subcategoryLabel} from '/site-settings.js?v=produktvalg2';
import {isKiPhoto} from '/image-provenance.js?v=fest20261114';
import {subcategoryOptions,productSubcategory} from '/catalog-subcategories.js?v=fest20261114';
import {mountRecommendationEditor} from './recommendations.js?v=fest20261114';
import {salesEnabled} from '/sales-model.js?v=fest20261114';
import {rentalPricingMode,resolvedRentalRates,rentalRateSets} from '/rental-pricing-model.js?v=fest20261114';
import {variantFields,linkVariantProducts,compatibleVariants} from '/product-variants.js?v=fest20261114';
import {purposes,includedByCategory,matchesPurpose} from '/rental-purpose-model.js?v=produktvalg2';
import {businessPurchaseEnabled,packagePurchaseBreakdown} from '/business-purchase-model.js';
import {isTablewareRental} from '/catalog-model.js?v=longrent20261026';
import {presetFrames,frameSketch,isWall} from '/wall-model.js?v=launch20261024';
const el=id=>document.getElementById(id),escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let products=[],revision=0,selected=null,dirty=false,saving=false,tab='products',media=[],mediaTarget='image',uploading=false;
let componentPriceDrafts={},variantLinks=new Map(),pricingModeTouched=false;
let trashLoading=false;
let warehouseCreationId='';
function syncWarehouseStock(product=selected){
 const creating=!!product&&product.id===warehouseCreationId,managed=!!product?.qrStock;
 const stock=el('objectStock'),unavailable=el('objectUnavailable');
 stock.readOnly=managed;
 unavailable.readOnly=creating||managed;
 let note=el('warehouseStockNote');
 if(!note){note=document.createElement('p');note.id='warehouseStockNote';note.className='hint';el('stockFields').append(note);}
 note.textContent=creating?'Antall dere eier blir antall QR-etiketter. Nye enheter settes til Holdt tilbake.':managed?'Styres av QR-lager.':'Manuell beholdning';
 if(managed){
   const link=document.createElement('a');
   link.href='/styling/index.html?produkt='+encodeURIComponent(product.id);
   link.textContent='Endre beholdning i Styling og lager';
   note.append(' ',link);
 }
}
let categoryFilter='Alle',subcategoryFilter='';try{categoryFilter=sessionStorage.getItem('konsept-admin-category-v1')||'Alle';subcategoryFilter=sessionStorage.getItem('konsept-admin-subcategory-v1')||'';}catch{}
if(categoryFilter!=='Alle')el('searchAll').checked=false;
try{el('stockOnly').checked=sessionStorage.getItem('konsept-admin-stock-only-v1')==='true';}catch{}
mountWorkflow();
const kind=p=>isWall(p)?'wall':p.isPackage?'package':p.moduleSeries?'module':p.addonOnly?'addon':isServiceOffering(p)?'service':'product';
let productChanged=false;
function setDirty(value=true,englishOnly=false){if(!englishOnly)productChanged=value;dirty=value;el('dirty').hidden=!value;}
async function api(url,options){const r=await fetch(url,options);let data;try{data=await r.json();}catch{throw Error('Serveren svarte ikke som forventet. Prøv igjen.');}if(r.status===401){location.href='/admin/login';throw Error('Logg inn på nytt.');}if(!r.ok)throw Error(data.error||'Kunne ikke fullføre.');return data;}
function isBedSet(p){return p.isPackage&&p.components?.some(c=>c.id==='obj_41926e1953e546398f78ac60eeaf68a3');}
function adminCategory(p){return isBedSet(p)?'Senger':isTablewareRental(p,products)?'Servise':p.category;}
function matchesArea(p,area=tab){return !p.deletedAt&&(area==='all'?true:area==='services'?isServiceOffering(p):area==='walls'?isWall(p):area==='packages'?p.isPackage&&!isBedSet(p)&&!isTablewareRental(p,products):!isServiceOffering(p)&&!isWall(p)&&(!p.isPackage||isBedSet(p)||isTablewareRental(p,products)));}
function syncArea(){el('workspaceTitle').textContent=document.querySelector('[data-tab="'+tab+'"]')?.textContent||'Produkter';el('stockOnlyLabel').hidden=!['products','all'].includes(tab);for(const b of document.querySelectorAll('[data-tab]')){const active=b.dataset.tab===tab;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));}el('mediaPanel').hidden=tab!=='media';el('trashPanel').hidden=tab!=='trash';el('catalogPanel').hidden=['media','trash'].includes(tab);el('wallExplanation').hidden=tab!=='walls';el('packageExplanation').hidden=tab!=='packages';el('newObject').hidden=!['products','all'].includes(tab);el('newService').hidden=tab!=='services';el('newPackage').hidden=tab!=='packages';el('newWall').hidden=tab!=='walls';el('adminCategoryPanel').hidden=tab!=='products';el('newObject').textContent=categoryFilter==='Alle'?'+ Nytt produkt':'+ Nytt produkt i '+categoryFilter;}
function rememberCategory(){try{sessionStorage.setItem('konsept-admin-category-v1',categoryFilter);sessionStorage.setItem('konsept-admin-subcategory-v1',subcategoryFilter);}catch{}}
function matchesStockFilter(p){return !['products','all'].includes(tab)||!el('stockOnly').checked||(!p.isPackage&&!p.isService&&!isServiceOffering(p)&&!isWall(p)&&Number(p.stock||0)-Number(p.unavailable||0)>0);}
function adminThumbnail(p){
 const source=p.image||p.wallCover||'';
 const src=/^\/media\/[a-f0-9]{32}$/.test(source)?source+'?thumb=320':source;
 return '<span class="admin-item-thumbnail" aria-hidden="true">'+(src?'<img src="'+escape(src)+'" alt="" width="64" height="64" loading="lazy" decoding="async">':'<span>Uten bilde</span>')+'</span>';
}
function modifiedTime(p){return Date.parse(p.updatedAt)||0;}
function availableStock(p){
 if(p.isService||isServiceOffering(p)||p.isPackage||isWall(p))return null;
 return Math.max(0,(p.stock||0)-(p.unavailable||0));
}
function visibleItems(){
 const query=foldProductSearch(el('adminSearch').value);
 const area=query&&el('searchAll').checked?'all':tab;
 const stock=el('filterStock').value,type=el('filterKind').value;
 const globalSearch=Boolean(query&&el('searchAll').checked);
 return products.filter(p=>{
   const category=adminCategory(p),sub=productSubcategory(p),available=availableStock(p);
   return matchesArea(p,area)&&(globalSearch||categoryFilter==='Alle'||category===categoryFilter)&&
     (globalSearch||categoryFilter==='Alle'||!subcategoryFilter||sub===subcategoryFilter)&&(!type||kind(p)===type)&&
     (!stock||stock==='ready'&&available>0||stock==='empty'&&available===0||stock==='variable'&&available===null)&&
     matchesStockFilter(p)&&matchesWorkflowFilter(p)&&foldProductSearch([p.name,p.brand,p.id,categoryLabel(category),sub,subcategoryLabel(category,sub),p.serviceGroup||p.variantGroup||p.moduleSeries||p.wallGroup].join(' ')).includes(query);
 });
}
function sortRows(rows){
 const order=el('listSort').value;
 const price=p=>{const rates=resolvedRentalRates(p,products);return rates.priceOnRequest?Infinity:rates.price;};
 const values=new Map(rows.map(p=>[p.id,order==='price'?price(p):order==='stock'?-(availableStock(p)??-1):order==='updated'?-modifiedTime(p):0]));
 return rows.sort((a,b)=>values.get(a.id)-values.get(b.id)||a.name.localeCompare(b.name,'nb',{numeric:true}));
}
function updateFilterChoices(){
 el('filterStock').value=el('stockOnly').checked?'ready':el('filterStock').value;
 const scope=products.filter(p=>matchesArea(p,el('searchAll').checked&&el('adminSearch').value?'all':tab));
 const cats=[...new Set(scope.map(adminCategory).concat(categoryFilter))].filter(c=>c&&c!=='Alle').sort();
 const subs=[...new Set(scope.filter(p=>adminCategory(p)===categoryFilter).map(p=>productSubcategory(p)).concat(subcategoryFilter))].filter(Boolean).sort();
 el('filterCategory').replaceChildren(new Option('Alle kategorier','Alle'),...cats.map(c=>new Option(categoryLabel(c),c)));
 el('filterCategory').value=categoryFilter;
 el('filterSubcategory').replaceChildren(new Option('Alle underkategorier',''),...subs.map(c=>new Option(subcategoryLabel(categoryFilter,c),c)));
 el('filterSubcategory').value=subcategoryFilter;el('filterSubcategory').disabled=!subs.length;
}
function productRow(p){
 const preview=productPreview(p,products);
 const rates=resolvedRentalRates(p,products),count=availableStock(p),sub=productSubcategory(p);
 const missing=missingPhotos(p).length;
 const price=rates.priceOnRequest?'Pris på forespørsel':rates.price.toLocaleString('nb')+(p.rentalPricingMode==='fixed'?' kr/sesong':p.rentalPricingMode==='period'?' kr/leieperiode':' kr/døgn');
 const category=categoryLabel(adminCategory(p))+(sub?' · '+subcategoryLabel(adminCategory(p),sub):'');
 return '<div class="product-row '+(p.id===selected?.id?'selected':'')+'"><button class="admin-item" type="button" data-edit="'+escape(p.id)+'">'+adminThumbnail(p)+'<span class="admin-item-copy"><strong>'+escape(p.name)+'</strong><small>'+escape(category)+'</small><small>'+escape(price)+' · '+(count===null?'Antall avklares':count+' ledige')+' · '+(p.active?'Publisert':'Skjult')+'</small>'+(missing?'<small>Mangler bildebeskrivelse ('+missing+')</small>':'')+'</span></button>'+
   '<details class="row-actions"><summary aria-label="Handlinger for '+escape(p.name)+'">⋯</summary><button type="button" data-edit="'+escape(p.id)+'">Rediger produkt</button>'+(preview?'<a target="_blank" rel="noopener" href="'+escape(preview.url)+'">'+escape(preview.label)+'</a>':'')+'</details></div>';
}
function renderCategories(){el('adminCategoryHint').textContent=el('stockOnly').checked?'Tallene viser produkter med lager, inkludert skjulte produkter.':'Tallene inkluderer synlige og skjulte produkter. Velg en kategori for å finne, opprette eller slette produkter.';const items=products.filter(p=>matchesArea(p,'products')&&matchesStockFilter(p)).map(p=>({...p,category:adminCategory(p)})),categories=[...new Set([...el('objectCategory').options].map(o=>o.value).filter(c=>c!=='Pakker').concat(items.map(p=>p.category)))];const choices=['Alle',...categories.filter(c=>c===categoryFilter||items.some(p=>p.category===c))];el('adminCategories').innerHTML=choices.map(category=>`<button type="button" data-admin-category="${escape(category)}" aria-pressed="${categoryFilter===category}"><span>${escape(categoryLabel(category))}</span><small>${category==='Alle'?items.length:items.filter(p=>p.category===category).length}</small></button>`).join('');el('newObject').textContent=categoryFilter==='Alle'?'+ Nytt produkt':'+ Nytt produkt i '+categoryFilter;}
function renderSubcategories(){
 const items=products.filter(p=>matchesArea(p,'products')&&matchesStockFilter(p)&&adminCategory(p)===categoryFilter);
 const found=new Set(items.map(p=>productSubcategory(p)).filter(Boolean));
 const types=[...new Set([...subcategoryOptions(categoryFilter),...found])].filter(type=>found.has(type)||type===subcategoryFilter);
 const panel=el('adminSubcategoryPanel');
 panel.hidden=tab!=='products'||categoryFilter==='Alle'||!types.length||!!(el('adminSearch').value.trim()&&el('searchAll').checked);
 el('adminSubcategoriesTitle').textContent='Underkategorier i '+categoryLabel(categoryFilter).toLocaleLowerCase('nb');
 el('adminSubcategories').innerHTML=['',...types].map(type=>`<button type="button" data-admin-subcategory="${escape(type)}" aria-pressed="${subcategoryFilter===type}"><span>${escape(type?subcategoryLabel(categoryFilter,type):'Alle i kategorien')}</span><small>${type?items.filter(p=>productSubcategory(p)===type).length:items.length}</small></button>`).join('');
}
function selectVisible(){const items=sortRows(visibleItems()),p=items[0];if(p)edit(p);else{selected=null;el('objectForm').hidden=true;el('emptyEditor').hidden=false;list();}}
function list(){const chosen=sortRows(visibleItems());renderCategories();renderSubcategories();el('adminListCount').textContent=chosen.length+' '+(tab==='packages'?(chosen.length===1?'pakke':'pakker'):tab==='walls'?'bildeveggoppsett':tab==='services'?'tjenester':chosen.length===1?'produkt':'produkter')+(tab==='products'&&categoryFilter!=='Alle'?' i '+(subcategoryFilter?subcategoryLabel(categoryFilter,subcategoryFilter):categoryLabel(categoryFilter)).toLocaleLowerCase('nb'):'');if(el('adminSearch').value.trim()&&el('searchAll').checked)el('adminListCount').textContent=chosen.length+' treff i hele katalogen';updateFilterChoices();
 const offset=el('objectList').scrollTop;
 el('objectList').innerHTML=chosen.map(productRow).join('')||'<p class="hint">Ingen produkter i dette utvalget.</p>';
 el('objectList').scrollTop=offset;
}
function catalogTabFromUrl(){
 const value=new URL(location.href).searchParams.get('tab');
 return Array.from(document.querySelectorAll('[data-tab]')).some(b=>b.dataset.tab===value)?value:'products';
}
let catalogLocation=location.href;
function switchTab(next, record=true){
 if(dirty)return leave(()=>switchTab(next,record));
 if(record&&next!==tab){
  const url=new URL(location.href);
  for(const key of ['product','new','konto'])url.searchParams.delete(key);
  if(next==='products')url.searchParams.delete('tab');else url.searchParams.set('tab',next);
  window.history.pushState(null,'',url);
 }
 catalogLocation=location.href;
 categoryFilter='Alle';subcategoryFilter='';document.body.classList.remove('editing-product');setDirty(false);tab=next;el('adminSearch').value='';syncArea();if(next==='trash'){trashLoading=true;renderTrash();loadMedia().then(()=>{trashLoading=false;renderTrash();}).catch(error=>{el('trashStatus').textContent=error.message;});return;}if(next==='media'){loadMedia().catch(showMediaError);return;}selectVisible();}

const recommendationEditor=mountRecommendationEditor(()=>selected,()=>products,()=>setDirty());
function edit(p){autoDescriptions.clear();syncWarehouseStock(p);componentPriceDrafts={};pricingModeTouched=false;selected=structuredClone(p);el('manualJobPick').checked=p.manualJobPick===true;el('objectArticleNumber').value=p.articleNumber??'';el('objectBrand').value=p.brand??'';for(const [key] of [...dimensionFields,["other"]])el("dimension_"+key).value=p.dimensions?.[key]??"";for(const [id,key] of Object.entries({serviceGroup:'serviceGroup',serviceVariantLabel:'serviceVariant',serviceOptionLabel:'serviceOptionLabel',serviceOrder:'serviceOrder',serviceContents:'serviceContents',servicePeriod:'servicePeriod',placeholderIcon:'placeholderIcon'}))el(id).value=serviceFields(p)[key];loadPresentation(p);el('objectSaleEnabled').checked=salesEnabled(p);el('objectRentalEnabled').checked=p.rentalEnabled!==false;el('objectRentalRentedOut').checked=p.rentalRentedOut===true;el('objectBuyoutUnitPrice').value=addonBuyoutPrice(p)??'';el('objectSalePrice').value=p.salePrice??'';el('objectDeliveryNote').value=p.deliveryNote||'';el('objectDeliveryIncluded').checked=!!p.deliveryIncluded;el('objectRentalPricingMode').value=rentalPricingMode(p);el('objectPurchaseUnitPrice').value=p.purchaseUnitPrice??'';el('objectPurchasePriceMode').value=p.purchasePriceMode??(p.purchasePrice!=null?'manual':'components');el('objectVariantGroup').value=variantFields(p).variantGroup;el('objectVariantLabel').value=variantFields(p).variantLabel;el('objectBusinessPurchase').checked=businessPurchaseEnabled(p);el('objectPurchasePrice').value=p.purchasePrice??'';el('emptyEditor').hidden=true;el('deleteSection').hidden=!products.some(x=>x.id===p.id);el('objectForm').hidden=false;el('editorTitle').textContent=isWall(p)?'Rediger bildeveggoppsett':p.isPackage?'Rediger pakke':isServiceOffering(p)?'Rediger tjeneste':'Rediger produkt';el('productKind').value=kind(p);el('objectIsProposal').checked=!!p.isProposal;el('minimumQuantity').value=p.minimumQuantity||4;el('maximumQuantity').value=p.maximumQuantity||40;el('requiredProductId').innerHTML='<option value="">Ingen antallskrav</option>'+products.filter(x=>!x.deletedAt&&!x.addonOnly&&x.id!==p.id).map(x=>'<option value="'+x.id+'">'+escape(x.name)+'</option>').join('');el('requiredProductId').value=p.requiredProductId||'';el('requiredProductQuantity').value=p.requiredProductQuantity||1;for(const [id,key] of Object.entries({objectName:'name',objectCategory:'category',objectPrice:'price',objectWeekPrice:'weekPrice',objectMonthPrice:'monthPrice',objectMaterial:'material',objectDescription:'description',objectType:'type',objectColor:'color',objectModuleSeries:'moduleSeries',objectModuleRole:'moduleRole',objectModuleWidth:'moduleWidth',objectStock:'stock',objectUnavailable:'unavailable',wallGroup:'wallGroup',wallOrder:'wallOrder'}))el(id).value=p[key]??(id==='wallOrder'||id==='objectModuleWidth'?0:'');el('objectModuleRole').value=p.moduleRole||'middle';el('objectModuleRequired').checked=p.moduleRequired===true;el('objectRentalStartQuantity').value=p.rentalStartQuantity??(/Copacabana/i.test(p.moduleSeries||'')?(p.moduleRole==='middle'?1:0):'');el('objectRentalRequiredQuantity').value=p.rentalRequiredQuantity??(p.moduleRequired?1:0);el('objectRentalModuleMinimum').value=Math.max(1,p.rentalModuleMinimum||1,...products.filter(x=>x.moduleSeries&&x.moduleSeries===p.moduleSeries).map(x=>x.rentalModuleMinimum||1));for(const [id,key] of Object.entries({objectActive:'active',objectPriceOnRequest:'priceOnRequest',objectIsExample:'isExample',objectIsService:'isService'}))el(id).checked=p[key]===true;el('wallPreset').value='custom';recommendationEditor.reset();el('addonsSearch').value='';el('packagesSearch').value='';renderRelations();el('componentSelected').replaceChildren();el('componentChoices').replaceChildren();el('componentList').innerHTML=products.filter(x=>!x.deletedAt&&!x.isPackage&&x.id!==p.id).map(x=>{const c=p.components?.find(c=>c.id===x.id);return `<div class="component-row"><label class="check-label"><input type="checkbox" data-component="${x.id}" ${c?'checked':''}><span>${escape(x.name)}${!x.active?' (skjult)':''}<small>${escape(categoryLabel(x.category))}</small></span></label><input type="number" min="1" max="9999" data-count="${x.id}" value="${c?.quantity||1}" aria-label="Antall ${escape(x.name)} i pakken" ${c?'':'disabled'}></div>`;}).join('');initVariantLinks(p);renderRelations();syncKind();syncSubcategory(p.subcategory||'');renderImages();renderFrames();setDirty(false);el('saveStatus').textContent='';list();refreshWorkflow({...p,...variantFields(p)},products.map(x=>({...x,...variantFields(x)})),{escape,rates:x=>resolvedRentalRates(x,products),edit:x=>selectProduct(x.id)});updateEditorHeader(p);packageCapacity(products);}
function syncRentalAddons(){const disabled=!el('objectRentalEnabled').checked;el('extrasFields').disabled=disabled;el('rentalAddonsStatus').textContent=disabled?'Inaktivt: Produktet er ikke tilgjengelig for leie. Slå på «Tilgjengelig for leie» for å velge utleietilvalg. Eventuelle tidligere valg beholdes.':'Tilvalgene tilbys bare når kunden leier produktet, ikke ved kjøp.';}
function syncSubcategory(value=el('objectSubcategory').value){
 const category=el('objectCategory').value,options=subcategoryOptions(category),field=el('objectSubcategory');
 const supported=options.length>0&&!['package','wall'].includes(el('productKind').value);
 const automatic=productSubcategory({category,name:el('objectName').value,description:el('objectDescription').value,material:el('objectMaterial').value,moduleSeries:el('productKind').value==='module'?el('objectModuleSeries').value||'modul':''});
 field.innerHTML='<option value="">'+(supported?'Automatisk'+(automatic?' – '+escape(automatic):' fra produktet'):'Ingen underkategorier i denne kategorien')+'</option>'+options.map(type=>'<option value="'+escape(type)+'">'+escape(subcategoryLabel(category,type))+'</option>').join('');
 field.disabled=!supported;field.value=supported&&options.includes(value)?value:'';
 el('subcategoryHint').textContent=supported?(field.value?'Plasseres under «'+field.value+'» i både leie- og kjøpsoversikten.':'Automatisk plassering'+(automatic?': '+automatic:'')+'. Velg en underkategori for å overstyre.'):'Denne hovedkategorien har ingen underkategorier.';
}
function syncKind(){const k=el('productKind').value;syncPanels(k);el('serviceFields').hidden=k!=='service';el('buyoutUnitFields').hidden=k==='package'||k==='wall';syncRentalAddons();el('builderPhotoFields').hidden=k!=='module';el('packageCartFields').hidden=k!=='package'||el('objectIsProposal').checked;el('saleFields').hidden=!['product','module'].includes(k)||el('objectIsService').checked||['Kunstige planter','Kunstige blomster','Senger'].includes(el('objectCategory').value);el('purchaseUnitFields').hidden=['package','wall','service'].includes(k);el('variantFields').hidden=!['product','module'].includes(k);el('businessPurchaseFields').hidden=k!=='package'||el('objectIsProposal').checked;el('objectPurchasePriceMode').disabled=!el('objectBusinessPurchase').checked;el('manualPurchasePriceField').hidden=el('objectPurchasePriceMode').value!=='manual';el('objectPurchasePrice').disabled=k!=='package'||el('objectIsProposal').checked||!el('objectBusinessPurchase').checked||el('objectPurchasePriceMode').value!=='manual';renderPackagePurchasePreview();el('addonFields').hidden=k!=='addon';el('requiredProductQuantity').disabled=k!=='addon'||!el('requiredProductId').value;el('moduleFields').hidden=k!=='module';el('wallFields').hidden=k!=='wall';el('packageFields').hidden=k!=='package';el('proposalSettings').hidden=k!=='package'||!el('objectIsProposal').checked;el('serviceChoice').hidden=['package','wall'].includes(k);el('objectCategory').disabled=['package','wall'].includes(k);if(k==='package')el('objectCategory').value='Pakker';if(k==='wall'){el('objectCategory').value='Bilder';el('objectIsService').checked=true;if(!el('wallGroup').value)el('wallGroup').value='Bildevegg';selected.wallFrames=selected.wallFrames?.length?selected.wallFrames:presetFrames('gallery');selected.wallCover||=products.find(p=>p.wallGroup===el('wallGroup').value&&p.wallCover)?.wallCover||'/assets/bildevegg-illustrasjon-hvit.png';}const stock=k!=='package'&&k!=='wall'&&!el('objectIsService').checked;el('stockFields').hidden=!stock;el('objectStock').required=stock;el('objectUnavailable').required=stock;el('objectModuleSeries').required=k==='module';el('objectModuleRole').required=k==='module';el('wallGroup').required=k==='wall';for(const id of ['objectPrice','objectWeekPrice','objectMonthPrice']){el(id).disabled=el('objectPriceOnRequest').checked;el(id).required=!el('objectPriceOnRequest').checked;}syncSubcategory();syncRentalPricing();syncPurposeChoices();el('editorNote').textContent=k==='wall'?'Samme bildevegggruppe samler oppsettene i én velger.':k==='module'?'Moduler med samme serienavn vises sammen i byggeren.':'Endringene publiseres når du lagrer.';}
function newItem(wall=false,pack=false,service=false){if(dirty)return leave(()=>newItem(wall,pack,service));document.body.classList.add('editing-product');selectPanel('basic');const p={id:'obj_'+crypto.randomUUID().replaceAll('-',''),name:'',offeringType:service?'service':'product',rentalPricingMode:service?'fixed':'manual',servicePeriod:service?'Per oppdrag':'',category:service?'Styling':wall?'Bilder':pack?'Pakker':categoryFilter==='Alle'?'Annet':categoryFilter,subcategory:!wall&&!pack&&!service?subcategoryFilter:'',material:'',description:'',price:0,weekPrice:0,monthPrice:0,priceOnRequest:false,isExample:false,isService:wall||service,isPackage:pack,active:true,type:'generic',color:'#b5ad99',stock:0,unavailable:0,rentalRentedOut:false,image:'',gallery:[],relatedAddOns:[],relatedPackages:[],moduleSeries:'',moduleRole:'',moduleWidth:0,components:[],wallGroup:wall?'Bildevegg':'',wallFrames:wall?presetFrames('gallery'):[],wallOrder:wall?Math.max(-1,...products.filter(isWall).map(p=>p.wallOrder||0))+1:0,wallCover:wall?(products.find(isWall)?.wallCover||'/assets/bildevegg-illustrasjon-hvit.png'):''};tab=wall?'walls':pack?'packages':service?'services':'products';el('adminSearch').value='';syncArea();edit(p);el('editorTitle').textContent=wall?'Nytt bildeveggoppsett':pack?'Ny pakke':service?'Ny tjeneste':'Nytt produkt';setDirty();el('objectName').focus();}
function formProduct(){const k=el('productKind').value,pack=k==='package',wall=k==='wall',module=k==='module',service=wall||(!pack&&el('objectIsService').checked);return {dimensions:Object.fromEntries([...dimensionFields,["other"]].filter(([key])=>el("dimension_"+key).value!=="").map(([key])=>[key,key==="other"?el("dimension_"+key).value.trim():Number(el("dimension_"+key).value)])),dimensionsMigration:1,...presentationFields(),buyoutUnitPrice:!pack&&!wall&&el('objectBuyoutUnitPrice').value!==''?Number(el('objectBuyoutUnitPrice').value):null,offeringType:k==='service'?'service':'product',serviceGroup:k==='service'?el('serviceGroup').value.trim():'',serviceVariant:k==='service'?el('serviceVariantLabel').value.trim():'',serviceOptionLabel:k==='service'?el('serviceOptionLabel').value.trim():'',serviceOrder:k==='service'?Number(el('serviceOrder').value):0,serviceContents:k==='service'?el('serviceContents').value.trim():'',servicePeriod:k==='service'?el('servicePeriod').value.trim():'',placeholderIcon:el('placeholderIcon').value,subcategory:el('objectSubcategory').disabled?'':el('objectSubcategory').value,rentalAlternatives:[...(selected.rentalAlternatives||[])],recommendedProducts:[...(selected.recommendedProducts||[])],deliveryIncluded:el('objectDeliveryIncluded').checked,deliveryNote:el('objectDeliveryNote').value.trim(),rentalEnabled:el('objectRentalEnabled').checked,rentalRentedOut:el('objectRentalRentedOut').checked,salePrice:el('objectSalePrice').value!==''?Number(el('objectSalePrice').value):null,saleEnabled:!pack&&!wall&&!service&&k!=='addon'&&k!=='service'&&el('objectSaleEnabled').checked,rentalPricingMode:el('objectRentalPricingMode').value,purchaseUnitPrice:!pack&&!wall&&k!=='service'&&el('objectPurchaseUnitPrice').value!==''?Number(el('objectPurchaseUnitPrice').value):null,purchasePriceMode:pack?el('objectPurchasePriceMode').value:'components',variantGroup:['product','module'].includes(k)?el('objectVariantGroup').value.trim():'',variantLabel:['product','module'].includes(k)?el('objectVariantLabel').value.trim():'',businessPurchase:pack&&!el('objectIsProposal').checked&&el('objectBusinessPurchase').checked,purchasePrice:pack&&el('objectPurchasePriceMode').value==='manual'&&!el('objectIsProposal').checked&&el('objectBusinessPurchase').checked&&el('objectPurchasePrice').value!==''?Number(el('objectPurchasePrice').value):null,isProposal:pack&&el('objectIsProposal').checked,minimumQuantity:pack&&el('objectIsProposal').checked?Number(el('minimumQuantity').value):1,maximumQuantity:pack&&el('objectIsProposal').checked?Number(el('maximumQuantity').value):99,suggestedAddOns:pack&&el('objectIsProposal').checked?(selected.suggestedAddOns||[]).filter(id=>selected.relatedAddOns?.includes(id)):[],id:selected.id,deletedAt:selected.deletedAt||'',purposesExplicit:selected.purposesExplicit??false,purposes:selected.purposes,purposeOverrides:selected.purposeOverrides??{},name:el('objectName').value.trim(),manualJobPick:el('manualJobPick').checked,articleNumber:el('objectArticleNumber').value.trim(),brand:el('objectBrand').value.trim()||(selected?.brand===undefined?undefined:''),category:pack?'Pakker':wall?'Bilder':el('objectCategory').value,material:el('objectMaterial').value.trim(),description:el('objectDescription').value.trim(),price:Number(el('objectPrice').value),weekPrice:Number(el('objectWeekPrice').value),monthPrice:Number(el('objectMonthPrice').value),priceOnRequest:el('objectPriceOnRequest').checked,isExample:el('objectIsExample').checked,isService:service,isPackage:pack,addonOnly:k==='addon',requiredProductId:k==='addon'?el('requiredProductId').value:'',requiredProductQuantity:k==='addon'&&el('requiredProductId').value?Number(el('requiredProductQuantity').value):0,stock:pack||service?0:Number(el('objectStock').value),unavailable:pack||service?0:Number(el('objectUnavailable').value),active:el('objectActive').checked,type:el('objectType').value,color:el('objectColor').value,image:selected.image||'',gallery:selected.gallery||[],imageDescriptions:selected.imageDescriptions||{},relatedAddOns:pack&&!el('objectIsProposal').checked?[]:[...(selected.relatedAddOns||[])],relatedPackages:[...(selected.relatedPackages||[])],rentalStartQuantity:module&&el('objectRentalStartQuantity').value!==''?Number(el('objectRentalStartQuantity').value):null,rentalRequiredQuantity:module?Number(el('objectRentalRequiredQuantity').value):0,rentalModuleMinimum:module?Number(el('objectRentalModuleMinimum').value):1,moduleRequired:module&&el('objectModuleRequired').checked,moduleSeries:module?el('objectModuleSeries').value.trim():'',moduleRole:module?el('objectModuleRole').value:'',moduleWidth:module?Number(el('objectModuleWidth').value):0,components:pack?[...document.querySelectorAll('[data-component]:checked')].map(c=>({id:c.dataset.component,quantity:Number(document.querySelector(`[data-count="${c.dataset.component}"]`).value)})):[],wallGroup:wall?el('wallGroup').value.trim():'',wallFrames:wall?selected.wallFrames:[],wallOrder:wall?Number(el('wallOrder').value):0,wallCover:wall?selected.wallCover||'':''};}
function draftForSuggestion(){
 return {...selected,name:el('objectName').value,material:el('objectMaterial').value,brand:el('objectBrand').value,category:el('objectCategory').value,variantLabel:el('objectVariantLabel').value,subcategory:el('objectSubcategory').value};
}
const photoActionPaths = {
 remove: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 11v5 M14 11v5',
 move: 'M12 20V4 M5 11l7-7 7 7',
 main: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z'
};
function photoAction(icon, label, attribute, disabled = false) {
 return `<button type="button" class="photo-action" ${attribute} title="${label}" aria-label="${label}" ${disabled ? 'disabled' : ''}>
   <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${photoActionPaths[icon]}"/></svg>
 </button>`;
}
function refreshPhotoDescription(url){
 if(!autoDescriptions.has(url))return;
 selected.imageDescriptions??={};
 selected.imageDescriptions[url]=automaticPhotoText(draftForSuggestion(),url);
}
function altEditor(url, label, actions) {
 refreshPhotoDescription(url);
 const suggestion = automaticPhotoText(draftForSuggestion(), url);
 const value = approvedAlt(selected, url);
 const statusId = 'photo-status-' + label.replaceAll(' ', '-');
 return `<div class="photo-description">
   <label><span class="photo-field-title">Alt-tekst <small class="photo-missing" id="${statusId}" ${value.trim() ? 'hidden' : ''}>Mangler</small></span>
     <textarea rows="3" maxlength="300" aria-label="Alt-tekst for ${label}" ${value ? '' : `aria-describedby="${statusId}"`} data-image-alt="${escape(url)}" placeholder="${escape(suggestion)}">${escape(value)}</textarea>
   </label>
   <div class="photo-toolbar"><button type="button" class="photo-suggestion" data-alt-suggestion="${escape(url)}">Bruk forslag</button>
     <div class="photo-actions">${actions}</div>
   </div>
 </div>`;
}
for(const id of ['objectName','objectCategory','objectBrand','objectMaterial','objectVariantLabel']){
 el(id).addEventListener('input',()=>{
   if(!selected)return;
   for(const field of el('productImages').querySelectorAll('[data-image-alt]')){
    const url=field.dataset.imageAlt;
    field.placeholder=automaticPhotoText(draftForSuggestion(),url);
    if(!autoDescriptions.has(url))continue;
    refreshPhotoDescription(url);
    field.value=selected.imageDescriptions[url];
    const missing=field.closest('.photo-description').querySelector('.photo-missing');
    missing.hidden=Boolean(field.value);
    if(missing.hidden)field.removeAttribute('aria-describedby');
    else field.setAttribute('aria-describedby',missing.id);
   }
 });
}
el('productImages').addEventListener('input',event=>{
 const field=event.target.closest('[data-image-alt]');
 if (!field) return;
 const missing = field.closest('.photo-description').querySelector('.photo-missing');
 missing.hidden = Boolean(field.value.trim());
 if (missing.hidden) field.removeAttribute('aria-describedby');
 else field.setAttribute('aria-describedby', missing.id);
 selected.imageDescriptions ??= {};
 autoDescriptions.delete(field.dataset.imageAlt);
 selected.imageDescriptions[field.dataset.imageAlt] = field.value;
 setDirty();
});
el('productImages').addEventListener('click',event=>{
 const button=event.target.closest('[data-alt-suggestion]');
 if(!button)return;
 const field=button.closest('.photo-description').querySelector('textarea');
 field.value=automaticPhotoText(draftForSuggestion(),button.dataset.altSuggestion);
 field.dispatchEvent(new Event('input',{bubbles:true}));
});
mountDescriptionReview({products:()=>products,open:()=>!saving&&!dirty,onBlocked:()=>{el('status').textContent='Lagre eller forkast produktendringene før du åpner bildebeskrivelsene.';},
 save:async entries=>{
   const data=await api('/api/admin/catalog/image-descriptions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision,entries})});
   products=data.products;revision=data.revision;
   if(selected&&visibleItems().some(p=>p.id===selected.id))edit(products.find(p=>p.id===selected.id));else selectVisible();
 }});
function photoPreview(url, label) {
 return `<button type="button" class="image-zoom" data-zoom="${escape(url)}" aria-label="${label}">
   <img src="${escape(url)}" alt="${escape(photoAlt(selected, url))}">
 </button>`;
}
function renderImages() {
 el('objectBuilderImage').value = selected.builderImage || '';
 renderBuilderPhoto();
 const gallery = selected.gallery || [];
 const main = selected.image
   ? `<h3>Hovedbilde</h3>${photoPreview(selected.image, 'Se hovedbildet større')}
      ${altEditor(selected.image, 'hovedbilde', photoAction('remove', 'Fjern hovedbilde', 'data-remove-main'))}`
   : '<p class="hint">Ikke valgt hovedbilde.</p>';
 const rows = gallery.map((url, index) => {
   const label = 'galleribilde ' + (index + 1);
   const actions = [
     photoAction('main', 'Gjør ' + label + ' til hovedbilde', `data-gallery-main="${index}"`),
     photoAction('move', 'Flytt ' + label + ' frem', `data-gallery-move="${index}"`, index === 0),
     photoAction('remove', 'Fjern ' + label + ' fra produktet', `data-gallery-remove="${index}"`)
   ].join('');
   return `<li>${photoPreview(url, 'Se ' + label + ' større')}${altEditor(url, label, actions)}</li>`;
 });
 el('productImages').innerHTML = `<div class="main-image">${main}</div>
   ${rows.length ? '<h3>Galleribilder</h3><ol class="photo-gallery">' + rows.join('') + '</ol>' : ''}`;
 renderImagePreview();el('wallCoverPreview').innerHTML=selected.wallCover?`<button type="button" class="image-zoom" data-zoom="${escape(selected.wallCover)}" aria-label="Se forsidebildet større"><img src="${escape(selected.wallCover)}" alt="Bildeveggens forside"></button>`:'<p class="hint">Velg forsidebilde.</p>';}
function renderFrames(){const frames=selected.wallFrames||[];el('wallPreview').innerHTML=frameSketch(frames);el('frameRows').innerHTML=frames.map((f,i)=>`<fieldset class="frame-row"><legend>Ramme ${i+1}</legend>${[['x','Fra venstre'],['y','Fra toppen'],['width','Bredde'],['height','Høyde']].map(([key,label])=>`<label>${label} (%)<input type="number" min="0" max="100" step="0.01" value="${f[key]}" data-frame="${i}" data-key="${key}"></label>`).join('')}<button type="button" data-remove-frame="${i}">Fjern ramme</button></fieldset>`).join('');}
async function loadMedia(){const data=await api('/api/admin/media');media=data.images;renderMedia();}
function showMediaError(e){el('libraryStatus').textContent=e.message;el('pickerStatus').textContent=e.message;}
function renderMedia(){for(const [grid,search,picker] of [['libraryGrid','librarySearch',false],['pickerGrid','pickerSearch',true]]){const q=el(search).value.toLocaleLowerCase('nb'),shown=media.filter(m=>!m.deletedAt&&(picker||el('mediaUsageFilter').value==='all'||(el('mediaUsageFilter').value==='used'?m.usedBy.length>0:m.usedBy.length===0))&&(mediaName(m)+' '+m.name+' '+m.usedBy.map(x=>x.name).join(' ')).toLocaleLowerCase('nb').includes(q));el(grid).innerHTML=shown.map(m=>`<article class="media-card"><button type="button" ${picker?`data-use-image="${escape(m.url)}"`:`data-zoom="${escape(m.url)}" aria-label="Se ${escape(m.name)} større"`}><img src="${escape(m.url)}" alt="${escape(m.name)}" loading="lazy"></button><strong>${escape(mediaName(m))}</strong><small class="media-original">${escape(m.name)}</small><small>${m.source==='upload'?'Opplastet':'Medfølgende bilde'} · ${Math.ceil(m.bytes/1024)} KB</small><p>${m.usedBy.length?'Brukes av '+m.usedBy.map(p=>picker?escape(p.name):p.deletedAt?escape(p.name)+' (i papirkurven)':`<button type="button" class="media-product-link" data-media-product="${p.id}">${escape(p.name)}</button>`).join(', '):'Ikke i bruk på et produkt'}</p>${!picker?`<button type="button" data-media-name="${escape(m.url)}">Endre visningsnavn</button><button type="button" data-image-label="${escape(m.url)}">${isKiPhoto(m.url)?'KI-bearbeidet – endre til original':'Originalbilde – merk som KI-bearbeidet'}</button>`:''}${picker?`<button type="button" data-use-image="${escape(m.url)}">${mediaTarget==='image'?'Bruk som hovedbilde':mediaTarget==='wallCover'?'Bruk som forside':mediaTarget==='builderImage'?'Bruk i sofabygger':'Legg til i galleri'}</button>`:`<button type="button" class="danger-button" data-trash-image="${escape(m.url)}" aria-label="Slett bilde ${escape(m.name)}">Slett bilde</button>`}</article>`).join('')||'<p class="hint">Ingen bilder funnet.</p>';}}
async function pick(target){mediaTarget=target;el('mediaTitle').textContent=target==='image'?'Velg hovedbilde':target==='gallery'?'Legg til i galleri':target==='builderImage'?'Velg bilde til sofabygger':'Velg bildeveggens forside';el('pickerStatus').textContent='';el('mediaDialog').showModal();try{await loadMedia();}catch(e){showMediaError(e);}}
async function upload(files,statusId){if(uploading)return;uploading=true;const done=[];
 const draft=statusId==='pickerStatus'&&selected&&['image','gallery'].includes(mediaTarget)?draftForSuggestion():null;
 const names=new Set(media.map(m=>m.name.toLowerCase()));
 try{for(const [index,file] of [...files].entries()){if(file.size>8*1024*1024)throw Error(file.name+': bildet er større enn 8 MB.');el(statusId).textContent=`Laster opp ${index+1} av ${files.length} …`;const saved=await api('/api/admin/media',{method:'POST',headers:{'Content-Type':file.type||'application/octet-stream','X-Filename':encodeURIComponent((draft&&uploadPhotoName(draft,file.type,names))||file.name)},body:file});done.push(saved);}await loadMedia();el(statusId).textContent=`${done.length} bilde(r) lagret i bildebiblioteket. Velg bildet for å bruke det på produktet.`;}catch(e){el(statusId).textContent=e.message;}finally{uploading=false;}}
async function load(){try{const data=await api('/api/admin/catalog');configureSiteSettings(data.settings);const rules=getSiteSettings().pricing;el('rentalPricingFields').querySelector('p').textContent='Boligfoto og visning: '+(Math.round(rules.price*1000000)/10000)+' % døgn, '+(Math.round(rules.weekPrice*1000000)/10000)+' % uke, '+(Math.round(rules.monthPrice*1000000)/10000)+' % første 30 dager av nypris inkl. mva. Øvrig bruk: faktor '+rules.eventFactor+' på døgn/uke, '+Math.round((rules.eventMonthPrice??rules.monthPrice*rules.eventFactor)*10000)/100+' % av nypris for 30 dager. Manuelle priser beholder faktor '+rules.eventFactor+'. Avrundes opp til nærmeste '+rules.rounding+' kr. Endres under Felles innstillinger.';el('objectCategory').innerHTML=getSiteSettings().categories.filter(c=>c.id!=='Servise').map(c=>'<option value="'+escape(c.id)+'">'+escape(c.label)+'</option>').join('');products=data.products;revision=data.revision;if(subcategoryFilter&&!subcategoryOptions(categoryFilter).includes(subcategoryFilter)&&!products.some(p=>adminCategory(p)===categoryFilter&&productSubcategory(p)===subcategoryFilter)){subcategoryFilter='';rememberCategory();}el('status').textContent='Katalogen er lagret i databasen · '+products.filter(p=>!p.deletedAt).length+' oppføringer';el('adminLayout').hidden=false;syncArea();const requested=products.find(p=>p.id===new URLSearchParams(location.search).get('product')&&!p.deletedAt);if(requested){document.body.classList.add('editing-product');tab='all';syncArea();edit(requested);}else if(new URLSearchParams(location.search).get('new')==='warehouse'){newItem();warehouseCreationId=selected.id;el('editorTitle').textContent='Nytt produkt fra lageret';syncWarehouseStock();}else if(catalogTabFromUrl()!=='products')switchTab(catalogTabFromUrl(),false);else selectVisible();list();}catch(e){el('status').textContent=e.message;el('status').className='error';}}
function restoreCatalogTab(){
 const url=new URL(location.href);
 if(url.searchParams.has('product')||url.searchParams.has('new')){location.reload();return;}
 switchTab(catalogTabFromUrl(),false);
}
window.addEventListener('popstate',()=>{
 if(dirty||saving){
  window.history.pushState(null,'',catalogLocation);
  leave(()=>window.history.back());
 }else restoreCatalogTab();
});
for(const button of document.querySelectorAll('[data-tab]'))button.onclick=()=>{
 if(button.dataset.tab!==tab)switchTab(button.dataset.tab);
};
el('newObject').onclick=()=>newItem();el('newService').onclick=()=>newItem(false,false,true);el('newServiceVariant').onclick=()=>{const p=formProduct();p.id='obj_'+crypto.randomUUID().replaceAll('-','');p.name='';p.serviceVariant='';edit(p);tab='services';syncArea();el('editorTitle').textContent='Ny tjenestevariant';setDirty();el('serviceVariantLabel').focus();};el('newPackage').onclick=()=>newItem(false,true);el('newWall').onclick=()=>newItem(true);el('adminSearch').oninput=()=>{list();};
function updateEditorHeader(p){
 el('editorTitle').textContent=p.name||'Nytt produkt';
 const exists=products.some(x=>x.id===p.id);
 el('publishedState').textContent=exists?(p.active?'Publisert':'Skjult'):'Utkast';
 const preview=productPreview(products.find(item=>item.id===p.id),products);
 const link=el('previewProduct');
 link.hidden=!preview;
 if(preview){link.href=preview.url;link.textContent=preview.label;}
 else link.removeAttribute('href');
 el('workspaceDelete').hidden=!exists;
 el('savedAt').textContent=modifiedTime(p)?'Sist lagret '+new Date(modifiedTime(p)).toLocaleString('nb',{dateStyle:'short',timeStyle:'short'}):'';
}
let mobileListScroll=0;
function selectProduct(id){
 leave(()=>{
   const product=products.find(p=>p.id===id);
   if(!product)return;
   if(matchMedia('(max-width:760px)').matches&&!document.body.classList.contains('editing-product'))mobileListScroll=window.scrollY;
   document.body.classList.add('editing-product');
   edit(product);document.querySelector('.admin-editor').scrollTop=0;
   if(matchMedia('(max-width:760px)').matches)el('backToList').scrollIntoView({block:'start'});
 });
}
async function leave(next){
 if(saving)return;
 if(!dirty){next();return;}
 const dialog=el('leaveProduct');if(dialog.open)return;
 dialog.returnValue='stay';dialog.showModal();
 dialog.addEventListener('close',async()=>{
   if(dialog.returnValue==='save'){
     if(!el('objectForm').reportValidity()||!await saveProduct())return;
   }else if(dialog.returnValue==='discard'){
     const original=products.find(p=>p.id===selected?.id);
     if(original)edit(original);else{setDirty(false);selectVisible();}
   }else return;
   next();
 },{once:true});
}
el('objectList').onclick=e=>{const b=e.target.closest('[data-edit]');if(b)selectProduct(b.dataset.edit);};
el('workspaceDelete').onclick=()=>el('deleteObject').click();
el('backToList').onclick=()=>leave(()=>{document.body.classList.remove('editing-product');el('adminSearch').focus({preventScroll:true});window.scrollTo(0,mobileListScroll);});
el('filterStock').onchange=()=>{el('stockOnly').checked=false;el('stockOnly').dispatchEvent(new Event('change'));};
for(const id of ['filterKind','listSort'])el(id).onchange=list;
el('filterCategory').onchange=()=>{el('searchAll').checked=false;categoryFilter=el('filterCategory').value;subcategoryFilter='';rememberCategory();list();};
el('filterSubcategory').onchange=()=>{subcategoryFilter=el('filterSubcategory').value;rememberCategory();list();};
el('clearFilters').onclick=()=>{
 categoryFilter='Alle';subcategoryFilter='';rememberCategory();
 for(const id of ['adminSearch','filterKind','filterStock'])el(id).value='';
 el('listSort').value='name';el('catalogStatusFilter').value='all';el('stockOnly').checked=false;el('searchAll').checked=false;
 el('stockOnly').dispatchEvent(new Event('change'));list();
};
document.addEventListener('click',event=>{
 const link=event.target.closest('a[href]');
 if(!dirty||!link||link.target==='_blank'||event.metaKey||event.ctrlKey||link.hasAttribute('download'))return;
 event.preventDefault();leave(()=>location.assign(link.href));
},true);
el('productKind').onchange=()=>{if(el('productKind').value==='service'){el('objectCategory').value='Styling';el('objectRentalPricingMode').value='fixed';el('servicePeriod').value||='Per oppdrag';}else if(el('productKind').value==='module'){el('objectIsService').checked=false;if(!['Sofaer','Utemøbler'].includes(el('objectCategory').value))el('objectCategory').value='Sofaer';}else if(el('productKind').value==='product'&&['Pakker','Bilder'].includes(el('objectCategory').value)){el('objectCategory').value='Annet';el('objectIsService').checked=false;}syncKind();renderFrames();renderImages();setDirty();};
el('objectRentalEnabled').addEventListener('change',syncRentalAddons);
for (const id of ['objectRentalEnabled','objectIsExample']) el(id).addEventListener('change',syncPurposeChoices);
el('objectPurchasePriceMode').onchange=syncKind;el('objectBusinessPurchase').onchange=syncKind;el('requiredProductId').onchange=syncKind;el('objectIsProposal').onchange=()=>{syncKind();renderRelations();};el('objectIsService').onchange=syncKind;el('objectPriceOnRequest').onchange=syncKind;
el('objectForm').addEventListener('input',e=>{setDirty();if(e.target.id==='objectBuilderImage')selected.builderImage=e.target.value;if(e.target.id.startsWith('builderCrop')||e.target.id==='objectBuilderImage')renderBuilderPhoto();if(e.target.id==='objectSwatchAutomatic')el('objectSwatchColor').disabled=el('objectSwatchAutomatic').checked;if(['objectName','objectDescription','objectMaterial','objectModuleSeries'].includes(e.target.id))syncSubcategory();if(['objectPrice','objectWeekPrice','objectMonthPrice'].includes(e.target.id))syncRentalPricing();if(e.target.dataset.count){syncRentalPricing();renderRelations();}if(e.target.dataset.frame!==undefined){const frame=selected.wallFrames[Number(e.target.dataset.frame)];frame[e.target.dataset.key]=Number(e.target.value);el('wallPreview').innerHTML=frameSketch(selected.wallFrames);}});
el('objectForm').addEventListener('change',e=>{setDirty();const c=e.target.closest('[data-component]');if(c)document.querySelector(`[data-count="${c.dataset.component}"]`).disabled=!c.checked;if(c||e.target.dataset.count){syncRentalPricing();renderRelations();}});
el('wallPreset').onchange=()=>{if(el('wallPreset').value!=='custom'){selected.wallFrames=presetFrames(el('wallPreset').value);renderFrames();setDirty();}};
el('addFrame').onclick=()=>{if(selected.wallFrames.length>=12)return;selected.wallFrames.push({x:35,y:35,width:20,height:25});renderFrames();setDirty();};
function syncRentalPricing(){
 if(!selected)return;
 const k=el('productKind').value,mode=el('objectRentalPricingMode'),service=el('objectIsService').checked||k==='wall';
 mode.querySelector('[value=retail]').disabled=['package','service'].includes(k)||service;
 mode.querySelector('[value=components]').disabled=k!=='package';
 mode.querySelector('[value=period]').disabled=!service||['package','module','wall'].includes(k);
 el('objectPriceLabel').textContent=mode.value==='fixed'?'Fastpris inkl. mva. (kr)':mode.value==='period'?'Pris per påbegynte 30 dager inkl. mva. (kr)':'Døgnpris inkl. mva. (kr)';
 if(mode.selectedOptions[0]?.disabled)mode.value='manual';
 const p=formProduct(),rates=rentalRateSets(p,products.map(item=>Object.hasOwn(componentPriceDrafts,item.id)?{...item,purchaseUnitPrice:componentPriceDrafts[item.id]}:item)),auto=['retail','components'].includes(mode.value);
 if(['period','fixed'].includes(mode.value)){el('objectWeekPrice').value=el('objectPrice').value;el('objectMonthPrice').value=el('objectPrice').value;}
 if(auto){el('objectPriceOnRequest').checked=rates.standard.priceOnRequest;for(const [id,key] of [['objectPrice','price'],['objectWeekPrice','weekPrice'],['objectMonthPrice','monthPrice']])el(id).value=rates.standard[key];}
 for(const id of ['objectPrice','objectWeekPrice','objectMonthPrice']){el(id).disabled=auto||el('objectPriceOnRequest').checked||(['period','fixed'].includes(mode.value)&&id!=='objectPrice');el(id).required=!el(id).disabled;}
 el('objectPriceOnRequest').disabled=auto;for(const id of ['objectWeekPrice','objectMonthPrice'])el(id).closest('label').hidden=['fixed','period'].includes(mode.value);packageCapacity(products);
 const row=(label,rate)=>'<tr><th>'+label+'</th>'+['price','weekPrice','monthPrice'].map(key=>'<td>'+(rate.priceOnRequest?'Avklares':rate[key].toLocaleString('nb-NO')+' kr')+'</td>').join('')+'</tr>';
 el('rentalPricingPreview').innerHTML=mode.value==='fixed'?'<p>Fastpris for tjenesten eller sesongen. Samme pris for alle bruksområder. Gyldigheten beskrives i tjenestefeltene.</p>':mode.value==='period'?'<p><strong>'+p.price.toLocaleString('nb-NO')+' kr inkl. mva.</strong> per pakke inntil 30 dager. Samme pris for alle bruksområder. 31–60 dager: dobbel pris. Ny pakkepris per påbegynte 30 dager.</p>':'<table><caption>Leiepris per enhet inkl. mva.</caption><thead><tr><th>Bruk</th><th>Døgn</th><th>Uke</th><th>Måned</th></tr></thead><tbody>'+row('Boligfoto og visning',rates.standard)+row('Øvrig bruk (messe/event/bedrift)',rates.messe)+'</tbody></table>'+(mode.value==='retail'&&!p.purchaseUnitPrice?'<p>Legg inn veiledende nypris for å beregne leie.</p>':mode.value==='manual'&&!p.purchaseUnitPrice?'<p class="hint">Nypris mangler. Manuelle priser beholdes inntil nypris registreres. Velg «Fra veiledende nypris» for å bruke modellen.</p>':'');
}
el('objectRentalPricingMode').onchange=()=>{pricingModeTouched=true;syncRentalPricing();setDirty();};
el('objectPurchaseUnitPrice').addEventListener('input',()=>{if(!pricingModeTouched&&!selected.purchaseUnitPrice&&!el('objectIsService').checked&&!['package','wall'].includes(el('productKind').value)&&Number(el('objectPurchaseUnitPrice').value)>0)el('objectRentalPricingMode').value='retail';syncRentalPricing();});

el('resetObject').onclick=()=>{const p=products.find(p=>p.id===selected?.id&&!p.deletedAt);if(p)edit(p);else selectVisible();};
el('objectForm').addEventListener('invalid',event=>{
 const field=event.target;const panel=field.closest('.workflow-section');if(panel)selectPanel(panel.id.slice(7));
 for(let parent=field.parentElement;parent&&parent!==event.currentTarget;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;
 const label=field.labels?.[0]?.textContent.trim()||'Feltet';
 el('saveStatus').className='error';
 el('saveStatus').textContent='Ikke lagret. '+label+': '+field.validationMessage;
},true);
el('productEnglish').onclick=async()=>{
 if(!selected||saving)return;
 const product=formProduct(),rows=productRows(product);
 if(!rows.length){el('objectName').focus();return;}
 const reviewed=await reviewEnglish({rows,records:selected.english,title:'Produkt · Norsk / English',image:product.image});
 if(reviewed&&JSON.stringify(reviewed)!==JSON.stringify(selected.english||{})){selected.english=reviewed;setDirty(true,true);}
};
async function reviewProduct(product){
 const rows=productRows(product),previous=productRows(products.find(item=>item.id===product.id));
 const changed=changedCopy(rows,previous,selected.english);
 const current=currentEnglish(rows,selected.english);
 if(changed.length){
  el('saveStatus').textContent='Kontroller engelsk før lagring.';
  const reviewed=await reviewEnglish({rows,records:current,storeSuggestions:true,title:'Kontroller engelsk',image:product.image,accept:'Godkjenn og lagre'});
  if(!reviewed){el('saveStatus').textContent='Ikke lagret.';return false;}
  selected.english=reviewed;
 }
 if(selected.english)product.english=currentEnglish(rows,selected.english);
 return true;
}
el('objectForm').onsubmit=e=>{e.preventDefault();saveProduct();};
async function saveProduct(){if(saving||!selected)return;saving=true;el('saveObject').disabled=true;el('saveStatus').textContent='Lagrer …';try{
 if(!productChanged&&selected.english&&products.some(p=>p.id===selected.id)){
  const data=await api('/api/admin/product-english',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:selected.id,revision,english:selected.english})});
  products=data.products;revision=data.revision;syncArea();edit(products.find(x=>x.id===selected.id));
  el('saveStatus').textContent='Engelsk er lagret. Norsk produktinformasjon er uendret.';el('saveStatus').className='success';
  return true;
 }
 const p=formProduct();if(!!p.variantGroup!==!!p.variantLabel)throw Error('Fyll inn både gruppenavn og farge, eller velg «Ingen gruppe».');if(!await reviewProduct(p))return false;let next=products.some(x=>x.id===p.id)?products.map(x=>x.id===p.id?p:x):[...products,p];if(['product','module'].includes(kind(p)))next=linkVariantProducts(p,next,[...variantLinks].map(([id,label])=>({id,label})),products.find(x=>x.id===p.id)||null);if(p.moduleSeries)next=next.map(item=>item.moduleSeries===p.moduleSeries?{...item,rentalModuleMinimum:p.rentalModuleMinimum}:item);if(p.variantGroup)next=next.map(item=>item.variantGroup===p.variantGroup?{...item,variantDisplay:p.variantDisplay}:item);if(p.isPackage)next=next.map(item=>p.components.some(c=>c.id===item.id)&&Object.hasOwn(componentPriceDrafts,item.id)?{...item,purchaseUnitPrice:componentPriceDrafts[item.id]}:item);if(isWall(p))next=next.map(x=>x.wallGroup===p.wallGroup?{...x,wallCover:p.wallCover}:x);const registerStock=p.id===warehouseCreationId?{id:p.id,count:p.stock}:undefined;if(registerStock&&(!Number.isInteger(p.stock)||p.stock<1||p.stock>50))throw Error('Angi mellom 1 og 50 eksemplarer under Beholdning og synlighet.');const data=await api('/api/admin/catalog',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision,products:next,registerStock})});products=data.products;revision=data.revision;if(registerStock){dirty=false;location.assign('/styling/index.html?labelsFor='+encodeURIComponent(p.id));return;}syncArea();edit(products.find(x=>x.id===p.id));el('saveStatus').textContent='Lagret. Endringen gjelder nå på nettsiden.';el('saveStatus').className='success';el('status').textContent='Lagret '+new Date(data.updatedAt).toLocaleString('nb');media=[];return true;}catch(e){el('saveStatus').textContent=e.message;el('saveStatus').className='error';}finally{saving=false;el('saveObject').disabled=false;}};
document.addEventListener('click',e=>{const pickButton=e.target.closest('[data-pick]');if(pickButton){pick(pickButton.dataset.pick);return;}if(e.target.closest('[data-close-media]')){el('mediaDialog').close();return;}const use=e.target.closest('[data-use-image]');if(use){const url=use.dataset.useImage;if(mediaTarget==='gallery'){selected.gallery??=[];if(selected.gallery.length>=12){el('pickerStatus').textContent='Et produkt kan ha opptil 12 galleribilder.';return;}if(!selected.gallery.includes(url)&&selected.image!==url)selected.gallery.push(url);}else {selected[mediaTarget]=url;if(mediaTarget==='image')selected.gallery=(selected.gallery||[]).filter(src=>src!==url);}
 if(['image','gallery'].includes(mediaTarget)&&!approvedAlt(selected,url))autoDescriptions.add(url);
 renderImages();setDirty();el('mediaDialog').close();return;}if(e.target.closest('[data-remove-main]')){selected.image='';renderImages();setDirty();}const rm=e.target.closest('[data-gallery-remove]');if(rm){selected.gallery.splice(Number(rm.dataset.galleryRemove),1);renderImages();setDirty();}const main=e.target.closest('[data-gallery-main]');if(main){const i=Number(main.dataset.galleryMain),old=selected.image;selected.image=selected.gallery[i];if(old)selected.gallery[i]=old;else selected.gallery.splice(i,1);renderImages();setDirty();}const move=e.target.closest('[data-gallery-move]');if(move){const i=Number(move.dataset.galleryMove);if(i>0)[selected.gallery[i-1],selected.gallery[i]]=[selected.gallery[i],selected.gallery[i-1]];renderImages();setDirty();}const frame=e.target.closest('[data-remove-frame]');if(frame){selected.wallFrames.splice(Number(frame.dataset.removeFrame),1);renderFrames();setDirty();}});
el('librarySearch').oninput=renderMedia;el('pickerSearch').oninput=renderMedia;
el('libraryUpload').onchange=async e=>{await upload(e.target.files,'libraryStatus');e.target.value='';};el('pickerUpload').onchange=async e=>{await upload(e.target.files,'pickerStatus');e.target.value='';};
el('backup').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({revision,products},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='konsept-utleie-katalog.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
el('logout').onclick=async()=>{if(dirty)return leave(()=>el('logout').click());await api('/api/admin/logout',{method:'POST'});dirty=false;location.href='/admin/login';};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
load();

el('openAccount').onclick=async()=>{el('accountStatus').textContent='Laster konto …';el('passwordForm').reset();el('newPassword').type=el('confirmPassword').type='password';el('accountEmail').textContent='';el('accountDialog').showModal();try{const account=await api('/api/admin/account');el('accountEmail').textContent=account.email;el('accountStatus').textContent='';}catch(e){el('accountStatus').textContent=e.message;}};
el('closeAccount').onclick=()=>el('accountDialog').close();
el('showNewPassword').onchange=()=>{el('newPassword').type=el('confirmPassword').type=el('showNewPassword').checked?'text':'password';};
el('passwordForm').onsubmit=async event=>{event.preventDefault();const password=el('newPassword').value,confirmation=el('confirmPassword').value;if(password!==confirmation){el('accountStatus').textContent='Passordene er ikke like.';return;}el('savePassword').disabled=true;el('accountStatus').textContent='Lagrer …';try{const result=await api('/api/admin/password',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({password,confirmation,currentPassword:el('currentPassword').value})});el('passwordForm').reset();el('accountStatus').className='success';el('accountStatus').textContent='Nytt passord er lagret. '+(result.notificationSent?'Varsel er sendt på e-post.':'E-postvarselet kunne ikke sendes.');}catch(e){el('accountStatus').className='error';el('accountStatus').textContent=e.message;}finally{el('savePassword').disabled=false;}};

const relationKinds={addons:'relatedAddOns',packages:'relatedPackages'};
function renderRelations(renderChoices=true){
 el('addonFor').textContent='Utleietilvalg til «'+(el('objectName').value.trim()||'nytt produkt')+'»';
 for(const [kind,property] of Object.entries(relationKinds)){
  if(kind==='addons'){const automatic=inheritsPackageAddons({...selected,isPackage:el('productKind').value==='package',components:[...document.querySelectorAll('[data-component]:checked')].map(c=>({id:c.dataset.component,quantity:Number(document.querySelector('[data-count="'+c.dataset.component+'"]').value)}))},products);el('addonsSearch').disabled=automatic;if(automatic){const pack={...selected,components:[...document.querySelectorAll('[data-component]:checked')].map(c=>({id:c.dataset.component,quantity:Number(document.querySelector('[data-count="'+c.dataset.component+'"]').value)}))},choices=packageAddonChoices(pack,products);el('addonsSelectedTitle').textContent='Automatiske tilvalg fra produktene ('+choices.length+')';el('addonsSelected').innerHTML='<p class="hint">Pakken har ingen egen tilvalgsliste. Endre tilvalgene på enkeltproduktene, eller endre fast innhold i pakken. Kunden velger antall innenfor innholdet.</p>'+choices.map(c=>'<p><strong>'+escape(products.find(p=>p.id===c.id)?.name)+'</strong> · inntil '+c.quantity+' per pakke<br><small>'+escape(c.parentNames.join(', '))+'</small></p>').join('');el('addonsChoices').replaceChildren();continue;}}

  const ids=selected[property]||[],chosen=ids.map(id=>products.find(p=>p.id===id)).filter(Boolean),query=el(kind+'Search').value.toLocaleLowerCase('nb');
  el(kind+'SelectedTitle').textContent=(kind==='addons'?'Valgte tilvalg':'Valgte ferdigpakker')+' ('+chosen.length+')';
  el(kind+'Selected').innerHTML=chosen.length?'<ul>'+chosen.map(p=>`<li><span>${escape(p.name)}${!p.active?' <small>Skjult på nettsiden – tilbys ikke kunden</small>':''}</span><button type="button" class="text-button" data-remove-relation="${kind}" data-relation-id="${p.id}" aria-label="Fjern ${escape(p.name)} som ${kind==='addons'?'tilvalg':'anbefalt pakke'}">Fjern</button></li>`).join('')+'</ul>':'<p class="hint">'+(kind==='addons'?'Ingen tilvalg valgt. Kunden velger bare hovedproduktet.':'Ingen ferdigpakker valgt.')+'</p>';
  if(renderChoices){const candidates=products.filter(p=>!p.deletedAt&&p.id!==selected.id&&(kind==='packages'?p.isPackage:!p.isPackage)&&(p.name+' '+p.category).toLocaleLowerCase('nb').includes(query)).sort((a,b)=>Number(ids.includes(b.id))-Number(ids.includes(a.id))||Number(b.active)-Number(a.active)||a.name.localeCompare(b.name,'nb'));el(kind+'Choices').innerHTML=candidates.map(p=>`<label class="relation-choice ${ids.includes(p.id)?'is-selected':''}"><input type="checkbox" data-relation="${kind}" value="${p.id}" ${ids.includes(p.id)?'checked':''}><span><strong>${escape(p.name)}</strong><small>${escape(categoryLabel(p.category))}${!p.active?' · Skjult på nettsiden':''}${kind==='addons'?' · '+(p.priceOnRequest?'Pris på forespørsel':resolvedRentalRates(p,products).price.toLocaleString('nb')+(p.rentalPricingMode==='fixed'?' kr/sesong':p.rentalPricingMode==='period'?' kr/leieperiode':' kr/døgn')):''}</small></span></label>`).join('')||'<p class="hint">Ingen treff. Prøv et annet søkeord.</p>';
  }else for(const input of el(kind+'Choices').querySelectorAll('input')){input.checked=ids.includes(input.value);input.closest('label').classList.toggle('is-selected',input.checked);}
 }
 el('proposalDefaults').innerHTML=(selected.relatedAddOns||[]).map(id=>products.find(p=>p.id===id)).filter(Boolean).map(p=>`<label class="check-label"><input type="checkbox" data-proposal-default="${p.id}" ${(selected.suggestedAddOns||[]).includes(p.id)?'checked':''}><span>${escape(p.name)}</span></label>`).join('')||'<p class="hint">Velg tilvalg nedenfor først, og kryss så av de som skal være foreslått.</p>';
 el('packagesSummary').textContent='Anbefalte ferdigpakker ('+(selected.relatedPackages||[]).length+')';
}
for(const kind of Object.keys(relationKinds))el(kind+'Search').oninput=()=>renderRelations();
el('objectName').addEventListener('input',()=>renderRelations(false));
document.addEventListener('change',event=>{const input=event.target.closest('[data-relation]');if(!input)return;const key=relationKinds[input.dataset.relation],ids=new Set(selected[key]||[]);if(input.checked)ids.add(input.value);else ids.delete(input.value);selected[key]=[...ids];renderRelations(false);setDirty();});
document.addEventListener('click',event=>{const button=event.target.closest('[data-remove-relation]');if(!button)return;const kind=button.dataset.removeRelation,key=relationKinds[kind];selected[key]=(selected[key]||[]).filter(id=>id!==button.dataset.relationId);renderRelations();setDirty();el(kind+'Search').focus();});

function dependencies(id){return products.filter(p=>!p.deletedAt&&p.id!==id).flatMap(p=>{const uses=[];if(p.requiredProductId===id)uses.push('kreves av tilvalget');if(p.components?.some(c=>c.id===id))uses.push('fast innhold i pakken');if(p.relatedAddOns?.includes(id))uses.push('valgfritt tilvalg');if(p.rentalAlternatives?.includes(id))uses.push('alternativ ved leie');if(p.recommendedProducts?.includes(id))uses.push('anbefalt produkt');if(p.relatedPackages?.includes(id))uses.push('anbefalt pakke');return uses.length?[{name:p.name,uses:uses.join(', ')}]:[];});}
function renderTrash(){el('emptyTrash').disabled=trashLoading||!products.some(p=>p.deletedAt)&&!media.some(m=>m.deletedAt);const deleted=products.filter(p=>p.deletedAt);el('trashList').innerHTML=deleted.length?deleted.map(p=>`<article class="trash-item"><div><h3>${escape(p.name)}</h3><p>${escape(categoryLabel(p.category))} · Slettet ${new Date(p.deletedAt).toLocaleDateString('nb')}</p></div><button type="button" class="button button-outline" data-restore-product="${p.id}">Gjenopprett</button><button type="button" class="button danger-button" data-purge-product="${p.id}">Slett permanent</button></article>`).join(''):'<p class="hint">Ingen produkter i papirkurven.</p>';const images=media.filter(m=>m.deletedAt);el('imageTrashList').innerHTML=images.length?images.map(m=>`<article class="trash-item"><button type="button" class="image-zoom" data-zoom="${escape(m.url)}" aria-label="Se ${escape(m.name)} større"><img class="trash-image" src="${escape(m.url)}" alt="${escape(m.name)}"></button><div><h3>${escape(m.name)}</h3><p>Flyttet til papirkurven ${new Date(m.deletedAt).toLocaleDateString('nb')}</p></div><button type="button" class="button button-outline" data-restore-image="${escape(m.url)}">Gjenopprett bilde</button><button type="button" class="button danger-button" data-purge-image="${escape(m.url)}">Slett permanent</button></article>`).join(''):'<p class="hint">Ingen bilder i papirkurven.</p>';}

async function lifecycle(id,action){const data=await api('/api/admin/products/'+id+'/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision})});products=data.products;revision=data.revision;setDirty(false);media=[];list();renderTrash();el('status').textContent='Katalogen er lagret i databasen · '+products.filter(p=>!p.deletedAt).length+' oppføringer';return data;}
el('deleteObject').onclick=()=>{const product=products.find(p=>p.id===selected?.id);if(!product)return;const uses=dependencies(product.id);el('deleteTitle').textContent='Slett «'+product.name+'»?';el('deleteDescription').textContent='Produktet flyttes til papirkurven og fjernes fra nettsiden. Bilder beholdes, og produktet kan gjenopprettes.'+(dirty?' Ulagrede endringer blir ikke lagret.':'');el('deleteDependencies').innerHTML=uses.length?'<p>Fjern disse koblingene før du sletter produktet:</p><ul>'+uses.map(p=>'<li><strong>'+escape(p.name)+'</strong> · '+escape(p.uses)+'</li>').join('')+'</ul>':'';el('confirmDelete').disabled=uses.length>0;el('deleteStatus').textContent='';el('deleteDialog').showModal();};
el('cancelDelete').onclick=()=>el('deleteDialog').close();
el('confirmDelete').onclick=async()=>{const id=selected.id;el('confirmDelete').disabled=true;try{await lifecycle(id,'trash');el('adminSearch').value='';el('deleteDialog').close();selectVisible();el('status').textContent='Produktet er flyttet til papirkurven og kan gjenopprettes.';}catch(error){el('deleteStatus').textContent=error.message;}finally{el('confirmDelete').disabled=false;}};
document.addEventListener('click',async event=>{const button=event.target.closest('[data-restore-product]');if(!button)return;button.disabled=true;try{await lifecycle(button.dataset.restoreProduct,'restore');el('trashStatus').textContent='Produktet er gjenopprettet. Det ligger under Produkter eller Bildevegger og er skjult til du velger «Vis på nettsiden».';}catch(error){el('trashStatus').textContent=error.message;}finally{button.disabled=false;}});

let deletingImage='';
function openMediaProduct(id){const product=products.find(p=>p.id===id&&!p.deletedAt);if(!product)return;if(dirty)return leave(()=>openMediaProduct(id));setDirty(false);el('imageDeleteDialog').close();el('mediaDialog').close();switchTab(isWall(product)?'walls':product.isPackage&&!isBedSet(product)?'packages':'products');edit(product);el('objectName').focus();}
el('cancelImageDelete').onclick=()=>el('imageDeleteDialog').close();
el('confirmImageDelete').onclick=async()=>{el('confirmImageDelete').disabled=true;try{await api('/api/admin/media/trash',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:deletingImage})});await loadMedia();renderTrash();el('imageDeleteDialog').close();el('libraryStatus').textContent='Bildet er flyttet til papirkurven og kan gjenopprettes.';}catch(error){el('imageDeleteStatus').textContent=error.message;}finally{el('confirmImageDelete').disabled=false;}};
document.addEventListener('click',async event=>{const linked=event.target.closest('[data-media-product]');if(linked){openMediaProduct(linked.dataset.mediaProduct);return;}const button=event.target.closest('[data-trash-image]');if(button){const image=media.find(m=>m.url===button.dataset.trashImage);if(!image)return;deletingImage=image.url;el('imageDeleteName').textContent=image.name;el('imageDeletePreview').src=image.url;el('imageDeleteStatus').textContent='';el('imageDeleteUses').innerHTML=image.usedBy.length?'<p>Fjern bildet fra disse produktene før sletting:</p><ul>'+image.usedBy.map(p=>`<li>${p.deletedAt?escape(p.name)+' (i papirkurven)':`<button type="button" class="media-product-link" data-media-product="${p.id}">${escape(p.name)}</button>`}</li>`).join('')+'</ul>':'';el('confirmImageDelete').disabled=image.usedBy.length>0;el('imageDeleteDialog').showModal();return;}const restore=event.target.closest('[data-restore-image]');if(restore){restore.disabled=true;try{await api('/api/admin/media/restore',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:restore.dataset.restoreImage})});await loadMedia();renderTrash();el('trashStatus').textContent='Bildet er gjenopprettet i bildebiblioteket.';}catch(error){el('trashStatus').textContent=error.message;}finally{restore.disabled=false;}}});

el('adminCategories').addEventListener('click',event=>{const button=event.target.closest('[data-admin-category]');if(!button||button.dataset.adminCategory===categoryFilter&&!(el('adminSearch').value.trim()&&el('searchAll').checked))return;if(dirty&&!confirm('Forkaste ulagrede endringer og bytte kategori?'))return;setDirty(false);categoryFilter=button.dataset.adminCategory;subcategoryFilter='';el('searchAll').checked=categoryFilter==='Alle';rememberCategory();selectVisible();[...el('adminCategories').querySelectorAll('button')].find(b=>b.dataset.adminCategory===categoryFilter)?.focus();});
el('adminSubcategories').addEventListener('click',event=>{
 const button=event.target.closest('[data-admin-subcategory]');
 if(!button||button.dataset.adminSubcategory===subcategoryFilter)return;
 if(dirty&&!confirm('Forkaste ulagrede endringer og bytte underkategori?'))return;
 setDirty(false);subcategoryFilter=button.dataset.adminSubcategory;
 el('searchAll').checked=false;
 rememberCategory();selectVisible();
 [...el('adminSubcategories').querySelectorAll('button')].find(b=>b.dataset.adminSubcategory===subcategoryFilter)?.focus();
});

let purgeSelection=null;
function openPurge(productIds,mediaUrls,all=false){
 const items=products.filter(p=>productIds.includes(p.id)),images=media.filter(m=>mediaUrls.includes(m.url));
 purgeSelection={productIds,mediaUrls,revision};
 el('purgeTitle').textContent=all?'Tøm papirkurven?':'Slett permanent?';
 el('purgeDescription').textContent='Dette fjerner '+[items.length?items.length+' '+(items.length===1?'produkt':'produkter'):'',images.length?images.length+' '+(images.length===1?'bilde':'bilder'):''].filter(Boolean).join(' og ')+' permanent. Dette kan ikke angres.';
 el('purgeItems').innerHTML=[...items.map(p=>p.name+' (produkt)'),...images.map(m=>m.name+' (bilde)')].map(name=>'<li>'+escape(name)+'</li>').join('');
 el('purgeWarning').textContent=items.length?'Bildene til produktene beholdes i bildebiblioteket, bortsett fra bilder som også er valgt for sletting her. Koblinger til andre produkter kontrolleres før sletting.':'Bilder som brukes av et produkt, også et produkt i papirkurven, kan ikke slettes.';
 el('purgeConfirmation').value='';el('confirmPurge').disabled=true;el('purgeStatus').textContent='';el('purgeDialog').showModal();el('purgeConfirmation').focus();
}
el('emptyTrash').onclick=()=>openPurge(products.filter(p=>p.deletedAt).map(p=>p.id),media.filter(m=>m.deletedAt).map(m=>m.url),true);
document.addEventListener('click',event=>{const p=event.target.closest('[data-purge-product]'),m=event.target.closest('[data-purge-image]');if(p)openPurge([p.dataset.purgeProduct],[]);if(m)openPurge([],[m.dataset.purgeImage]);});
el('cancelPurge').onclick=()=>el('purgeDialog').close();
el('purgeConfirmation').oninput=()=>{el('confirmPurge').disabled=el('purgeConfirmation').value!=='SLETT';};
el('confirmPurge').onclick=async()=>{
 if(!purgeSelection||el('purgeConfirmation').value!=='SLETT')return;
 el('confirmPurge').disabled=true;el('cancelPurge').disabled=true;
 try{const data=await api('/api/admin/trash/purge',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...purgeSelection,confirmation:el('purgeConfirmation').value})});products=data.products;revision=data.revision;setDirty(false);list();await loadMedia();renderTrash();el('purgeDialog').close();el('trashStatus').textContent='Det valgte innholdet er slettet permanent. Bilder til slettede produkter beholdes i bildebiblioteket hvis de ikke også var valgt.';el('status').textContent='Katalogen er lagret i databasen · '+products.filter(p=>!p.deletedAt).length+' oppføringer';purgeSelection=null;el('emptyTrash').focus();}
 catch(error){el('purgeStatus').textContent=error.message;}
 finally{el('cancelPurge').disabled=false;el('confirmPurge').disabled=el('purgeConfirmation').value!=='SLETT';}
};

document.addEventListener('change',event=>{const input=event.target.closest('[data-proposal-default]');if(!input)return;const ids=new Set(selected.suggestedAddOns||[]);if(input.checked)ids.add(input.dataset.proposalDefault);else ids.delete(input.dataset.proposalDefault);selected.suggestedAddOns=[...ids];setDirty();});

function currentPackagePurchaseBreakdown(){const components=[...document.querySelectorAll('[data-component]:checked')].map(c=>({id:c.dataset.component,quantity:Number(document.querySelector(`[data-count="${c.dataset.component}"]`).value)}));return packagePurchaseBreakdown({components},products.map(p=>Object.hasOwn(componentPriceDrafts,p.id)?{...p,purchaseUnitPrice:componentPriceDrafts[p.id]}:p));}
const purchaseMoney=value=>new Intl.NumberFormat('nb-NO',{style:'currency',currency:'NOK',maximumFractionDigits:2}).format(value);
function updatePackagePurchaseSummary(){const target=el('packagePurchaseTotal');if(!target)return;const result=currentPackagePurchaseBreakdown();target.textContent='Beregnet kjøpspris: '+(result.total===null?'Pris på forespørsel':purchaseMoney(result.total));el('packagePurchaseMissing').textContent=result.missing.length?'Mangler kjøpspris: '+result.missing.map(line=>line.name).join(', '):'Kjøpspris for hele pakkens faste innhold inkl. mva.';}
function renderPackagePurchasePreview(){const target=el('packagePurchasePreview');if(!selected||el('productKind').value!=='package'||!el('objectBusinessPurchase').checked||el('objectPurchasePriceMode').value!=='components'){target.innerHTML='';return;}const result=currentPackagePurchaseBreakdown();target.innerHTML='<p><strong id="packagePurchaseTotal"></strong></p><p class="hint">Veiledende salgspris per stk. inkl. mva. Prisene lagres på produktene og brukes også i andre pakker med samme produkt.</p>'+result.lines.map(line=>'<label>'+escape(line.quantity)+' × '+escape(line.name)+'<input type="number" min="0.01" max="100000000" step="0.01" data-component-purchase-price="'+escape(line.id)+'" value="'+(line.unitPrice??'')+'" placeholder="Veiledende salgspris – ikke oppgitt"></label>').join('')+'<p class="hint" id="packagePurchaseMissing"></p>';updatePackagePurchaseSummary();}
el('objectForm').addEventListener('input',event=>{if(!event.target.matches('[data-component-purchase-price]'))return;componentPriceDrafts[event.target.dataset.componentPurchasePrice]=event.target.value===''?null:Number(event.target.value);updatePackagePurchaseSummary();syncRentalPricing();});
el('objectForm').addEventListener('input',event=>{if(event.target.matches('[data-component],[data-count]'))renderPackagePurchasePreview();});
el('objectForm').addEventListener('change',event=>{if(event.target.matches('[data-component]'))renderPackagePurchasePreview();});

function variantEligible(p){return !p.deletedAt&&compatibleVariants({...selected,category:el('objectCategory').value,moduleSeries:el('productKind').value==='module'?el('objectModuleSeries').value:'',moduleRole:el('objectModuleRole').value},p);}
function guessedColour(p){return variantFields(p).variantLabel||p.name.split(',').at(-1).trim();}
function initVariantLinks(p){variantLinks=new Map();const group=variantFields(p).variantGroup;if(group)for(const peer of products)if(peer.id!==p.id&&variantEligible(peer)&&peer.category===p.category&&variantFields(peer).variantGroup===group)variantLinks.set(peer.id,guessedColour(peer));el('variantSearch').value='';renderVariantLinks();}
function renderVariantLinks(){
 const category=el('objectCategory').value,q=el('variantSearch').value.toLocaleLowerCase('nb');
 const row=p=>`<div class="variant-link-row"><label class="check-label"><input type="checkbox" data-variant-link="${p.id}" ${variantLinks.has(p.id)?'checked':''}><span>${p.image?`<img src="${escape(p.image)}" alt="">`:''}<strong>${escape(p.name)}</strong><small>${p.rentalEnabled===false?'Kun kjøp':p.stock+' stk. til leie'}${p.saleEnabled?' · kan kjøpes':''}${!p.active?' · skjult':''}</small></span></label>${variantLinks.has(p.id)?`<label>Farge / variantnavn<input maxlength="80" data-variant-colour="${p.id}" value="${escape(variantLinks.get(p.id))}" aria-label="Farge for ${escape(p.name)}" required></label>`:''}</div>`;
 const peers=products.filter(p=>p.id!==selected.id&&variantEligible(p)&&p.category===category);
 el('variantSelected').innerHTML=peers.filter(p=>variantLinks.has(p.id)).map(row).join('')||'<p class="hint">Ingen andre farger koblet til ennå.</p>';
 el('variantChoices').innerHTML=peers.filter(p=>!variantLinks.has(p.id)&&p.name.toLocaleLowerCase('nb').includes(q)).sort((a,b)=>a.name.localeCompare(b.name,'nb')).map(row).join('')||'<p class="hint">Ingen flere treff i samme kategori.</p>';
 const group=el('objectVariantGroup').value,groups=[...new Set(products.filter(p=>variantEligible(p)&&p.category===category).map(p=>variantFields(p).variantGroup).filter(Boolean))];if(group&&!groups.includes(group))groups.push(group);
 el('variantGroupSelect').innerHTML='<option value="">Ingen gruppe</option><option value="__new__">Opprett ny gruppe</option>'+groups.sort((a,b)=>a.localeCompare(b,'nb')).map(g=>`<option value="${escape(g)}">${escape(g)}</option>`).join('');el('variantGroupSelect').value=group||'';
 const members=[selected,...peers.filter(p=>variantLinks.has(p.id))];el('variantGroupPreview').textContent=group?group+' · '+members.length+' farge'+(members.length===1?'':'r')+' · '+members.filter(p=>p.rentalEnabled!==false&&p.stock>0).length+' til leie · '+members.filter(salesEnabled).length+' til kjøp':'Ingen gruppe valgt. Velg en gruppe eller finn en annen farge nedenfor.';el('leaveVariantGroup').hidden=!group;
 el('objectVariantLabel').required=variantLinks.size>0||!!group;
}
el('variantSearch').oninput=renderVariantLinks;
el('objectSubcategory').addEventListener('change',()=>{syncSubcategory();setDirty();});
el('objectCategory').addEventListener('change',()=>{syncSubcategory('');syncKind();variantLinks.clear();el('objectVariantGroup').value='';el('objectVariantLabel').value='';renderVariantLinks();});
document.addEventListener('change',event=>{const input=event.target.closest('[data-variant-link]');if(!input)return;const peer=products.find(p=>p.id===input.dataset.variantLink);if(input.checked){const group=variantFields(peer).variantGroup;if(!el('objectVariantGroup').value)el('objectVariantGroup').value=group||(el('objectName').value.split(',').slice(0,-1).join(',').trim()||el('objectName').value.trim()||'Fargevarianter');for(const p of products.filter(p=>p.id!==selected.id&&variantEligible(p)&&p.category===peer.category&&(p.id===peer.id||group&&variantFields(p).variantGroup===group)))variantLinks.set(p.id,guessedColour(p));if(!el('objectVariantLabel').value)el('objectVariantLabel').value=el('objectName').value.split(',').at(-1).trim();}else variantLinks.delete(peer.id);renderVariantLinks();setDirty();});
document.addEventListener('input',event=>{const input=event.target.closest('[data-variant-colour]');if(input){variantLinks.set(input.dataset.variantColour,input.value);setDirty();}});

el('variantGroupSelect').onchange=()=>{const group=el('variantGroupSelect').value;variantLinks.clear();el('objectVariantGroup').value=group==='__new__'?'':group;if(group==='__new__'){el('objectVariantGroup').focus();el('variantGroupPreview').textContent='Skriv et gruppenavn og fargen på produktet. Legg deretter til de andre fargene.';setDirty();return;}if(group)for(const peer of products.filter(p=>p.id!==selected.id&&variantEligible(p)&&p.category===el('objectCategory').value&&variantFields(p).variantGroup===group))variantLinks.set(peer.id,guessedColour(peer));if(group&&!el('objectVariantLabel').value)el('objectVariantLabel').value=guessedColour(selected);if(!group)el('objectVariantLabel').value='';renderVariantLinks();setDirty();};
el('objectVariantGroup').addEventListener('input',()=>{renderVariantLinks();setDirty();});
el('leaveVariantGroup').onclick=()=>{variantLinks.clear();el('objectVariantGroup').value='';el('objectVariantLabel').value='';renderVariantLinks();setDirty();};

let importDraft=null;
el('catalogImport').onchange=async e=>{importDraft=null;el('saveImport').hidden=true;try{const file=e.target.files[0];if(!file)return;if(file.size>2000000)throw Error('Filen er for stor.');const data=JSON.parse(await file.text()),incoming=Array.isArray(data)?data:data.products;if(!Array.isArray(incoming)||!incoming.length||incoming.length>100||incoming.some(p=>!p||typeof p.id!=='string'||typeof p.name!=='string')||new Set(incoming.map(p=>p.id)).size!==incoming.length)throw Error('Velg en gyldig fil med 1–100 unike produkter.');importDraft=incoming;el('importPreview').innerHTML='<ul>'+incoming.map(p=>'<li>'+escape(p.name)+' · '+(products.some(x=>x.id===p.id)?'oppdateres':'nytt produkt')+' · '+(p.rentalEnabled===false?'kun kjøp':'leie og kjøp')+' · '+escape(p.salePrice??'Pris avklares')+' kr</li>').join('')+'</ul>';el('saveImport').hidden=false;el('importStatus').textContent='Kontroller produktene ovenfor før du lagrer.';}catch(e){el('importStatus').textContent=e.message;}};
el('saveImport').onclick=async()=>{if(!importDraft||saving)return;if(dirty){el('importStatus').textContent='Lagre eller forkast produktendringene først.';return;}saving=true;el('saveImport').disabled=true;try{const ids=new Set(importDraft.map(p=>p.id)),next=[...products.map(p=>ids.has(p.id)?{...p,...importDraft.find(x=>x.id===p.id)}:p),...importDraft.filter(p=>!products.some(x=>x.id===p.id))];const data=await api('/api/admin/catalog',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision,products:next})});products=data.products;revision=data.revision;list();el('importStatus').textContent=importDraft.length+' produkter lagret på nettsiden.';importDraft=null;el('saveImport').hidden=true;el('catalogImport').value='';}catch(e){el('importStatus').textContent=e.message;}finally{saving=false;el('saveImport').disabled=false;}};

function loadPresentation(p){renderPurposeOrder(p);el('objectSortOrder').value=p.sortOrder||0;el('objectVariantOrder').value=p.variantOrder||0;el('objectVariantDisplay').value=p.variantDisplay||'auto';el('objectSwatchAutomatic').checked=!p.swatchColor;el('objectSwatchColor').value=p.swatchColor||'#b5ad99';el('objectSwatchColor').disabled=!p.swatchColor;el('objectPackageEditable').checked=p.packageEditable!==false;el('objectPackageCustomPricing').value=p.packageCustomPricing||'items';el('objectBuilderImage').value=p.builderImage||'';el('objectBuilderMirror').checked=!!p.builderMirror;for(let i=0;i<4;i++)el('builderCrop'+i).value=(p.builderCrop||[0,0,100,100])[i];}
function presentationFields(){return {purposeOrder:readPurposeOrder(),sortOrder:Number(el('objectSortOrder').value),variantOrder:Number(el('objectVariantOrder').value),variantDisplay:el('objectVariantDisplay').value,swatchColor:el('objectSwatchAutomatic').checked?'':el('objectSwatchColor').value,packageEditable:el('objectPackageEditable').checked,packageCustomPricing:el('objectPackageCustomPricing').value,builderImage:el('objectBuilderImage').value.trim(),builderCrop:[0,1,2,3].map(i=>Number(el('builderCrop'+i).value)),builderMirror:el('objectBuilderMirror').checked};}
function renderBuilderPhoto(){const src=el('objectBuilderImage').value.trim(),crop=[0,1,2,3].map(i=>Number(el('builderCrop'+i).value));el('builderPhotoPreview').innerHTML=src?'<div style="position:relative;max-width:420px"><img src="'+escape(src)+'" alt="Bilde til sofabygger" style="display:block;width:100%;height:auto"><span style="position:absolute;border:3px solid #414b38;background:#414b381a;pointer-events:none;left:'+Math.max(0,crop[0])+'%;top:'+Math.max(0,crop[1])+'%;width:'+Math.max(0,crop[2]-crop[0])+'%;height:'+Math.max(0,crop[3]-crop[1])+'%"></span></div>':'<p class="hint">Bruker eksisterende produktbilde og sammenstilling.</p>';}
document.addEventListener('click',async event=>{const button=event.target.closest('[data-image-label]');if(!button)return;button.disabled=true;try{const current=await api('/api/admin/site-settings'),url=button.dataset.imageLabel,generated=!isKiPhoto(url),settings={...current.settings,imageLabels:[...current.settings.imageLabels.filter(x=>x.url!==url),{url,generated}]};const saved=await api('/api/admin/site-settings',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:current.revision,settings})});configureSiteSettings(saved.settings);renderMedia();el('libraryStatus').textContent='Bildemerking lagret. Opplysningen vises under bildet på produktsiden.';}catch(error){showMediaError(error);button.disabled=false;}});

function renderPurposeOrder(p){const order=validatePurposeOrder(p.purposeOrder);el('purposeOrderInputs').innerHTML=purposeOrderScopes.map(scope=>`<label>${escape(purposes.find(x=>x.id===scope)?.label||scope)}<input type="number" min="-9999" max="9999" step="1" data-purpose-order="${scope}" value="${order[scope]??''}" placeholder="Vanlig rekkefølge"></label>`).join('');}
function syncPurposeOrder(){const enabled=new Set([...document.querySelectorAll('[name=productPurpose]:checked')].map(x=>x.value));for(const input of document.querySelectorAll('[data-purpose-order]'))input.disabled=input.dataset.purposeOrder!=='alle'&&!enabled.has(input.dataset.purposeOrder);}
function readPurposeOrder(){const order=validatePurposeOrder(selected.purposeOrder);for(const input of document.querySelectorAll('[data-purpose-order]')){if(input.disabled)continue;const key=input.dataset.purposeOrder;if(input.value.trim()==='')delete order[key];else order[key]=Number(input.value);}return validatePurposeOrder(order);}
function syncPurposeChoices() {
 if (!selected) return;
 const kind = el('productKind').value;
 const draft = {...selected, category:el('objectCategory').value, isPackage:kind==='package',
   offeringType:kind==='service'?'service':'product', wallGroup:kind==='wall'?'Bildevegg':'', addonOnly:kind==='addon',
   rentalEnabled:el('objectRentalEnabled').checked, isExample:el('objectIsExample').checked, isService:el('objectIsService').checked};
 const product = applyNewRentalPurposes(draft, products.find(row=>row.id===selected.id));
 const seasonal = matchesPurpose(product,'jul');
 const status = el('managedPurposeStatus');
 status.hidden = !seasonal;
 status.textContent = seasonal ? 'Sesong er valgt. Fjern krysset for å bruke de andre bruksområdene igjen.' : '';
 for (const input of document.querySelectorAll('[name=productPurpose]')) {
   const area = input.value;
   input.checked = matchesPurpose(product,area);
   input.disabled = seasonal && area!=='jul';
   const label = input.closest('label');
   let note = label.querySelector('small');
   if (!note) {
     note = document.createElement('small');
     label.append(note);
     const reset = document.createElement('button');
     reset.type='button';
     reset.className='text-button';
     reset.dataset.resetPurpose=area;
     reset.textContent='Bruk standardvalg';
     reset.setAttribute('aria-label','Bruk standardvalg for '+label.querySelector('span').textContent);
     label.after(reset);
   }
   const override = Object.hasOwn(selected.purposeOverrides||{},area);
   label.nextElementSibling.hidden = input.disabled || !override;
   note.textContent = input.checked && !override && includedByCategory(product,area) ? 'Via '+categoryLabel(product.category) : '';
   note.hidden = !note.textContent;
 }
 syncPurposeOrder();
}
document.querySelector('.purpose-admin').addEventListener('change',event=>{
 const input=event.target;
 if(input.name!=='productPurpose')return;
 selected.purposeOverrides??={};
 selected.purposeOverrides[input.value]=input.checked;
 syncPurposeChoices();
 setDirty();
});
document.querySelector('.purpose-admin').addEventListener('click',event=>{
 const reset=event.target.closest('[data-reset-purpose]');
 if(!reset)return;
 delete selected.purposeOverrides[reset.dataset.resetPurpose];
 syncPurposeChoices();
 setDirty();
 el('objectForm').querySelector('[name=productPurpose][value="'+reset.dataset.resetPurpose+'"]').focus();
});

// Show delivery problems on the admin landing page without reading customer records.
const mailAlert=document.createElement('p');mailAlert.hidden=true;mailAlert.setAttribute('role','status');mailAlert.className='admin-notice';mailAlert.style.cssText='padding:16px;border-left:3px solid #414b38;background:#ecefe5';
document.querySelector('.admin-main .section-head')?.after(mailAlert);
let mailHealthBusy=false;
async function refreshMailHealth(){
 if(mailHealthBusy||document.hidden)return;mailHealthBusy=true;
 try{
  const response=await fetch('/api/admin/enquiry-mail-health',{cache:'no-store'});if(response.status===401)return;
  if(!response.ok)throw Error('status');const health=await response.json();mailAlert.replaceChildren();mailAlert.hidden=!health.needsAttention;
  if(health.needsAttention){const text=document.createElement('span');text.textContent=!health.enabled?'E-postsending er ikke aktivert. Registrerte forespørsler må følges opp. ':'E-postsending trenger oppfølging: '+health.failed+' mislyktes, '+health.uncertain+' har usikker status og '+health.delayed+' er forsinket. ';const link=document.createElement('a');link.href='/admin/enquiry-mail.html';link.textContent='Åpne e-poststatus ↗';mailAlert.append(text,link);}
 }catch{mailAlert.hidden=false;mailAlert.textContent='Kunne ikke kontrollere e-poststatus. Åpne E-poststatus og kontroller sendingene.';}finally{mailHealthBusy=false;}
}
void refreshMailHealth();setInterval(()=>void refreshMailHealth(),60000);window.addEventListener('focus',()=>void refreshMailHealth());document.addEventListener('visibilitychange',()=>void refreshMailHealth());

function matchesWorkflowFilter(p){const value=el('catalogStatusFilter').value,rates=resolvedRentalRates(p,products);return value==='all'||value==='visible'&&p.active||value==='hidden'&&!p.active||value==='rental'&&p.rentalEnabled!==false||value==='sale'&&salesEnabled(p)||value==='missingAlt'&&missingPhotos(p).length>0||value==='noimage'&&!p.image||value==='noprice'&&(rates.priceOnRequest||rates.price<=0);}
el('stockOnly').onchange=()=>{try{sessionStorage.setItem('konsept-admin-stock-only-v1',String(el('stockOnly').checked));}catch{}list();};
el('objectList').addEventListener('error',event=>{if(event.target.matches('.admin-item-thumbnail img'))event.target.parentElement.innerHTML='<span>Uten bilde</span>';},true);
for(const id of ['catalogStatusFilter','searchAll'])el(id).onchange=()=>{list();};
el('mediaUsageFilter').onchange=renderMedia;
function mediaName(m){return getSiteSettings().imageNames?.find(x=>x.url===m.url)?.name||m.name;}
function renderImagePreview(){let box=el('imageCardPreview');if(!box){box=document.createElement('details');box.id='imageCardPreview';document.querySelector('.product-images').append(box);}box.innerHTML='<summary>Forhåndsvis hovedbilde på produktkort</summary>'+(selected.image?'<div class="workflow-card-preview"><figure><img src="'+escape(selected.image)+'" alt="Produktkort på desktop"><figcaption>Desktop</figcaption></figure><figure><img src="'+escape(selected.image)+'" alt="Produktkort på mobil"><figcaption>Mobil – bildet beholdes innenfor rammen</figcaption></figure></div>':'<p>Velg et hovedbilde først.</p>');}
let namingImage=null;
document.addEventListener('click',event=>{const button=event.target.closest('[data-media-name]');if(!button)return;namingImage=media.find(x=>x.url===button.dataset.mediaName);el('mediaDisplayName').value=mediaName(namingImage);el('mediaNameStatus').textContent='';el('mediaNameDialog').showModal();});
el('cancelMediaName').onclick=()=>el('mediaNameDialog').close();
el('mediaNameForm').onsubmit=async event=>{event.preventDefault();if(!namingImage)return;const button=el('saveMediaName'),m=namingImage,name=el('mediaDisplayName').value.trim();button.disabled=true;try{const current=await api('/api/admin/site-settings'),imageNames=(current.settings.imageNames||[]).filter(x=>x.url!==m.url);if(name)imageNames.push({url:m.url,name});const saved=await api('/api/admin/site-settings',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:current.revision,settings:{...current.settings,imageNames}})});configureSiteSettings(saved.settings);renderMedia();el('libraryStatus').textContent='Visningsnavn lagret.';el('mediaNameDialog').close();}catch(error){el('mediaNameStatus').textContent=error.message;}finally{button.disabled=false;}};

const accountUrl=new URL(location.href);
if(accountUrl.searchParams.get('konto')==='1'){
  accountUrl.searchParams.delete('konto');
  window.history.replaceState(null,'',accountUrl);
  el('openAccount').click();
}

mountFilenameReview({api,reload:loadMedia});
