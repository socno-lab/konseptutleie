import {validateEnglish} from './public/english-records.js';
import {createTranslator} from './server/translation-engine.mjs';
import {publicEnglish} from './public/english-fields.js';
import {templateFields} from './public/content-layout.js';
import {eventModel,englishEventPath} from './server/event-language.mjs';
import {storefrontLanguage,languageMarkup} from './server/storefront-language.mjs';
import {namedPhotoPath,originalPhotoPath,photoDownloadName} from './server/legacy-photo-paths.mjs';
import {productFilenamePlan} from './server/product-photo-names.mjs';
import {securityAction} from './server/security-event.mjs';
import studioPhotos from './server/catalog-studio-photos.json' with {type:'json'};
import {isKiPhoto} from './public/image-provenance.js';
import {isDeepStrictEqual} from 'node:util';
import {validateCatalogOrder} from './public/catalog-manual-order.js';
import {serverCard, dispatchMcp, wantsMarkdown} from './server/agent-resources.mjs';
import {siteGuide} from './public/site-guide.js';
import {resolvedProductPurposes} from './public/rental-purpose-model.js?v=produktvalg2';
import {physicalRentalProduct} from './server/qr-catalog-stock.mjs';
import {stylingApi} from './server/styling-api.mjs';
import {historicalWarehouseItems} from './server/warehouse-documents.mjs';
import {oakTableId,retiredOakTableId} from './server/oak-table-migration.mjs';
import {enquiryLineTotal} from './public/admin/enquiry-line-pricing.js';
import {rentalDayCount} from './public/rental-dates.js?v=launch20261024';
import {rentalTermsPdf,rentalTermsFilename} from './server/rental-terms-pdf.mjs';
import {configureSiteSettings as configureWorkflowPricing} from './public/site-settings.js?v=produktvalg2';
import {workflowEmail,reservedQuantity} from './server/enquiry-workflow.mjs';
import {randomBytes} from 'node:crypto';
import {createAdminCodeSender,adminCookie,adminStamp} from './server/admin-email-code.mjs';
import {initialSiteData} from './server/initial-site-data.mjs';
import {proposalPageHtml} from './server/proposal-page.mjs';
import {enquiryHealth} from './server/enquiry-health.mjs';
import {enquiryPageHtml} from './server/enquiry-page.mjs';
import {addonBuyoutPrice} from './public/buyout-model.js';
import {createCatalogThumbnailer} from './server/catalog-thumbnails.mjs';
import {measureCatalogMotif} from './server/catalog-motif.mjs';
import {createPublicCatalogCache} from './server/public-catalog-cache.mjs';
import {withPackageAddons} from './public/package-addon-model.js';
import {readHtmlTemplate} from './server/html-templates.mjs';
import {indexableEnvironment,pageModel,renderSeo,sitemap,robots} from './server/seo.mjs';
import {reachProfiles,reachContactStatus} from './server/reach-newsletter.mjs';
import {createSubmissionSender} from './server/submissions.mjs';
import {createRequestGuard,contentPolicy} from './server/request-guard.mjs';
import {defaultSettings,configureSiteSettings,validateSiteSettings,validateSettingsUsage,sortProducts} from './public/site-settings.js?v=optionimages20261108';
import {createDeliveryEstimator,deliveryRates,warehouse} from './server/delivery.mjs';
import {salesEnabled,saleUnitPrice} from './public/sales-model.js?v=stockmobile20261107';
import {discountQuote,validateDiscountCodes} from './server/discounts.mjs';
import {rentalRateSets} from './public/rental-pricing-model.js?v=stockmobile20261107';
import {resolvedPackagePurchasePrice} from './public/business-purchase-model.js';
import {planTrashPurge} from './server/trash-purge.mjs';
import {changeProductLifecycle} from './server/product-lifecycle.mjs';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {remaining} from './public/catalog-model.js';
import {createMysqlStore} from './server/store.mjs';
import {catalogUpdate,removeRetiredCosts} from './server/catalog.mjs';
import {migrateProducts} from './server/walls.mjs';
import {digest,secretEqual,hashPassword,verifyPassword,sessionToken,issueSession,expiredCookie} from './server/auth.mjs';
import {staticImages,imageMime,mediaUsage} from './server/images.mjs';
import {mediaFilenamePlan,validateFilenameSelection} from './server/media-filenames.mjs';

function offerRequestToken(req,url){return req.headers.authorization?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];}
const root=path.dirname(fileURLToPath(import.meta.url)),publicRoot=path.join(root,'public');
const seed=JSON.parse(await readFile(path.join(root,'data/catalog-export-2026-10-17.json'),'utf8'));
seed.products=migrateProducts(removeRetiredCosts(seed.products));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.avif':'image/avif','.ico':'image/x-icon','.woff2':'font/woff2'};
function publicPurposeMembership(product){
 const overrides=product.purposeOverrides;
 // Older catalog scripts only read the explicit list. Emit the same effective
 // membership there while keeping the overrides and the stored editor values.
 return overrides&&Object.keys(overrides).some(purpose=>purpose!=='produksjon')
  ?{purposesExplicit:true,purposes:resolvedProductPurposes(product)}:{};
}
const publicProductFields=new Set(('active addonOnly brand builderCrop builderImage builderMirror businessPurchase buyoutUnitPrice category color components deliveryIncluded deliveryNote description dimensions gallery id image imageBounds imageDescriptions includes isExample isPackage isProposal isService material maxQuantity maximumQuantity minimumQuantity moduleRequired moduleRole moduleSeries moduleWidth monthPrice name offeringType packageCustomPricing packageEditable placeholderIcon price priceOnRequest purchasePrice purchasePriceMode purposeOrder purposeOverrides purposes purposesExplicit recommendedProducts relatedAddOns relatedPackages rentalAlternatives rentalEnabled rentalModuleMinimum rentalPricingMode rentalRates rentalRentedOut rentalRequiredQuantity rentalStartQuantity requiredProductId requiredProductQuantity saleEnabled salePrice serviceContents serviceGroup serviceOptionLabel serviceOrder servicePeriod serviceVariant sortOrder stock stylingContinuation subcategory suggestedAddOns swatchColor type unavailable variantDisplay variantGroup variantLabel variantOrder wallCover wallFrames wallGroup wallOrder weekPrice').split(' '));
const publicSettingFields=new Set('confirmationLeadDays catalogOrder landingContent collections categories pricing delivery home imageLabels imageNames contentPages'.split(' '));
const selectPublic=(obj,fields)=>Object.fromEntries(Object.entries(obj||{}).filter(([key])=>fields.has(key)));
export function publicCatalog(data){configureSiteSettings(data.settings);configureWorkflowPricing(data.settings);data={...data,products:withPackageAddons(data.products)};const projected={revision:data.revision,updatedAt:data.updatedAt,settings:selectPublic(data.settings,publicSettingFields),products:sortProducts(data.products.filter(p=>p.active&&!p.deletedAt)).map(p=>{const visible=selectPublic(p,publicProductFields);const rentalRates=rentalRateSets(p,data.products);return {...visible,...publicPurposeMembership(p),...(physicalRentalProduct(p)&&(p.qrStock||p.stock-p.unavailable<=0)?{rentalRentedOut:p.stock-p.unavailable<=0}:{}),buyoutUnitPrice:addonBuyoutPrice(p),rentalEnabled:p.rentalEnabled!==false,saleEnabled:salesEnabled(p),salePrice:saleUnitPrice(p),...rentalRates.standard,rentalRates,purchasePrice:resolvedPackagePurchasePrice(p,data.products),maxQuantity:remaining(p.id,{},data.products),includes:p.isPackage?(p.components||[]).map(c=>`${c.quantity} × ${data.products.find(x=>x.id===c.id)?.name||'Ukjent objekt'}`):undefined};})};
 // Keep display derivatives separate from inventory records and original gallery assets.
 const photoLabels=new Map();
 for(const product of projected.products){
  const source=product.image,studio=studioPhotos[source];
  // Module crops and joined covers are tied to their original source coordinates.
  if(product.moduleSeries)continue;
  const displayPath=(src,target=src)=>{
   const image=namedPhotoPath(target);
   if(image===src)return src;
   if(isKiPhoto(src,{imageLabels:projected.settings.imageLabels||[]}))photoLabels.set(image,true);
   if(product.imageDescriptions?.[src])product.imageDescriptions={...product.imageDescriptions,[image]:product.imageDescriptions[src]};
   return image;
  };
  if(studio)product.imageBounds=studio.imageBounds;
  if(source)product.image=displayPath(source,studio?.image);
  if(product.gallery?.length)product.gallery=product.gallery.map(src=>displayPath(src));
 }
 if(photoLabels.size)projected.settings.imageLabels=[...(projected.settings.imageLabels||[]),...Array.from(photoLabels,([url,generated])=>({url,generated}))];
 // QR flags are required for outstanding reservations but must never enter the response.
 Object.defineProperty(projected,'inventoryFlags',{value:data.products.filter(p=>p.active&&!p.deletedAt&&p.qrStock).map(p=>({id:p.id,qrStock:true}))});
 Object.defineProperty(projected,'productDates',{value:new Map(data.products.map(p=>[p.id,p.updatedAt]))});
 return projected;
}
const error=(message,status=400)=>Object.assign(Error(message),{status});
async function bytes(req,max){if(Number(req.headers['content-length'])>max)throw error('Filen eller forespørselen er for stor.',413);let length=0,large=false;const chunks=[];for await(const chunk of req){length+=chunk.length;if(length>max){large=true;chunks.length=0;}else if(!large)chunks.push(chunk);}if(large)throw error('Filen eller forespørselen er for stor.',413);return Buffer.concat(chunks);}
async function json(req,max=1500000){if(!req.headers['content-type']?.startsWith('application/json'))throw error('Forventet JSON.',415);try{const value=JSON.parse((await bytes(req,max)).toString('utf8'));if(!value||typeof value!=='object'||Array.isArray(value))throw error('Forventet et JSON-objekt.');return value;}catch(e){if(e.status)throw e;throw error('Ugyldige data.');}}

import {createUploadGate} from './server/proposal-upload.mjs';
export function createServer(options={}){
 const receiveProposal=createUploadGate(),pdfScripts=new Map();
 const env=options.env||process.env,store=options.store||createMysqlStore(env,seed);
 const origin=options.origin||env.APP_ORIGIN||'https://blueviolet-ant-597153.hostingersite.com';
 // Only the configured HTTPS origin opts in; do not impose HTTPS on local HTTP previews or unrelated subdomains.
 const transportSecurity=new URL(origin).protocol==='https:'?{'Strict-Transport-Security':'max-age=31536000'}:{};
 const setupKey=options.setupKey??env.ADMIN_SETUP_KEY??'',secure=options.secureCookies??true,cookieName=secure?'__Host-konsept_session_mfa':'konsept_session_mfa',challengeCookie=secure?'__Host-konsept_login':'konsept_login';
 const adminCodes=createAdminCodeSender(env,store,options.sendAdminMail);
 const submissions=createSubmissionSender(env,store,options.sendMail);
 const delivery=createDeliveryEstimator(env,options.deliveryFetch,{reserve:store.enabled?now=>store.reserveDeliveryCall(now):undefined});
 async function readCatalog(){const data=await store.readCatalog(),site=store.readSiteSettings?await store.readSiteSettings():{settings:defaultSettings};const settings=configureSiteSettings(site.settings);return {...data,settings};}
 // Keep editorial overrides (including hidden profiles) out of all public JSON.
 const informationByCatalog=new WeakMap(),englishByCatalog=new WeakMap(),translator=createTranslator();
 let englishDefaults;
 function projectCatalog(data){
  const catalog=publicCatalog(data);
  informationByCatalog.set(catalog,data.settings?.informationPages||{});
  if(data.settings?.english||data.products.some(p=>p.english)){
   englishByCatalog.set(catalog,defaults=>publicEnglish(data.settings,data.products,defaults));
  }
  return catalog;
 }
 const publicCache=createPublicCatalogCache(async()=>store.enabled?readCatalog():{...seed,settings:defaultSettings},projectCatalog,options.publicCatalogCache);

 const thumbnails=createCatalogThumbnailer(options.thumbnailOptions);let mediaActive=0;
 const invalidatePublic=()=>publicCache.invalidate();
 let images;const enterRequest=createRequestGuard(options.requestGuard),enterInternalRequest=createRequestGuard(options.requestGuard),enterAuth=createRequestGuard({maxActive:2,maxClientActive:2});
 const server=http.createServer(async(req,res)=>{
  let language = null;
  let storefrontUrl,translations;
  async function readPublicCatalog(){
   const data=await publicCache.get();
   if(language==='en'&&englishByCatalog.has(data)){
    englishDefaults??=templateFields(await readHtmlTemplate('index.html'));
    translations=englishByCatalog.get(data)(englishDefaults);
   }
   configureSiteSettings(data.settings);return data;
  }
  const send=(status,body,type='text/plain; charset=utf-8',headers={})=>{
   if(language && type.startsWith('text/html') && status===200){
    body=languageMarkup(body,storefrontUrl,language,translations);
    headers={...headers,'Content-Language':language,'Cache-Control':'private, no-store',Vary:[headers.Vary||res.getHeader('Vary'),'Cookie'].filter(Boolean).join(', ')};
    // Keep language switches out of search results. The clean Norwegian URL
    // and the dedicated English event page retain their own indexing rules.
    if(storefrontUrl.pathname+storefrontUrl.search!==englishEventPath && storefrontUrl.searchParams.has('lang') && headers['X-Robots-Tag']?.startsWith('index,')){
     headers['X-Robots-Tag']='noindex, follow';
     body=body.replace(/<meta name="robots" content="[^"]*">/i,'<meta name="robots" content="noindex, follow">');
    }
   }
   res.writeHead(status,{'Content-Type':type,'X-Konseptuell-Version':'20261216-offer-choices','Content-Security-Policy':contentPolicy+"; frame-ancestors 'none'",'Permissions-Policy':'camera=(), microphone=(), geolocation=()','X-Content-Type-Options':'nosniff','X-DNS-Prefetch-Control':'off','Referrer-Policy':'same-origin','X-Frame-Options':'DENY','X-Robots-Tag':'noindex, nofollow, noarchive','Cache-Control':'no-store',...transportSecurity,...headers});res.end(req.method==='HEAD'?undefined:body);};
  const out=(status,data,headers)=>send(status,JSON.stringify(data),'application/json; charset=utf-8',headers);
  const redirect=location=>send(302,'','text/plain',{Location:location});
  const authenticated=async()=>{const token=sessionToken(req,cookieName);return token.length===43&&!!(await store.session(digest(token)));};
  let pathname='';
  const missing=async()=>send(404,await readFile(path.join(publicRoot,'404.html')),'text/html; charset=utf-8',{'X-Robots-Tag':'noindex, nofollow','Cache-Control':'no-store'});
  try{
   // The styling domains share this host. Never forward form data or private links.
   const hosts=[req.headers.host,req.headers['x-forwarded-host']].flatMap(value=>String(value||'').split(',')).map(value=>value.trim().toLowerCase().replace(/:\d+$/,'').replace(/\.$/,''));
   if(hosts.some(host=>['konseptboligstyling.com','www.konseptboligstyling.com'].includes(host))){
    if(!['GET','HEAD'].includes(req.method))return send(405,'','text/plain',{Allow:'GET, HEAD'});
    return send(301,'','text/plain',{Location:'https://konseptboligstyling.no/'});
   }
   const url=new URL(req.url,'http://localhost');try{pathname=decodeURIComponent(url.pathname);}catch{return send(400,'Ugyldig URL.');}
   if(['GET','HEAD'].includes(req.method)&&new URL(origin).hostname==='konseptuell.no'&&hosts.includes('www.konseptuell.no'))return send(308,'','text/plain',{Location:'https://konseptuell.no'+url.pathname+url.search});
   const indexing=store.enabled&&indexableEnvironment(origin,env,hosts);
   storefrontUrl=url;
   language=storefrontLanguage(req,res,url,secure);
   if(pathname==='/anledning.html'&&(url.searchParams.get('anledning')==='boligfoto'||(!url.searchParams.has('anledning')&&url.searchParams.get('bruk')==='boligsalg'))&&['GET','HEAD'].includes(req.method))return send(308,'','text/plain',{Location:'/utvalg.html?bruk=boligsalg'});
   if(pathname==='/index.html'&&['GET','HEAD'].includes(req.method))return send(308,'','text/plain',{Location:'/'+url.search});
   if(['GET','HEAD'].includes(req.method)&&hosts.includes('konseptuell.no')&&req.headers['x-forwarded-proto']==='http')return send(308,'','text/plain',{Location:'https://konseptuell.no'+url.pathname+url.search});
   if(pathname==='/robots.txt'&&['GET','HEAD'].includes(req.method))return send(200,robots(indexing));
   if(pathname.startsWith('/api/')||pathname.startsWith('/proposal-pdf/')||pathname==='/mcp'){
    const guard=pathname.startsWith('/api/styling/')||pathname.startsWith('/api/admin/')?enterInternalRequest:enterRequest;
    const release=guard(digest(String(req.socket.remoteAddress||'shared')));
    if(!release)return out(429,{error:'For mange forespørsler. Vent litt og prøv igjen.'},{'Retry-After':'60'});
    res.once('finish',release);res.once('close',release);
    if(['/api/styling/login','/api/styling/claim','/api/admin/login','/api/admin/login/verify','/api/admin/setup','/api/admin/password'].includes(pathname)&&!['GET','HEAD'].includes(req.method)){
     const releaseAuth=enterAuth('auth');if(!releaseAuth)return out(429,{error:'Innlogging er opptatt. Vent litt og prøv igjen.'},{'Retry-After':'5'});
     res.once('finish',releaseAuth);res.once('close',releaseAuth);
    }
   }
   const auditAction=securityAction(req.method,pathname);
   if(auditAction&&store.recordSecurityEvent&&req.headers.origin===origin){
    res.once('finish',()=>{store.recordSecurityEvent(auditAction,res.statusCode,Date.now()).catch(()=>{
     console.error('security_event_write_failed',auditAction,res.statusCode);
    });});
   }
   if(pathname==='/mcp'){
    if(req.method!=='POST')return send(405,'','text/plain',{Allow:'POST'});
    if(req.headers.origin && ![origin,'https://konseptuell.no'].includes(req.headers.origin))return out(403,{error:'Unknown origin'});
    const response=dispatchMcp(await json(req,8192));
    return response?out(200,response):send(202,'');
   }
   if(['GET','HEAD'].includes(req.method)){
    const discovery={Link:'</llms.txt>; rel="describedby"; type="text/plain", </index.md>; rel="alternate"; type="text/markdown", </.well-known/mcp/server-card.json>; rel="service-desc"; type="application/json"',Vary:'Accept'};
    if(pathname==='/.well-known/mcp/server-card.json')return out(200,serverCard,{'Access-Control-Allow-Origin':'*'});
    if(pathname==='/llms.txt')return send(200,siteGuide(),'text/plain; charset=utf-8');
    if(pathname==='/')for(const [name,value] of Object.entries(discovery))res.setHeader(name,value);
    if(pathname==='/index.md'||(pathname==='/'&&wantsMarkdown(req.headers.accept)))return send(200,siteGuide(),'text/markdown; charset=utf-8',{...discovery,'X-Robots-Tag':indexing?'index, follow':'noindex, nofollow'});
   }
   if(pathname.startsWith('/api/styling/'))return await stylingApi({req,route:pathname.slice('/api/styling/'.length),store,origin,secure,authenticated,json,out,invalidatePublic,returnMail:submissions,sendInvitation:adminCodes.sendStylistInvitation});
   if(pathname==='/styling/index.html' && ['GET','HEAD'].includes(req.method))return send(200,await readFile(path.join(root,'server/templates/styling.html')),'text/html; charset=utf-8',{'Permissions-Policy':'camera=(self), microphone=(), geolocation=()'});
   if(['GET','HEAD'].includes(req.method)&&['/proposal-pdf/pdf.min.mjs','/proposal-pdf/pdf.worker.min.mjs'].includes(pathname)){
    if(!pdfScripts.has(pathname))pdfScripts.set(pathname,readFile(path.join(root,'node_modules/pdfjs-dist/legacy/build',path.basename(pathname))).catch(e=>{pdfScripts.delete(pathname);throw e;}));
    return send(200,await pdfScripts.get(pathname),'text/javascript; charset=utf-8',{'Cache-Control':'public, max-age=86400'});
   }
   if(pathname==='/api/proposal-upload'){
    if(req.method!=='POST')return out(405,{error:'Metoden støttes ikke.'});
    if(req.headers.origin!==origin)return out(403,{error:'Last inn siden på nytt.'});
    if(!submissions.enabled)return out(503,{error:'Innsending er ikke tilgjengelig.'});
    const peer=digest(String(req.socket.remoteAddress||'shared'));
    const result=await receiveProposal(req,peer,(input,upload)=>submissions.submit(input,[],peer,{upload}));
    return out(200,result);
   }
   if(pathname==='/api/submissions'){
    if(req.method==='GET')return out(200,{enabled:submissions.enabled,...(submissions.newsletterEnabled?{newsletterEnabled:true}:{})},{'Cache-Control':'no-store'});
    if(req.method!=='POST')return out(405,{error:'Metoden støttes ikke.'});
    if(req.headers.origin!==origin)return out(403,{error:'Last inn siden på nytt før du sender.'});
    const input=await json(req,90000),catalog=store.enabled?await readCatalog():seed;
    return out(200,await submissions.submit(input,catalog.products,digest(String(req.socket.remoteAddress||'shared')),{confirmationLeadDays:catalog.settings?.confirmationLeadDays,verifyDelivery:(...args)=>delivery.verifyQuote(...args,catalog.products)}));
   }
   if(pathname==='/aksepter-tilbud.html'&&['GET','HEAD'].includes(req.method))return send(200,await readFile(path.join(root,'server/templates/offer.html')),'text/html; charset=utf-8',{'Referrer-Policy':'no-referrer'});
   if(pathname==='/api/newsletter-confirm'&&req.method==='POST'){
    if(req.headers.origin!==origin)return out(403,{error:'Ugyldig opprinnelse.'});
    if(!submissions.newsletterEnabled||!store.confirmNewsletter)return out(503,{ok:false});
    const {id,token}=await json(req,1024);
    if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id)||!await store.confirmNewsletter(id,token,Date.now()))return out(400,{ok:false});
    void submissions.flush();return out(200,{ok:true},{'Cache-Control':'no-store'});
   }
   if(['/api/offer-terms','/api/offer-acceptance'].includes(pathname)&&url.searchParams.has('token'))return out(404,{error:'Ugyldig lenke.'});
   if(pathname==='/api/offer-terms'&&req.method==='GET'){
    if(!store.enabled||!store.offerAcceptance)return out(503,{error:'Tilbudet er midlertidig utilgjengelig.'});
    const result=await store.offerAcceptance(offerRequestToken(req,url),false,{},true),terms=result.rentalTerms;if(!terms)throw error('Dette tilbudet har ikke lagrede leiebetingelser.',404);
    return send(200,await rentalTermsPdf(terms),'application/pdf',{'Content-Disposition':'attachment; filename="'+rentalTermsFilename(terms)+'"','Referrer-Policy':'no-referrer'});
   }
   if(pathname==='/api/offer-acceptance'){
    if(!store.enabled||!store.offerAcceptance)return out(503,{error:'Tilbudet er midlertidig utilgjengelig.'});
    if(!['GET','POST'].includes(req.method))return out(405,{error:'Metoden støttes ikke.'});
    if(req.method==='POST'&&req.headers.origin!==origin)return out(403,{error:'Last inn tilbudssiden på nytt.'});
    const input=req.method==='POST'?await json(req,15000):{},token=req.method==='POST'?input.token:offerRequestToken(req,url);
    const result=await store.offerAcceptance(token,req.method==='POST',input);if(req.method==='POST')void submissions.flush();
    return out(200,result,{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});
   }
   if(pathname==='/api/rental-availability'&&req.method==='GET'){
    const start=url.searchParams.get('start'),end=url.searchParams.get('end');if(!/^\d{4}-\d{2}-\d{2}$/.test(start||'')||!/^\d{4}-\d{2}-\d{2}$/.test(end||'')||start>end)throw error('Velg gyldige datoer.');
    const catalog=await readPublicCatalog(),records=store.enabled&&store.outstandingReservations?await store.outstandingReservations(catalog.inventoryFlags):store.enabled&&store.workflowRecords?await store.workflowRecords():[];return out(200,{reserved:Object.fromEntries(catalog.products.map(p=>[p.id,reservedQuantity(records,p.id,start,end)]))});
   }
   if(pathname==='/api/delivery-estimate'){
    if(req.method==='GET'){if(store.enabled)await readCatalog();return out(200,{enabled:delivery.enabled,rates:deliveryRates,warehouse});}
    if(req.method!=='POST')return out(405,{error:'Metoden støttes ikke.'});
    if(req.headers.origin!==origin)return out(403,{error:'Last inn siden på nytt før du beregner frakt.'});
    const input=await json(req,20000),catalog=store.enabled?await readCatalog():seed;return out(200,await delivery.estimate(input,digest(String(req.socket.remoteAddress||'shared')),catalog.products));
   }
   const admin=pathname==='/admin'||pathname.startsWith('/admin/')||pathname==='/api/admin'||pathname.startsWith('/api/admin/');
   if(admin){
    if(!store.enabled)return out(503,{error:'Administrasjonen venter på databaseinnstillinger i Hostinger.'});
    if(!['GET','HEAD'].includes(req.method)&&req.headers.origin!==origin)return out(403,{error:'Ugyldig opprinnelse. Last inn siden på nytt.'});
    if(pathname==='/api/admin/status'&&req.method==='GET'){
     const user=await store.admin(),signedIn=await authenticated();
     const state={authenticated:signedIn,setupRequired:!user,setupAvailable:!user&&setupKey.length>=24};
     if(user&&!signedIn){
      const token=sessionToken(req,challengeCookie);
      if(token.length===43)Object.assign(state,await store.adminChallengeStatus(digest(token),adminStamp(user),Date.now()));
      state.passwordWait=await store.attemptWait(digest('login:'+req.socket.remoteAddress));
     }
     return out(200,state,{'Cache-Control':'no-store'});
    }
    if(pathname==='/api/admin/setup'&&req.method==='POST'){
     if(await store.admin())return out(409,{error:'Administrator er allerede opprettet. Logg inn.'});
     if(setupKey.length<24)return out(503,{error:'Engangsnøkkel må konfigureres i Hostinger før oppsett.'});
     if(!await store.attempt(digest('setup:'+req.socket.remoteAddress)))return out(429,{error:'For mange forsøk. Vent 15 minutter.'});
     const data=await json(req,5000);
     if(typeof data.key!=='string'||!secretEqual(data.key,setupKey))return out(403,{error:'Feil engangsnøkkel.'});
     if(typeof data.email!=='string'||data.email.length>254||!/^\S+@\S+\.\S+$/.test(data.email)||typeof data.password!=='string'||data.password.length<12||data.password.length>128)return out(400,{error:'Oppgi gyldig e-post og et passord på 12–128 tegn.'});
     const created=await store.createAdmin(data.email.trim().toLowerCase(),await hashPassword(data.password));
     if(!created)return out(409,{error:'Administrator er allerede opprettet.'});
     return out(200,{ok:true,loginRequired:true});
    }
    if(pathname==='/api/admin/login'&&req.method==='POST'){
     const bucket=digest('login:'+req.socket.remoteAddress);
     if(!await store.attempt(bucket)){
      const wait=Math.max(1,await store.attemptWait(bucket));
      return out(429,{error:'For mange innloggingsforsøk.'},{'Retry-After':String(wait)});
     }
     const data=await json(req,5000),user=await store.admin();
     if(typeof data.email!=='string'||typeof data.password!=='string'||data.password.length>128)return out(401,{error:'Feil e-post eller passord.'});
     const verified=user&&await verifyPassword(data.password,user.passwordHash);
     if(!verified||!secretEqual(data.email.trim().toLowerCase(),user.email))return out(401,{error:'Feil e-post eller passord.'});
     await store.resetAttempts(bucket);
     const {token,resendWait}=await adminCodes.begin(user);
     return out(200,{ok:true,codeRequired:true,expiresIn:600,resendWait},{'Set-Cookie':adminCookie(challengeCookie,token,secure,600)});
    }
    if(pathname==='/api/admin/login/verify'&&req.method==='POST'){
     const data=await json(req,1000),pending=sessionToken(req,challengeCookie);
     if(pending.length!==43||typeof data.code!=='string'||!/^\d{6}$/.test(data.code))return out(401,{error:'Oppgi en gyldig sekssifret kode. Ved utløpt kode må du logge inn på nytt.'});
     const token=randomBytes(32).toString('base64url');
     if(!await store.consumeAdminCode(digest(pending),digest(pending+':'+data.code),digest(token),Date.now()))return out(401,{error:'Feil eller utløpt kode. Etter fem feil må du logge inn på nytt.'});
     return out(200,{ok:true},{'Set-Cookie':[adminCookie(cookieName,token,secure,28800),expiredCookie(challengeCookie,secure)]});
    }
    if(pathname==='/api/admin/logout'&&req.method==='POST'){
     const token=sessionToken(req,cookieName);if(token)await store.removeSession(digest(token));return out(200,{ok:true},{'Set-Cookie':expiredCookie(cookieName,secure)});
    }
    if(['/admin/login','/admin/login.html'].includes(pathname)&&['GET','HEAD'].includes(req.method))return send(200,await readFile(path.join(publicRoot,'admin/login.html')),'text/html; charset=utf-8');
    if(['/admin/login.js','/admin/admin.css'].includes(pathname)&&['GET','HEAD'].includes(req.method))return send(200,await readFile(path.join(publicRoot,pathname)),types[path.extname(pathname)]);
    if(!await authenticated())return pathname.startsWith('/api/')?out(401,{error:'Logg inn for å fortsette.'}):redirect('/admin/login');
    if(pathname==='/api/admin/translate'&&req.method==='POST'){
     const {texts}=await json(req,26000);
     return out(200,{translations:await translator.translate(texts)},{'Cache-Control':'private, no-store'});
    }
    if(pathname==='/api/admin/home-template'&&req.method==='GET')return send(200,await readHtmlTemplate('index.html'),'text/html; charset=utf-8');
    if(['/admin','/admin/','/admin/index.html'].includes(pathname)&&['GET','HEAD'].includes(req.method))return send(200,await readFile(path.join(publicRoot,'admin/index.html')),'text/html; charset=utf-8');
    if(pathname==='/api/admin/reach/profiles'&&req.method==='GET')return out(200,await reachProfiles(env),{'Cache-Control':'no-store'});
    if(pathname==='/api/admin/reach/contact'&&req.method==='GET'){
     const reference=url.searchParams.get('reference');
     if(!/^[a-f0-9-]{36}$/.test(reference||''))throw error('Ugyldig forespørselsreferanse.');
     const enquiry=await store.readEnquiry(reference);
     if(!enquiry?.snapshot?.newsletterConsent)throw error('Forespørselen har ikke nyhetsbrevsamtykke.',404);
     return out(200,await reachContactStatus(env,enquiry.snapshot.email),{'Cache-Control':'no-store'});
    }
    if(pathname==='/api/admin/availability'&&req.method==='POST'){
     const d=await json(req,2000);if(!/^\d{4}-\d{2}-\d{2}$/.test(d.start||'')||!/^\d{4}-\d{2}-\d{2}$/.test(d.end||'')||d.start>d.end)throw error('Velg gyldige datoer.');const catalog=await readCatalog(),records=store.outstandingReservations?await store.outstandingReservations(catalog.products):await store.workflowRecords();return out(200,{products:catalog.products.map(p=>({id:p.id,available:p.isService?null:Math.max(0,p.stock-p.unavailable-reservedQuantity(records,p.id,d.start,d.end,d.exclude))}))});
    }
    if(pathname==='/api/admin/pickup-slots'&&req.method==='POST'){const input=await json(req,2000);if(!Array.isArray(input.dates)||input.dates.length>2||!input.dates.every(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)))throw error('Velg gyldige datoer.');return out(200,{slots:await store.workflowSlots(input.dates,input.exclude)});}
    if(pathname==='/api/admin/return-email-test'){
     if(req.method==='GET')return out(200,workflowEmail({documentType:'return',test:true,workflow:{id:'TEST – ingen kundeordre'}}));
     if(req.method!=='POST')return out(405,{error:'Metoden støttes ikke.'});
     if(!submissions.enabled)throw error('E-postsending er ikke aktivert.',503);
     const input=await json(req,1000),result=await store.queueRentalReturnTest(input.email);void submissions.flush();return out(200,result);
    }
    if(pathname==='/api/admin/enquiries'&&req.method==='POST'){
     return out(201,await store.createManualOffer(await json(req,4000)));
    }
    if(pathname==='/api/admin/project-templates'){
     if(req.method==='GET')return out(200,{templates:await store.projectTemplates()});
     if(req.method==='POST'){await store.saveProjectTemplate(await json(req,2000));return out(201,{ok:true});}
    }
    const attachment=pathname.match(/^\/api\/admin\/enquiries\/([a-f0-9-]{36})\/attachment$/);
    if(attachment&&req.method==='GET'){
     const image=await store.proposalAttachment(attachment[1]);
     if(!image)return out(404,{error:'Vedlegget er ikke tilgjengelig.'});
     return send(200,image,'image/jpeg',{'Content-Disposition':'attachment; filename="vedlegg-'+attachment[1]+'.jpg"','Cache-Control':'private, no-store','Cross-Origin-Resource-Policy':'same-origin'});
    }
    const projectFile=pathname.match(/^\/api\/admin\/enquiries\/([a-f0-9-]{36})\/(images)(?:\/([a-f0-9-]{36}))?$/);
    if(projectFile){
     const [,order,kind,id]=projectFile;
     if(kind==='images'&&req.method==='POST'&&!id)return out(201,await store.uploadProjectImage(order,await bytes(req,8*1024*1024)));
     if(kind==='images'&&req.method==='GET'&&id)return send(200,await store.projectImage(order,id),'image/jpeg');
    }
    if(pathname==='/api/admin/enquiries'&&req.method==='GET'){
     const [records,mail,archives,catalog]=await Promise.all([store.workflowRecords(),store.enquiryMailStatus(),store.warehouseArchiveIndex(),readCatalog()]);
     const attachments=new Set(await store.proposalAttachmentIds?.());
     for(const r of records)if(attachments.has(r.id))r.hasProposalAttachment=true;
     const progress=await store.rentalJobProgress?.(records);
     for(const r of records)if(progress?.has(r.id))r.jobProgress=progress.get(r.id);
     const index=new Map(archives.map(a=>[a.id,a]));
     for(const r of records)for(const h of r.history||[]){
      if(r.kind==='purchase'||h.type!=='confirmation'||!h.document?.workflow)continue;
      const archive=index.get(h.id);
      h.warehouseView={hasLabels:archive?Boolean(archive.hasLabels):h.document.hasLabels??historicalWarehouseItems(h.document.workflow.lines||[],catalog.products).some(i=>i.physical),sentAt:archive?.sentAt||null};
     }
     return out(200,{records,mail,manual:await store.manualEnquiries?.()||[]});
    }
    const manualClose=pathname.match(/^\/api\/admin\/manual-enquiries\/([a-f0-9-]{36})\/close$/);
    if(manualClose&&req.method==='POST'){
     const closed=await store.closeManualEnquiry(manualClose[1]);
     return closed?out(200,{ok:true}):out(404,{error:'Henvendelsen finnes ikke.'});
    }
    const warehousePdf=pathname.match(/^\/api\/admin\/enquiries\/([a-f0-9-]{36})\/warehouse\/([a-f0-9-]{36})\/(Plukkliste|Reservasjonsark)\.pdf$/);
    if(warehousePdf&&req.method==='GET'){
     const [,orderId,id,name]=warehousePdf;
     let archive=await store.warehouseArchive(orderId,id);
     if(!archive){
      const order=(await store.workflowRecords()).find(r=>r.id===orderId);
      const h=order?.history.find(h=>h.id===id&&h.type==='confirmation');
      const doc=h?.document;
      if(order?.kind==='purchase'||!doc?.workflow || doc.workflow.id!==orderId)throw error('Dokumentet finnes ikke.',404);
      const saved=(await store.readEnquiry(id))?.snapshot;
      let warehouse=saved?.warehouse;
      if(!warehouse){
       const original=(await store.readEnquiry(orderId))?.snapshot;
       warehouse={name:original?.name,company:original?.company,items:historicalWarehouseItems(doc.workflow.lines,(await readCatalog()).products)};
      }
      const message=await submissions.archivedWarehouseMessage({...doc,id,warehouse});
      archive={picklist:message.attachments[0].content,labels:message.attachments[1]?.content};
     }
     const pdf=name==='Plukkliste'?archive.picklist:archive.labels;
     if(!pdf)throw error('Ordren har ingen fysiske enheter å merke.',404);
     return send(200,pdf,'application/pdf',{'Content-Disposition':'inline; filename="'+name+'.pdf"'});
    }
    const diagnostic=pathname.match(/^\/api\/admin\/enquiries\/([a-f0-9-]{36})\/diagnostics$/);
    if(diagnostic&&req.method==='GET'){
     const r=(await store.workflowRecords()).find(r=>r.id===diagnostic[1]);if(!r)throw error('Henvendelsen finnes ikke.',404);
     const catalog=await readCatalog();configureWorkflowPricing(catalog.settings);
     const requested={start:url.searchParams.get('start')||r.start,end:url.searchParams.get('end')||r.end,scope:r.scope};
     return out(200,{revision:r.revision,status:r.status,storedDates:{start:r.start,end:r.end,deliveryDate:r.deliveryDate,pickupDate:r.pickupDate},storedDays:rentalDayCount(r.start,r.end),scope:r.scope,comparisonPeriod:requested,lines:r.lines.map(l=>{const p=catalog.products.find(p=>p.id===l.id);return {name:l.name,quantity:l.quantity,storedTotal:l.total,calculatedStoredPeriod:enquiryLineTotal(p,{...r,quantity:l.quantity},catalog.products),calculatedComparisonPeriod:enquiryLineTotal(p,{...requested,quantity:l.quantity},catalog.products)};})});
    }
    const readLink=pathname.match(/^\/api\/admin\/enquiries\/([a-f0-9-]{36})\/read-link$/);
    if(readLink&&req.method==='POST'){const input=await json(req,1000);return out(200,await store.renewOfferReadLink(readLink[1],input.revision));}
    const workflow=pathname.match(/^\/api\/admin\/enquiries\/([a-f0-9-]{36})\/(save|defer|preview|offer|accept|confirmation|cancel|complete|document|stop-follow-up)$/);
    if(workflow&&req.method==='POST'){
     const input=await json(req,200000),catalog=await readCatalog(),action=workflow[2];configureWorkflowPricing(catalog.settings);
     if(action==='document'){const r=(await store.workflowRecords()).find(r=>r.id===workflow[1]),doc=r?.history.find(h=>h.id===input.historyId);if(!doc)throw error('Dokumentet finnes ikke.',404);return out(200,workflowEmail(doc.document));}
     if(action==='preview')return out(200,await store.workflowPreview(workflow[1],input,catalog.products,input.documentType==='return'?'return':input.documentType==='confirmation'?'confirmation':'offer'));
     if((['offer','confirmation'].includes(action)||(action==='complete'&&input.sendThanks===true))&&!submissions.enabled)throw error('E-postsending er ikke aktivert.',503);
     const record=await store.changeWorkflow(workflow[1],input,action,catalog.products);
     void submissions.flush();
     return out(200,{record});
    }
    if(pathname==='/api/admin/enquiry-mail-health'&&req.method==='GET')return out(200,enquiryHealth(await store.enquiryMailHealth(Date.now()),submissions.enabled));
    if(pathname==='/api/admin/enquiry-mail'&&req.method==='GET')return out(200,{messages:await store.enquiryMailStatus()});
    if(pathname==='/api/admin/enquiry-mail/retry'&&req.method==='POST'){
     const data=await json(req,1000);if(!/^[a-f0-9-]{36}$/.test(data.reference||'')||!['internal','customer','newsletter'].includes(data.channel))throw error('Ugyldig sendereferanse.');
     if(data.channel==='newsletter'&&!submissions.newsletterEnabled)throw error('Reach er ikke aktivert.',503);
     const queued=await store.retryEnquiryMail(data.reference,data.channel,data.acknowledgeUncertain===true);if(!queued)return out(409,{error:'E-posten er allerede sendt, venter i kø eller behandles. Last inn status på nytt.'});void submissions.flush();return out(200,{ok:true});
    }
    if(pathname==='/api/admin/account'&&req.method==='GET'){const user=await store.admin();return out(200,{email:user.email});}
    if(pathname==='/api/admin/password'&&req.method==='PUT'){
     const data=await json(req,5000);if(typeof data.password!=='string'||data.password.length<12||data.password.length>128||data.password!==data.confirmation)return out(400,{error:'Passordene må være like og ha 12–128 tegn.'});
     const user=await store.admin();
     if(!await store.attempt(digest('change-password:'+user.email)))return out(429,{error:'For mange forsøk. Vent 15 minutter.'});
     if(typeof data.currentPassword!=='string'||!data.currentPassword||data.currentPassword.length>128||!await verifyPassword(data.currentPassword,user.passwordHash))return out(403,{error:'Skriv inn riktig nåværende passord.'});
     await store.resetAttempts(digest('change-password:'+user.email));
     const token=sessionToken(req,cookieName);const passwordHash=await hashPassword(data.password);const changed=await store.changePassword(digest(token),passwordHash);if(!changed)return out(401,{error:'Innloggingen er utløpt. Logg inn på nytt.'});return out(200,{ok:true,notificationSent:await adminCodes.notifyPasswordChanged(user.email)},{'Set-Cookie':await issueSession(store,cookieName,secure,adminStamp({...user,passwordHash}))});
    }
    if(pathname==='/api/admin/trash/purge'&&req.method==='POST'){
     const input=await json(req,400000),current=await readCatalog();if(input.revision!==current.revision)return out(409,{error:'Katalogen er endret. Last inn på nytt før du fortsetter.'});images??=staticImages(publicRoot);const trash=await store.mediaTrashState(),purged=await store.purgedMedia(),all=[...(await store.mediaList()),...(await images)].filter(m=>!purged.includes(m.url)).map(m=>({...m,deletedAt:trash[m.url]||''}));const plan=planTrashPurge(current,all,input),products=catalogUpdate(plan.products,current.products),saved=await store.purgeTrash(current.revision,products,plan.mediaUrls);if(saved){invalidatePublic();thumbnails.clear();}return saved?out(200,saved):out(409,{error:'Katalogen er endret. Last inn på nytt før du fortsetter.'});
    }
    const lifecycle=pathname.match(/^\/api\/admin\/products\/([a-z0-9_-]+)\/(trash|restore)$/);
    if(lifecycle&&req.method==='POST'){const data=await json(req,5000),current=await readCatalog();if(data.revision!==current.revision)return out(409,{error:'Katalogen er endret. Last inn på nytt før du fortsetter.'});const products=catalogUpdate(changeProductLifecycle(current.products,lifecycle[1],lifecycle[2]),current.products);const saved=await store.saveCatalog(current.revision,products);if(saved)invalidatePublic();return saved?out(200,saved):out(409,{error:'Katalogen er endret. Last inn på nytt før du fortsetter.'});}
    if(pathname==='/api/admin/discounts'){
     if(req.method==='GET')return out(200,await store.readDiscountCodes());
     if(req.method==='PUT'){const data=await json(req,100000);if(!Number.isInteger(data.revision))throw error('Ugyldig versjon.');const codes=validateDiscountCodes(data.codes),saved=await store.saveDiscountCodes(data.revision,codes);return saved?out(200,saved):out(409,{error:'Rabattkodene er endret. Last inn siden på nytt.'});}
    }
    if(pathname==='/api/admin/site-settings'){
     if(req.method==='GET')return out(200,await store.readSiteSettings());
     if(req.method==='PUT'){const input=await json(req,1000000);if(!Number.isInteger(input.revision))throw error('Ugyldig versjon.');const catalog=await readCatalog();let settings;try{const current=(await store.readSiteSettings()).settings;const {catalogOrder: requestedOrder, ...otherSettings}=input.settings;
     const {catalogOrder: existingOrder, ...storedSettings}=current;
     if(requestedOrder!==undefined && isDeepStrictEqual(otherSettings,storedSettings)){
      settings={...current,catalogOrder:validateCatalogOrder(requestedOrder)};
     }else{
     const home=input.settings.home&&{...input.settings.home};if(home)for(const key of ['productsHeading','productsIntro'])if(home[key]===undefined&&current.home?.[key]!==undefined)home[key]=current.home[key];const collections=input.settings.collections===undefined?current.collections:input.settings.collections;
     if(collections && typeof collections==='object' && !Array.isArray(collections) && collections.purposeCategories===undefined && current.collections?.purposeCategories)collections.purposeCategories=current.collections.purposeCategories;
     settings=validateSiteSettings({...input.settings,english:input.settings.english===undefined?current.english:input.settings.english,informationPages:input.settings.informationPages===undefined?current.informationPages:input.settings.informationPages,confirmationLeadDays:input.settings.confirmationLeadDays??current.confirmationLeadDays,collections,home,catalogOrder:input.settings.catalogOrder??current.catalogOrder});validateSettingsUsage(settings,catalog.products);}}catch(e){throw error(e.message);}const saved=await store.saveSiteSettings(input.revision,settings);if(saved){configureSiteSettings(settings);invalidatePublic();}return saved?out(200,saved):out(409,{error:'Innstillingene er endret i en annen fane. Last inn på nytt før lagring.'});}
     return out(405,{error:'Metoden støttes ikke.'});
    }
    if(pathname==='/api/admin/catalog/image-descriptions'&&req.method==='POST'){
     const input=await json(req);
     if(!Array.isArray(input.entries)||!input.entries.length||input.entries.length>6500||
        input.entries.some(row=>!row||typeof row.id!=='string'||typeof row.url!=='string'||typeof row.text!=='string'||!row.text.trim()||row.text.trim().length>300))
       throw error('Ugyldige bildebeskrivelser.');
     if(!Number.isInteger(input.revision))throw error('Ugyldig katalogversjon.');
     const saved=await store.approveImageDescriptions(input.revision,input.entries);
     if(!saved)return out(409,{error:'Katalogen er endret. Last inn på nytt før du godkjenner.'});
     invalidatePublic();
     return out(200,await readCatalog());
    }
    if(pathname==='/api/admin/product-english'&&req.method==='PUT'){
     const {id,revision,english}=await json(req,85000);
     const catalog=await readCatalog();
     if(revision!==catalog.revision)return out(409,{error:'Katalogen er endret. Last inn på nytt.'});
     const item=catalog.products.find(p=>p.id===id&&!p.deletedAt);
     if(!item)throw error('Produktet finnes ikke.',404);
     let validated;
     try{validated=validateEnglish(english,item);}catch(e){throw error(e.message);}
     if(Object.keys(validated).length!==Object.keys(english).length)throw error('Norsk tekst er endret. Sjekk den engelske teksten på nytt.');
     if(!await store.saveProductEnglish(revision,id,validated))return out(409,{error:'Katalogen er endret. Last inn på nytt.'});
     invalidatePublic();
     return out(200,await readCatalog());
    }
    if(pathname==='/api/admin/catalog'){
     if(req.method==='GET')return out(200,await readCatalog());
     if(req.method==='PUT'){
      const data=await json(req,3000000);
      if(!Number.isInteger(data.revision)||data.revision<0)throw error('Ugyldig katalogversjon.');
      const current=await readCatalog();
      const products=catalogUpdate(data.products,current.products);
      let result;
      if(data.registerStock!==undefined){
       const {id,count}=data.registerStock??{};
       const product=products.find(p=>p.id===id);
       if(!product||product.deletedAt||product.isService||product.isPackage||product.isExample||product.addonOnly||product.wallGroup||!Number.isInteger(count)||count<1||count>50)throw error('Velg et fysisk produkt og mellom 1 og 50 eksemplarer.');
       const key=value=>String(value??'').trim().normalize('NFKC').toLocaleLowerCase('nb');
       if(current.products.some(p=>p.id===id||!p.deletedAt&&(key(p.name)===key(product.name)||product.articleNumber&&key(p.articleNumber)===key(product.articleNumber))))throw error('Produktet finnes allerede. Registrer eksemplarer på det eksisterende produktet.',409);
       if(!store.saveCatalogWithStyling)throw error('QR-lageret er utilgjengelig.',503);
       product.stock=0;product.unavailable=0;
       result=await store.saveCatalogWithStyling(data.revision,products,{product,count,actor:(await store.admin()).email});
      }else result=await store.saveCatalog(data.revision,products);
      if(!result)return out(409,{error:'Katalogen er endret av en annen administrator. Last inn på nytt før du lagrer.'});
      invalidatePublic();
      return out(200,store.saveCatalogWithStyling?{...result,products:(await readCatalog()).products}:result);
     }
    }
    if(pathname==='/api/admin/media/filenames'){
     if(!['GET','POST'].includes(req.method))return out(405,{error:'Metoden støttes ikke.'});
     const [catalog,uploads,trash,purged]=await Promise.all([readCatalog(),store.mediaList(),store.mediaTrashState(),store.purgedMedia()]);
     const unavailable=new Set([...Object.keys(trash),...purged]);
     const plan=url.searchParams.get('scope')==='products'?productFilenamePlan(uploads,catalog.products,unavailable):mediaFilenamePlan(uploads,catalog.products,catalog.settings,unavailable);
     if(req.method==='GET')return out(200,{entries:plan});
     const input=await json(req,600000),entries=validateFilenameSelection(input.entries,plan);
     await store.renameMediaFiles(entries);return out(200,{renamed:entries.length});
    }
    if(['/api/admin/media/trash','/api/admin/media/restore'].includes(pathname)&&req.method==='POST'){
     const input=await json(req,5000);if(typeof input.url!=='string'||input.url.length>500)return out(400,{error:'Ugyldig bildelenke.'});images??=staticImages(publicRoot);const purged=await store.purgedMedia(),all=[...(await store.mediaList()),...(await images)].filter(m=>!purged.includes(m.url)),image=all.find(m=>m.url===input.url);if(!image)return out(404,{error:'Bildet finnes ikke.'});
     if(pathname.endsWith('/trash')){const catalog=await readCatalog(),uses=mediaUsage(image,catalog.products,catalog.settings);if(uses.length)return out(409,{error:'Bildet brukes av '+uses.map(p=>p.name+(p.deletedAt?' (i papirkurven)':'')).join(', ')+'. Fjern bildet fra produktene først.'});await store.trashMedia(image.url);}else await store.restoreMedia(image.url);thumbnails.clear();return out(200,{ok:true});
    }
    if(pathname==='/api/admin/media'){
     if(req.method==='GET'){images??=staticImages(publicRoot);const data=await readCatalog();const all=[...(await store.mediaList()),...(await images)],trash=await store.mediaTrashState(),purged=await store.purgedMedia();return out(200,{images:all.filter(m=>!purged.includes(m.url)).map(image=>({...image,deletedAt:trash[image.url]||'',usedBy:mediaUsage(image,data.products,data.settings)}))});}
     if(req.method==='POST'){
      const body=await bytes(req,8*1024*1024),mime=imageMime(body);if(!mime)throw error('Velg JPG, PNG, WebP eller AVIF. SVG og andre filtyper støttes ikke.',415);
      let name;try{name=decodeURIComponent(req.headers['x-filename']||'bilde');}catch{name='bilde';}name=name.replace(/[\x00-\x1f/\\]/g,'').slice(0,180)||'bilde';
      const bounds=store.saveMediaBounds?await measureCatalogMotif(body).catch(()=>null):null;
      const saved=await store.addMedia(name,mime,body);
      if(bounds)await store.saveMediaBounds(saved.id,bounds);
      await store.restoreMedia(saved.url);thumbnails.clear();invalidatePublic();return out(201,saved);
     }
    }
    if(pathname.startsWith('/api/admin/'))return out(405,{error:'Metoden eller adressen støttes ikke.'});
   }
   if(pathname==='/api/discount/quote'&&req.method==='POST'){
    if(req.headers.origin!==origin)return out(403,{error:'Last inn siden på nytt.'});
    if(!store.enabled)return out(503,{error:'Rabattkoder er ikke tilgjengelige nå.'});
    if(!await store.attempt(digest('discount:'+req.socket.remoteAddress)))return out(429,{error:'For mange forsøk. Vent 15 minutter.'});
    const input=await json(req,20000),catalog=await readCatalog(),discounts=await store.readDiscountCodes();
    const quote=discountQuote(input,catalog.products,discounts.codes);return out(200,quote);
   }
   if(!['GET','HEAD'].includes(req.method))return send(405,'Metoden støttes ikke.');
   if(pathname==='/api/site-settings'){if(req.method!=='GET')return out(405,{error:'Metoden støttes ikke.'});const data=await readPublicCatalog();return out(200,{settings:data.settings});}
   if(pathname==='/api/catalog'){const data=await readPublicCatalog();return out(200,{...data,canAdmin:store.enabled&&await authenticated()});}
   if(pathname.startsWith('/api/'))return out(404,{error:'Fant ikke endepunktet.'});
   // Keep links in existing offers and cached product cards working.
   const oldSofaPhoto=/^\/(assets|cart-image\/(?:320|640))\/((?:quadrato|sando)-3-seter)-bohus\.jpg$/.exec(pathname);
   if(oldSofaPhoto&&['GET','HEAD'].includes(req.method))return send(308,'','text/plain',{Location:'/'+oldSofaPhoto[1]+'/'+oldSofaPhoto[2]+'.jpg'});
   const cartImage=/^\/cart-image\/(320|640)\/([\w.-]+\.(?:jpe?g|png|webp|avif))$/i.exec(pathname);
   if(cartImage)pathname='/assets/'+cartImage[2];
   const media=pathname.match(/^\/media\/([a-f0-9]{32})$/);
   pathname=originalPhotoPath(pathname);
   if(store.enabled&&(pathname.startsWith('/assets/')||media)){
    // Bound database-backed media requests independently of HTML/API traffic.
    if(mediaActive>=16)return send(503,'Bildet er opptatt. Prøv igjen om litt.','text/plain; charset=utf-8',{'Retry-After':'2'});
    mediaActive++;let released=false;const release=()=>{if(!released){released=true;mediaActive--;}};res.once('finish',release);res.once('close',release);
    const purged=store.mediaPurged?await store.mediaPurged(pathname):(await store.purgedMedia()).some(value=>decodeURIComponent(value)===pathname);
    if(purged)return send(404,'Fant ikke bildet.');
   }
   if(cartImage){
    if(!['GET','HEAD'].includes(req.method))return send(405,'Metoden støttes ikke.');
    const width=Number(cartImage[1]);
    const body=await thumbnails.get(pathname,width,async()=>({
     mime:types[path.extname(pathname).toLowerCase()],body:await readFile(path.join(publicRoot,pathname))
    }));
    return body?send(200,body,'image/jpeg',{'Cache-Control':'public, max-age=3600'}):await missing();
   }
   if(media){
    if(!store.enabled)return send(404,'Fant ikke bildet.');
    const requestedWidth=url.searchParams.get('thumb'),width=Number(requestedWidth);
    if(requestedWidth!==null&&!['320','640','1280'].includes(requestedWidth))return send(400,'Ugyldig bildestørrelse.');
    const headers={'Cache-Control':'public, max-age=31536000, immutable','X-Robots-Tag':indexing?'index, follow, max-image-preview:large':'noindex, nofollow, noarchive'};
    if(requestedWidth!==null){
     try{const body=await thumbnails.get(media[1],width,()=>store.media(media[1]));return body?send(200,body,'image/jpeg',headers):send(404,'Fant ikke bildet.');}
     catch{return send(503,'Bildet kunne ikke lastes. Prøv igjen om litt.','text/plain; charset=utf-8',{'Retry-After':'2'});}
    }
    const image=await store.media(media[1]);
    if(image?.name)headers['Content-Disposition']="inline; filename*=UTF-8''"+encodeURIComponent(image.name).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
    return image?send(200,image.body,image.mime,headers):send(404,'Fant ikke bildet.');
   }
   if(pathname.includes('\\')||pathname.includes('\0')||pathname.split('/').some(part=>part.startsWith('.')))return await missing();
   if(['/en','/en/','/en/index.html'].includes(pathname)&&['GET','HEAD'].includes(req.method)){
    return send(301,'','text/plain',{Location:englishEventPath});
   }
   if(pathname==='/tilpasset-foresporsel.html'&&['GET','HEAD'].includes(req.method)){
    const catalog=await readPublicCatalog();
    return send(200,initialSiteData(proposalPageHtml(await readHtmlTemplate('index.html'),language==='en',informationByCatalog.get(catalog)?.proposal),catalog),'text/html; charset=utf-8',{'X-Robots-Tag':'noindex, nofollow, noarchive'});
   }
   if(pathname==='/foresporsel.html'&&['GET','HEAD'].includes(req.method)){const mode=url.searchParams.get('type')==='kjop'?'buy':'rent';return send(200,initialSiteData(enquiryPageHtml(await readHtmlTemplate(mode==='buy'?'kjop.html':'utvalg.html'),mode,url.searchParams.has('kurvforsok')),await readPublicCatalog()),'text/html; charset=utf-8',{'X-Robots-Tag':'noindex, nofollow, noarchive'});}
   if(pathname==='/om-oss.html'&&['GET','HEAD'].includes(req.method))return send(308,'','text/plain',{Location:'/om-oss'});
   if(pathname==='/leieprodukt.html'&&url.searchParams.get('produkt')===retiredOakTableId){url.searchParams.set('produkt',oakTableId);return send(301,'','text/plain',{Location:url.pathname+url.search});}
   if(pathname==='/utvalg.html'&&url.searchParams.get('kategori')==='Servise'&&['GET','HEAD'].includes(req.method))return send(301,'','text/plain',{Location:'/leieprodukt.html?produkt=obj_b3af6675a38744e0bc567acc3c547849'});
   const seoPaths=['/om-oss','/','/utvalg.html','/anledning.html','/kjop.html','/leieprodukt.html','/kjopsprodukt.html','/kundeinfo.html','/midlertidig-moblering.html','/sitemap.xml'];
   if(seoPaths.includes(pathname)&&['GET','HEAD'].includes(req.method)){
    const release=enterRequest(digest(String(req.socket.remoteAddress||'shared')));if(!release)return send(429,'For mange forespørsler. Prøv igjen senere.','text/plain',{'Retry-After':'60'});res.once('finish',release);res.once('close',release);
    const catalog=await readPublicCatalog();
    if(pathname==='/sitemap.xml')return send(200,sitemap(catalog.products,indexing,catalog.settings,catalog.updatedAt,catalog.productDates),'application/xml; charset=utf-8');
    const model=eventModel(pageModel(pathname,url.searchParams,catalog.products,catalog.settings),language);
    if(pathname==='/kjop.html')model.saleCanAdmin=store.enabled&&await authenticated();
    if(model.product)model.productCanAdmin=store.enabled&&await authenticated();
    const sourcePath=['/midlertidig-moblering.html','/om-oss'].includes(pathname)?'/index.html':pathname==='/'?'/index.html':pathname;
    let source=await readHtmlTemplate(sourcePath.slice(1));
    if(model.status===404)return await missing();
    return send(model.status,renderSeo(source,model,catalog.products,indexing,catalog.settings,informationByCatalog.get(catalog)),'text/html; charset=utf-8',{'X-Robots-Tag':indexing&&model.status===200?'index, follow, max-image-preview:large':'noindex, nofollow, noarchive'});
   }
   const target=path.resolve(publicRoot,'.'+(pathname==='/'?'/index.html':pathname));if(!target.startsWith(publicRoot+path.sep))return await missing();
   if(pathname==='/404.html')return await missing();
   const type=types[path.extname(target).toLowerCase()];if(!type)return await missing();
   const downloadName=photoDownloadName(pathname);
   if(downloadName)res.setHeader('Content-Disposition','inline; filename="'+downloadName+'"');
   if(pathname.startsWith('/en/') && path.extname(target)==='.js')return send(200,await readFile(target),type,{'Cache-Control':'no-cache'});
   return send(200,await readFile(target),type,pathname.startsWith('/admin/')||path.extname(target)==='.html'?{}:{'Cache-Control':pathname.startsWith('/fonts/')&&path.extname(target)==='.woff2'?'public, max-age=31536000, immutable':'public, max-age=3600'});
  }catch(e){
   if(e.code==='ENOENT'||e.code==='EISDIR')return /\.(?:html)?$/.test(pathname)||!path.extname(pathname)?await missing():send(404,'Fant ikke filen.');
   if(pathname==='/api/proposal-upload'&&!req.complete)res.setHeader('Connection','close');
   if(e.status)return out(e.status,{error:e.message,...(e.code==='ADMIN_CODE_WAIT'?{code:e.code}:{})},e.retryAfter?{'Retry-After':String(e.retryAfter)}:{});
   if(e.message&&/^Ugyldig|^Katalogen|^Et bildevegg|^Rammene|^Bildeveggoppsett|^Objekt|^En modul|^Oppgi|^Pakker|^Anbefalinger|^Tilvalg|^Priser|^Prisen|^En pakke|^Utilgjengelig|^Bildelenken|^Bruk en/.test(e.message))return out(400,{error:e.message});
   console.error('Admin/katalog: '+(e.code||e.name||'serverfeil'));return out(503,{error:'Kunne ikke kontakte lagringen. Kontroller databaseinnstillinger eller prøv igjen.'});
  }
 });
 const emailTimer=setInterval(()=>void submissions.flush(),60000);emailTimer.unref();
 server.once('listening',()=>void submissions.flush());server.once('close',()=>{clearInterval(emailTimer);translator.stop();submissions.close();adminCodes.close();});
 server.requestTimeout=30000;server.headersTimeout=15000;server.maxHeadersCount=64;server.maxRequestsPerSocket=200;
 return server;
}
