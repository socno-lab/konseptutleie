import {rentalRepresentatives,linkedProducts} from '../public/rental-product-links.js';
import {schemaPhotos,photoAlt} from '../public/product-image-descriptions.js';
import {seasonPageCopy,seasonDescription} from '../public/season-page-copy.js?v=seasoncopy20261120';
import {messeSeoContent,messeDescription} from '../public/messe-seo-content.js?v=messeheading20261120';
import {aboutPageHtml} from './about-page.mjs';
import {contentPages} from '../public/page-model.js?v=fest20261114';
import {homeFirstPaint} from './home-first-paint.mjs';
import {occasionLandingView} from '../public/occasion-landing-view.js?v=seasoncopy20261120';
import {initialSiteData} from './initial-site-data.mjs';
import {customerInformationFirstPaint} from './customer-information-first-paint.mjs';
import {productFirstPaint} from './product-first-paint.mjs';
import {saleCatalogFirstPaint} from './sale-catalog-first-paint.mjs';
import {inlineCatalogStyles} from './catalog-styles.mjs';
import {catalogFirstPaint} from './catalog-first-paint.mjs';
import {catalogFilters} from '../public/catalog-filters.js?v=choicesfirst20261119';
import {catalogUsageMarkup} from '../public/catalog-usage-markup.js?v=mobilefirst20261119';
import {validPurpose} from '../public/rental-purpose-model.js?v=fest20261114';
import {rentalUsageState} from '../public/rental-usage-model.js?v=fest20261114';
import {renderMesseLanding} from '../public/messe-landing.js?v=fest20261114';
import {catalogIntroHtml,decorHeading} from '../public/catalog-intro.js';
import {purchaseProductText} from '../public/purchase-copy.js';
import {categoryLabel,getSiteSettings,configureSiteSettings} from '../public/site-settings.js?v=produktvalg2';
import {homeOccasionCards} from '../public/home-occasions.js?v=fest20261114';
import {matchesPurpose} from '../public/rental-purpose-model.js?v=fest20261114';
import {salesEnabled,saleUnitPrice} from '../public/sales-model.js?v=fest20261114';
export const siteOrigin='https://konseptuell.no';
export const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e=escapeHtml,money=n=>new Intl.NumberFormat('nb-NO',{minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2}).format(n)+' kr';
const url=(p,buy=false)=>(buy?'/kjopsprodukt.html':'/leieprodukt.html')+'?produkt='+encodeURIComponent(p.id);
const visible=p=>p.active&&!p.deletedAt&&!p.addonOnly;
const rental=p=>visible(p)&&p.rentalEnabled!==false;
export function indexableEnvironment(origin,env={},hosts=[]){return origin.replace(/\/$/,'')===siteOrigin&&!['test','development'].includes(env.NODE_ENV)&&env.SEO_INDEXING!=='false'&&hosts.includes('konseptuell.no');}
export const occasions={messe:['Møbler til messe og event','messe','Lei møbler til messestand, event og loungeområder. Velg bord, stoler og sofaer enkeltvis eller ta utgangspunkt i ferdige pakker.'],bedrift:['Møbler til arbeidsplassen','bedrift','Lei møbler til venterom, resepsjon og fellesområder. Send en forespørsel om enkeltmøbler eller en samlet løsning.'],produksjon:['Møbler og styling til din produksjon','produksjon','Reklamestyling, produktstyling og innredning av lokasjoner til foto, film og TV. Møbler og rekvisitter fra eget lager.'],bryllup:['Møbler til fest og sesong','fest','Lei møbler, servise og dekor til feiringen. Innhold, tilgjengelighet og transport avklares i tilbudet.'],jul:['Julepynt og møbler til jul og sesong','jul','Se juleoppsett, dekor og stylisttjenester til arbeidsplassen eller hjemmet. Omfang og pris avklares i tilbudet.'],boligfoto:['Møbelleie ved boligsalg','boligsalg','Lei enkeltmøbler til boligfoto og visning. For fullstyling eller delstyling kan du kontakte Konsept Boligstyling.'],alle:['Møbler til alle bruksområder','alle','Finn møbler til event, messe, bedrift og bolig. Se enkeltprodukter eller ferdige pakker.']};
// Search copy only: keep catalogue names, visible headings and commerce data intact.
function searchProductName(p){
 if(!p.moduleSeries||p.category!=='Sofaer'||/sofa/i.test(p.name))return p.name;
 if(/^Lys beige – /u.test(p.name))return 'modulsofa i '+p.name.replace(/^Lys/,'lys');
 return 'sofamodul – '+p.name;
}
const rentalCategoryDescriptions={
 'bord':'Lei spisebord, sofabord, sidebord og ståbord til messer, arrangementer og boligfoto. Velg bord som passer arealet og antall gjester, og be om et tilbud.',
 'stoler':'Lei spisestoler, barstoler, loungestoler og puffer til messer, selskaper og boligfoto. Se utvalget, velg antall og send en uforpliktende forespørsel.',
 'sofaer':'Lei sofaer og modulsofaer til loungeområder, messestander, venterom og boligfoto. Velg størrelse og oppsett, og be om et tilbud for ønsket leieperiode.',
 'senger':'Lei senger til gjester, midlertidig overnatting og boligfoto. Se modeller, mål og tilvalg, og send en uforpliktende forespørsel for ønsket periode.',
 'utemøbler':'Lei hagestoler, hagebord og utesofaer til terrassen, sommerfesten eller arrangementet. Velg møbler og antall, og be om et tilbud for ønsket leieperiode.',
 'servise':'Lei servise og glass til bryllup, selskaper og arrangementer. Fortell oss om antall gjester og ønsket borddekking, så avklarer vi innhold og pris.',
 'pakker':'Lei ferdige møbelpakker til lounge, mingling og venteområder. Se møbler og tilvalg i hver pakke, og send en forespørsel for ønsket antall og leieperiode.',
 'bilder':'Lei bilder og bildevegger til boligfoto, arbeidsplasser og arrangementer. Finn et uttrykk som passer rommet, og be om et uforpliktende tilbud.',
 'hyller':'Lei hyller, reoler og klesstativer til messestander, arbeidsplasser og boligfoto. Se mål og materialer, og be om et tilbud for ønsket leieperiode.',
 'belysning':'Lei bordlamper og gulvlamper til loungeområder, messestander, arbeidsplasser og boligfoto. Finn belysning som passer uttrykket, og be om et tilbud.',
 'tepper':'Lei tepper til loungeområder, messestander og boligfoto. Se størrelser, farger og materialer, og finn et teppe som samler møblene i rommet.',
 'kunstige planter':'Lei kunstige planter til messestander, kontorer, loungeområder og boligfoto. Velg høyde og uttrykk, og send en uforpliktende forespørsel.',
 'kunstige blomster':'Lei kunstige blomster til borddekking, boligfoto og arrangementer. Fortell oss om ønsket uttrykk, så avklarer vi sammensetning og pris i tilbudet.',
 'styling':'Få hjelp med styling og sesongdekor. Se ferdig pyntede juletrær, eller be om et forslag tilpasset lokalet, anledningen og ønsket uttrykk.',
 'speil':'Lei speil til boligfoto, visning og innredning av midlertidige rom. Se størrelser og utførelser, og be om et tilbud for ønsket leieperiode.',
 'skap':'Lei skap til boligfoto, messestander og midlertidig innredning. Se mål, materialer og utførelser, og send en uforpliktende forespørsel.',
 'annet':'Lei romdelere og andre møbler som kompletterer messestanden, loungeområdet eller rommet. Se utvalget og be om et tilbud for ønsket leieperiode.'
};
function rentalCategoryDescription(label){const intro=(rentalCategoryDescriptions[label.toLocaleLowerCase('nb-NO')]||'Lei '+label.toLocaleLowerCase('nb-NO')+' til event, messe og midlertidige rom.').split('. ')[0];return intro+'. Se oppgitte fastpriser og beregn leiesummen på nett for valgt bruk og periode. Større oppdrag prises individuelt.';}
export function pageModel(path,params,products,settings=getSiteSettings()){
 const previous=getSiteSettings();configureSiteSettings(settings);
 try{
  const model=buildPageModel(path,params,products,settings);
  if(!model.buy){
   const representatives=rentalRepresentatives(products);
   if(model.product?.moduleSeries)model.canonical=url(representatives.get(model.product.moduleSeries)||model.product);
   else if(!model.product)model.rentalLinks=representatives;
  }
  return model;
 }finally{configureSiteSettings(previous);}
}
function buildPageModel(path,params,products,settings){
 const categoryLabel=id=>settings.categories.find(c=>c.id===id)?.label||id;
 if(path==='/om-oss')return {status:200,h1:'Om oss',title:'Om oss – møt teamet | Konseptuell',description:'Møt teamet bak Konseptuell, en del av Konsept Boligstyling. Vi hjelper deg med møbler, interiør og dekor til leie og kjøp.',canonical:'/om-oss',items:[],buy:false};
 const buy=path==='/kjop.html'||path==='/kjopsprodukt.html',pool=products.filter(p=>buy?visible(p)&&salesEnabled(p):rental(p));
 if(['/leieprodukt.html','/kjopsprodukt.html'].includes(path)){
  const p=pool.find(p=>p.id===params.get('produkt'));if(!p)return {status:404,title:'Produktet er ikke tilgjengelig | Konseptuell',h1:'Produktet er ikke tilgjengelig',description:'Se det oppdaterte utvalget av møbler og dekor.',canonical:path,items:[],buy};
  const searchName=searchProductName(p);
  return {status:200,title:(buy?'Kjøp ':'Lei ')+searchName+' | Konseptuell',h1:p.name,description:[(buy?'Kjøp ':'Lei ')+searchName,p.material,buy?'Send en kjøpsforespørsel. Pris og levering bekreftes.':'Se oppgitte fastpriser og beregn leiesummen på nett for valgt bruk og periode. Større oppdrag prises individuelt; tjenester uten oppgitt pris prises på forespørsel.'].filter(Boolean).join('. '),canonical:url(p,buy),items:[p],product:p,productReturn:params.get('retur'),productPurpose:validPurpose(params.get('bruk')),productCategory:params.get('kategori')||'Alle',productUsage:rentalUsageState({purpose:validPurpose(params.get('bruk')),explicit:params.get('prisbruk')}),buy};
 }
 if(path==='/anledning.html'){
  let key=params.get('anledning')||Object.keys(occasions).find(k=>occasions[k][1]===params.get('bruk'))||'alle';if(key==='event')key='messe';const managed=contentPages(settings).find(p=>p.id===key);const [defaultTitle,legacyArea,defaultDescription]=occasions[key]||occasions.alle;const area=managed?.area||legacyArea,content=managed||settings.landingContent?.[key],h1=managed?seasonPageCopy(messeSeoContent(managed,products)).heading:content?.heading||defaultTitle,description=key==='messe'?messeDescription:key==='bryllup'?seasonDescription:content?.intro||defaultDescription;
  const selected=pool.filter(p=>matchesPurpose(p,area));
  return {status:200,h1,title:({messe:'Møbler til messe, stand og event – leie til fastpris',produksjon:'Møbler og styling til foto, film og reklame',jul:'Julepynt og pyntede juletrær til leie'}[key]||h1)+' | Konseptuell',description,canonical:'/anledning.html?bruk='+area+'&anledning='+(managed||occasions[key]?key:'alle'),items:selected,occasionKey:key,pageContent:managed?seasonPageCopy(messeSeoContent(managed,products)):null,buy:false};
 }
 if(path==='/midlertidig-moblering.html')return {status:200,h1:'Midlertidig møblering med møbler til leie',title:'Midlertidig møblering – leie møbler | Konseptuell',description:'Trenger du møbler i noen uker eller måneder? Velg sofaer, bord og stoler, og send en forespørsel med ønsket leieperiode.',canonical:path,items:pool.filter(p=>['Sofaer','Stoler','Bord','Hyller'].includes(p.category)),buy:false};
 if(path==='/utvalg.html'||path==='/kjop.html'){
  const housing=!buy&&params.get('bruk')==='boligsalg';
  const category=params.get('kategori'),validCategory=category==='Dekor'||category&&pool.some(p=>p.category===category||category==='Pakker'&&p.isPackage),items=(validCategory?pool.filter(p=>p.category===category||category==='Pakker'&&p.isPackage):pool).filter(p=>buy||matchesPurpose(p,validPurpose(params.get('bruk'))));
  const h1=buy?(validCategory?'Kjøp '+categoryLabel(category).toLocaleLowerCase('nb-NO'):'Kjøp møbler og interiør'):validCategory?(category==='Dekor'?decorHeading:category==='Pakker'?'Loungepakker og ferdige møbelpakker':categoryLabel(category)+' til leie'):housing?'Møbelleie ved boligsalg':'Møbler til leie';
  return {status:200,h1,title:h1+' | Konseptuell',description:buy?(validCategory?'Kjøp '+categoryLabel(category).toLocaleLowerCase('nb-NO')+' fra vårt salgssortiment. Send en uforpliktende forespørsel; pris og levering bekreftes i tilbudet.':'Se nye møbler og interiør fra salgssortimentet. Send en kjøpsforespørsel; pris og levering avklares før bekreftelse.'):category==='Dekor'?'Dekor til større møbelleveranser og stylingoppdrag. Vi setter sammen vaser, lysestaker, coffee table-bøker og dekor. Enkeltdekor leies ikke ut separat.':housing?'Lei enkeltmøbler til boligfoto og visning til oppgitte fastpriser. Velg datoer og beregn leiesummen på nett. Større oppdrag prises individuelt.':validCategory?rentalCategoryDescription(categoryLabel(category)):'Lei møbler og pakker til oppgitte fastpriser. Velg bruksområde og datoer og beregn leiesummen på nett. Større oppdrag prises individuelt.',canonical:path+(validCategory?'?kategori='+encodeURIComponent(category):housing?'?bruk=boligsalg':''),items,buy,catalogRefinement:{color:params.get('farge'),sort:params.get('sortering'),period:params.get('periode')},...(!buy?{catalogIntro:catalogIntroHtml(housing?'boligsalg':'alle',category),catalogCategory:category||'Alle',catalogSubcategory:params.get('underkategori')||'',catalogQuery:params.get('sok')||'',catalogUsage:{purpose:validPurpose(params.get('bruk')),...rentalUsageState({purpose:validPurpose(params.get('bruk')),explicit:params.get('prisbruk')})}}:{saleCategory:category||'',saleSubcategory:params.get('underkategori')||'',saleQuery:params.get('sok')||''})};
 }
 const info=path==='/kundeinfo.html';return {status:200,h1:info?'Kundeinformasjon':'Lei møbler og dekor',title:info?'Kontakt, vilkår og personvern | Konseptuell':'Lei møbler og dekor | Konseptuell',description:info?'Kontakt Konseptuell, og les om leie, kjøp, levering, personvern og informasjonskapsler.':'Lei møbler og dekor til boligfoto, visning, arbeidsplasser, messer og eventer. Velg enkeltprodukter eller en ferdig pakke. Du kan også kjøpe møbler.',canonical:info?path:'/',items:pool,buy:false};
}
function image(p,priority=false){return p?.image?`<img src="${e(p.image)}" alt="${e(photoAlt(p,p.image))}" width="480" height="360" ${priority?'fetchpriority="high"':'loading="lazy"'} decoding="async">`:'';}
function rates(p,buy,usage){if(buy){const price=saleUnitPrice(p);return price?money(price)+' inkl. mva.':'Pris på forespørsel';}const scope=usage?.confirmed?usage.scope:p.purposesExplicit&&p.purposes?.length&&!p.purposes.includes('boligsalg')?'messe':'standard',label=scope==='messe'?'Arrangementer og annen bruk (messe, event og bedrift)':'Boligfoto og visning',r=p.rentalRates?.[scope]||p;if(p.rentalPricingMode==='fixed')return !r.priceOnRequest&&Number(r.price)>0?money(r.price)+' · fastpris · '+(p.servicePeriod||'periode avtales')+' · inkl. mva.':'Pris på forespørsel';if(p.rentalPricingMode==='period')return !r.priceOnRequest&&Number(r.price)>0?money(r.price)+' per '+(/^Vase med kunstige blomster/i.test(p.name||'')?'vase':'pakke')+' / påbegynte 30 dager · inkl. mva.':'Pris på forespørsel';const rr={day:r.price,week:r.weekPrice,month:r.monthPrice};return Number(rr.day)>0?[['day','døgn'],['week','uke · 7 døgn'],['month',r.stylingContinuation?'første 30 dager':'måned · 30 døgn']].filter(([key])=>rr[key]>0).map(([key,label])=>money(rr[key])+' / '+label).join(' · ')+' · inkl. mva. · '+label:'Pris på forespørsel';}
export function productContent(m,products){const p=m.product;if(!p)return `<section class="section seo-product" id="seoProduct"><h1>${e(m.h1)}</h1><a href="/utvalg.html">Se møbler til leie</a></section>`;
 const modules=p.moduleSeries?products.filter(x=>(m.buy?visible(x)&&salesEnabled(x):rental(x))&&x.moduleSeries===p.moduleSeries):[];
 const rentalTarget=modules.length&&m.buy?rentalRepresentatives(products).get(p.moduleSeries)||p:p;
 return `<section class="section seo-product" id="seoProduct"><nav aria-label="Brødsmuler"><a href="/">Hjem</a> / <a href="${m.buy?'/kjop.html':'/utvalg.html'}">${m.buy?'Kjøp':'Leie'}</a> / ${e(p.name)}</nav><div class="seo-product-grid"><figure>${image(p,true)}</figure><div><p class="eyebrow">${m.buy?'KJØP':'LEIE'} · ${e(categoryLabel(p.category))}</p><h1>${e(p.name)}</h1><p>${e(p.material)}</p><p>${e(m.buy?purchaseProductText(p.description):p.description)}</p><p>${e(rates(p,m.buy,m.productUsage))}</p>${modules.length?'<h2>Moduler i denne serien</h2><ul>'+modules.map(x=>'<li><a href="'+e(m.buy?url(x,true):m.canonical)+'">'+e(x.name)+'</a>'+ (x.moduleWidth?' · bredde '+e(x.moduleWidth)+' cm':'')+'</li>').join('')+'</ul><p>Sett sammen modulene i konfiguratoren. Oppsett, samlet bredde og pris vises før du legger sofaen i forespørselen.</p>':''}${p.includes?.length?'<h2>Dette inngår</h2><ul>'+p.includes.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>':''}<p>${m.buy?'Send en kjøpsforespørsel. Vi bekrefter pris og levering før endelig ordrebekreftelse og betaling.':'Velg antall, eventuelle tilvalg og ønsket leieperiode. Vi bekrefter tilgjengelighet og samlet pris i tilbudet. Leiepris avhenger av valgt bruk.'}</p>${m.buy&&p.rentalEnabled!==false?'<a href="'+e(url(rentalTarget))+'">Dette produktet kan også leies</a>':!m.buy&&salesEnabled(p)?'<a href="'+e(url(p,true))+'">Dette produktet kan også kjøpes</a>':''}</div></div></section>`;
}
export function productCards(items,buy,usage,links){return items.map(p=>`<article class="seo-card"><a href="${e(url(links?.get(p.moduleSeries)||p,buy))}">${image(p)}<h3>${e(p.name)}</h3></a><p>${e(p.material)}</p><p>${e(rates(p,buy,usage))}</p></article>`).join('');}
function discovery(products,buy=false,settings=getSiteSettings()){const categoryLabel=id=>settings.categories.find(c=>c.id===id)?.label||id;if(buy)return purchaseDiscovery(products);const categories=[...new Set(products.filter(rental).map(p=>p.category))];return `<section class="section seo-discovery"><h2>Finn møbler til det du planlegger</h2><nav class="seo-links" aria-label="Møbler etter bruk"><a href="/anledning.html?bruk=messe&amp;anledning=messe">Møbler til messe og event</a><a href="/utvalg.html?bruk=alle&amp;kategori=Pakker">Loungepakker og ferdige møbelpakker</a><a href="/midlertidig-moblering.html">Midlertidig møblering</a><a href="/kjop.html">Kjøp møbler og interiør</a></nav><nav class="seo-links" aria-label="Leiekategorier">${categories.map(c=>`<a href="/utvalg.html?kategori=${e(encodeURIComponent(c))}">${e(categoryLabel(c))} til leie</a>`).join('')}</nav><h2>Hvordan leier jeg møbler?</h2><p>Møbler og pakker med oppgitt pris leies ut til fastpris for valgt bruk og periode. Velg bruksområde, antall, tilvalg og datoer for å beregne leiesummen på nett før du sender en uforpliktende forespørsel. Større oppdrag og tjenester uten oppgitt pris prises individuelt. Vi bekrefter tilgjengelighet og eventuell transport før avtale.</p><h2>Kan jeg få hjelp til å sette sammen en lounge?</h2><p>Ta utgangspunkt i en ferdig pakke eller fortell oss hva rommet skal brukes til. Vi avklarer møbler, dekor og eventuelle stylisttjenester i tilbudet.</p><h2>Hvordan fungerer levering og henting?</h2><p>Du kan hente og returnere på lageret i Segelckes vei 15, 2010 Strømmen etter avtale, eller be om transport. Større leveranser og tilpassede oppsett avklares i tilbudet.</p><p>Konseptuell er tilknyttet Konsept Boligstyling AS. Trenger du fullstyling eller delstyling av bolig, kan du lese om dette hos <a href="https://www.konseptboligstyling.no">Konsept Boligstyling</a>. Kontakt oss på <a href="mailto:post@konseptuell.no">post@konseptuell.no</a>.</p></section>`;}
export function structuredData(m,settings=getSiteSettings()){
 const canonical=siteOrigin+m.canonical,org=siteOrigin+'/#organization',warehouse=siteOrigin+'/#warehouse',website=siteOrigin+'/#website',page=canonical+'#webpage';
 const data=[
  {'@type':'Organization','@id':org,name:'Konseptuell',legalName:'Konsept Boligstyling AS',sameAs:['https://www.instagram.com/konseptboligstyling','https://virksomhet.brreg.no/nb/oppslag/enheter/931261894'],url:siteOrigin+'/',email:'post@konseptuell.no',telephone:'+4792246713',taxID:'NO931261894MVA',logo:siteOrigin+'/assets/konseptuell-leie-og-kjop-logo.png',address:{'@type':'PostalAddress',streetAddress:'Gimleveien 22',postalCode:'1464',addressLocality:'Fjellhamar',addressCountry:'NO'}},
  {'@type':'LocalBusiness','@id':warehouse,name:'Konseptuell – lager og utlevering',url:siteOrigin+'/om-oss',parentOrganization:{'@id':org},email:'post@konseptuell.no',telephone:'+4792246713',description:'Lager for henting og retur av møbler. Oppmøte avtales på forhånd.',address:{'@type':'PostalAddress',streetAddress:'Segelckes vei 15',postalCode:'2010',addressLocality:'Strømmen',addressCountry:'NO'}},
  {'@type':'WebSite','@id':website,url:siteOrigin+'/',name:'Konseptuell',inLanguage:'nb',publisher:{'@id':org}}
 ];
 const decor=m.canonical==='/utvalg.html?kategori=Dekor';
 const collection=!decor&&!m.product&&(/^\/(?:utvalg|kjop|anledning)\.html/.test(m.canonical)||m.canonical==='/midlertidig-moblering.html');
 const linkedIds=new Set((m.pageContent?.sections||[]).flatMap(s=>[...(s.productLinks||[]).map(link=>link.href),s.href]).filter(Boolean).map(href=>new URL(href,siteOrigin).searchParams.get('produkt')));
 const listed=m.occasionKey?m.items.filter(p=>linkedIds.has(p.id)):linkedProducts(m.items,m.rentalLinks),hasList=collection&&listed.length>0;
 const entity=m.product?canonical+'#'+(m.buy?'product':'rental'):(decor||m.occasionKey==='messe')?canonical+'#service':hasList?canonical+'#items':null;
 data.push({'@type':collection?'CollectionPage':'WebPage','@id':page,url:canonical,name:m.title,description:m.description,inLanguage:'nb',isPartOf:{'@id':website},publisher:{'@id':org},...(entity?{mainEntity:{'@id':entity}}:{}),...(m.canonical!=='/'?{breadcrumb:{'@id':canonical+'#breadcrumb'}}:{})});
 if(m.canonical!=='/')data.push({'@type':'BreadcrumbList','@id':canonical+'#breadcrumb',itemListElement:[{'@type':'ListItem',position:1,name:'Konseptuell',item:siteOrigin+'/'},{'@type':'ListItem',position:2,name:m.product?(m.buy?'Kjøp møbler':'Møbler til leie'):m.h1.replace(/\s+/g,' '),item:m.product?siteOrigin+(m.buy?'/kjop.html':'/utvalg.html'):canonical},...(m.product?[{'@type':'ListItem',position:3,name:m.h1,item:canonical}]:[])]});
 if(hasList)data.push({'@type':'ItemList','@id':canonical+'#items',itemListElement:listed.map((p,i)=>({'@type':'ListItem',position:i+1,name:p.name,url:siteOrigin+url(p,m.buy)}))});
 if(decor)data.push({'@type':'Service','@id':entity,url:canonical,name:decorHeading,description:m.description,provider:{'@id':org}});
 if(m.occasionKey==='messe')data.push({'@type':'Service','@id':canonical+'#service',url:canonical,name:'Møbelutleie til messe, konferanse og event',description:messeDescription,serviceType:'Utleie av møbler og komplette møbelpakker',provider:{'@id':org},areaServed:[{'@type':'City',name:'Oslo'},{'@type':'Place',name:'Østlandet'}]});
 // Rental is a service, not a retail offer. No invented availability, ratings or checkout promise.
 if(m.product){const p=m.product;data.push({'@type':p.isService?'Service':m.buy?'Product':'Service','@id':entity,name:(m.buy?'':'Leie av ')+p.name,description:m.buy?(purchaseProductText(p.description)||m.description):[p.description,'Møbler og pakker med oppgitt pris har fastpriser for valgt bruk og periode. Leiesummen beregnes på nett. Større oppdrag og tjenester uten oppgitt pris prises individuelt.'].filter(Boolean).join(' '),url:canonical,...(p.brand?.trim()?{brand:{'@type':'Brand',name:p.brand.trim()}}:{}),...schemaPhotos(p,siteOrigin),...(m.buy?{sku:p.id,category:settings.categories.find(c=>c.id===p.category)?.label||p.category,...(saleUnitPrice(p)?{offers:{'@type':'Offer',url:canonical,price:saleUnitPrice(p),priceCurrency:'NOK',seller:{'@id':org},description:'Pris inkl. mva. Frakt, levering og tilgjengelighet bekreftes i tilbudet.'}}:{})}:{serviceType:'Møbelutleie',provider:{'@id':org}})});}
 return JSON.stringify({'@context':'https://schema.org','@graph':data}).replace(/</g,'\\u003c');
}
function rentalShareDescription(product){
 const material=String(product.material||'').trim().replace(/[.]+$/,'');
 const action=product.isService||!(Number(product.price)>0)?'Send en uforpliktende forespørsel.':'Velg datoer og se leieprisen.';
 return material&&material.length<=90?material+'. '+action:action;
}
export function renderSeo(source,m,products,indexable,settings=getSiteSettings()){let html=String(source).replace(/<meta\s+name="(?:robots|description)"[^>]*>/gi,'').replace(/<title>[\s\S]*?<\/title>/i,()=>'<title>'+e(m.title)+'</title>');
 if(m.canonical==='/midlertidig-moblering.html'){const head=html.match(/<head>[\s\S]*?<\/head>/)?.[0]||'<head><title>Konseptuell</title></head>';const header=html.match(/<header\b[^>]*>[\s\S]*?<\/header>/)?.[0]||'';const toolLayer=html.match(/<div class="header-tools-layer"[\s\S]*?<\/section><\/div>/)?.[0]||'';const footer=html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0]||'';html='<!doctype html><html lang="nb">'+head+'<body class="info-page">'+header.replace(/<button class="bag"[^>]*>([\s\S]*?)<\/button>/,(_,contents)=>'<a class="bag" href="/foresporsel.html" aria-label="Din leieforespørsel">'+contents.replace(/<span id="count">[\s\S]*?<\/span>/,'')+'</a>')+'<main></main>'+footer+toolLayer+'</body></html>';}
 if(m.canonical==='/om-oss')html=aboutPageHtml(html);
 const homeShare=m.canonical==='/'&&m.status===200;
 const shareTitle=homeShare?'Konseptuell – Møbler til anledningen':m.title;
 const shareDescription=homeShare?'Lei eller kjøp møbler, interiør og dekor til bolig, messer, arrangementer og kreative produksjoner. Fra enkeltmøbler til komplette løsninger.':m.product&&!m.buy?rentalShareDescription(m.product):m.description;
 const shareDetails=homeShare?'<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:alt" content="Lys sofa og lenestoler rundt lave trebord i et loungeområde møblert av Konseptuell.">':'';
 const imageUrl=homeShare?siteOrigin+'/assets/konseptuell-deling.jpg':m.canonical==='/om-oss'?siteOrigin+'/assets/team/team.jpg':m.product?.image?new URL(m.product.image,siteOrigin).href:m.pageContent?.image?new URL(m.pageContent.image,siteOrigin).href:siteOrigin+'/assets/hero.jpg';
 const tags=`<meta name="robots" content="${indexable&&m.status===200?'index,follow,max-image-preview:large':'noindex,nofollow,noarchive'}"><meta name="description" content="${e(m.description)}"><link rel="canonical" href="${e(siteOrigin+m.canonical)}"><meta property="og:locale" content="nb_NO"><meta property="og:type" content="${m.buy&&m.product?'product':'website'}"><meta property="og:site_name" content="Konseptuell"><meta property="og:title" content="${e(shareTitle)}"><meta property="og:description" content="${e(shareDescription)}"><meta property="og:url" content="${e(siteOrigin+m.canonical)}"><meta property="og:image" content="${e(imageUrl)}">${shareDetails}<meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${structuredData(m,settings)}</script>`;
 html=html.replace('</head>',()=>tags+'</head>');
 if(m.catalogUsage)html=html.replace(/(<div class="filters"[^>]*>)[\s\S]*?<\/div>/,(_,open)=>open+catalogFilters(products.filter(p=>p.rentalEnabled!==false),settings,m.catalogCategory,m.catalogUsage.purpose,m.catalogQuery,m.catalogRefinement)+'</div>');
 if(m.catalogUsage)html=html.replace('<section id="catalogUsage" aria-labelledby="catalogUsageHeading"></section>',()=>'<section id="catalogUsage" class="catalog-usage has-price-display" aria-labelledby="catalogUsageHeading">'+catalogUsageMarkup(m.catalogUsage)+'</section>');
 if(m.canonical==='/')html=html.replace(/(<div id="homeUseCases"[^>]*>)[\s\S]*?<\/div>/,(_match,open)=>open+homeOccasionCards(products,settings)+'</div>');
 if(['/leieprodukt.html','/kjopsprodukt.html'].includes(m.canonical.split('?')[0]))html=html.replace('<main>',()=>'<main><noscript><style>#productPageHost{display:none!important}</style>'+productContent(m,products)+'</noscript>');
 else if(m.canonical.startsWith('/utvalg.html'))html=html.replace(/<h2>Et utvalg å bygge på\.<\/h2>/,()=>'<h1>'+e(m.h1)+'</h1>').replace(/<p id="catalogIntro">[\s\S]*?<\/p>/,()=>'<p id="catalogIntro">'+(m.catalogIntro||catalogIntroHtml())+'</p>').replace('<div id="products" class="products"></div>',()=>'<noscript><style>#products{display:none!important}</style><div class="products">'+productCards(m.items,m.buy,m.catalogUsage,m.rentalLinks)+'</div></noscript><div id="products" class="products"></div>');
 else if(m.canonical.startsWith('/kjop.html'))html=html.replace('<h1>Møbler og belysning.</h1>',()=>'<h1>'+e(m.h1)+'</h1>').replace('<div class="sale-grid" id="saleProducts"></div>',()=>'<noscript><style>#saleProducts{display:none!important}</style><div class="sale-grid">'+productCards(m.items,true)+'</div></noscript><div class="sale-grid" id="saleProducts"></div>');
 if(m.canonical.startsWith('/anledning.html')){const view=occasionLandingView(m.canonical,settings,products);if(view.title!==m.h1)html=html.replace(/(<section[^>]+id="occasionLanding"[^>]*>)[\s\S]*?<\/section>/,(_,opening)=>opening+'<h1>'+e(m.h1)+'</h1><p>'+e(m.description)+'</p></section>');else html=html.replace(/(<section[^>]+id="occasionLanding"[^>]*>)[\s\S]*?<\/section>/,()=>'<section class="occasion-landing section'+(view.messe?' messe-page-landing':'')+'" id="occasionLanding" data-first-paint="true" aria-label="Velg enkeltprodukter eller ferdige pakker">'+view.html+'</section>');if(view.messe)html=html.replace('</head>','<link rel="stylesheet" href="/messe-landing.css?v=greenfocus20261122"></head>');}
 if(m.canonical==='/midlertidig-moblering.html')html=html.replace(/<main>[\s\S]*?<\/main>/,()=>'<main><section class="section"><p class="eyebrow">LEIE OVER TID</p><h1>'+e(m.h1)+'</h1><p>'+e(m.description)+'</p><p>Velg start- og sluttdato i leieforespørselen. Vi avklarer møbler, varighet og pris i tilbudet.</p><a class="button dark" href="/utvalg.html">Se møbler til leie</a></section><section class="section"><h2>Velg møbler for perioden du trenger</h2><div class="products">'+productCards(m.items,false,undefined,m.rentalLinks)+'</div></section></main>');
 if(!m.product&&m.status===200&&!m.canonical.startsWith('/kundeinfo')&&m.canonical!=='/om-oss')html=html.replace('</main>',()=>discovery(products,m.buy,settings)+'</main>');
 if(m.catalogUsage||m.canonical.startsWith('/kjop.html'))html=inlineCatalogStyles(html);
 if(m.catalogUsage)html=catalogFirstPaint(html,m,products,settings);
 if(m.buy&&m.canonical.startsWith('/kjop.html'))html=saleCatalogFirstPaint(html,m,products,settings);
 if(m.product)html=productFirstPaint(html,m,products,settings);
 if(m.canonical==='/')html=homeFirstPaint(html,products,settings);
 if(m.canonical.startsWith('/kundeinfo'))html=customerInformationFirstPaint(html,settings);
 if(m.canonical!=='/')html=html.replace(/<h1([^>]*)>(Hva skal du[^]*?)<\/h1>/g,'<h2$1>$2</h2>');
 if(m.canonical.startsWith('/anledning.html')){
  // Deliver final arrow artwork before icons.js runs; never replace the hero node.
  html=html.replace(/(<section[^>]+id="occasionLanding"[^>]*>)([\s\S]*?)(<\/main>)/,(_,opening,content,end)=>opening+content.replace(/↗/g,'<svg class="icon-arrow-up-right" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 19 19 5M5 5h14v14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>')+end);
  const hero=html.match(/<section class="production-hero[^]*?<figure><img src="([^"]+)"/);
  if(hero){
   const tag=html.match(/<section class="production-hero[^]*?<figure>(<img[^>]+>)/)?.[1]||'';
   const srcset=tag.match(/srcset="([^"]+)"/)?.[1],sizes=tag.match(/sizes="([^"]+)"/)?.[1];
   html=html.replace('</head>','<link rel="preload" as="image" fetchpriority="high" href="'+hero[1]+'"'+(srcset?' imagesrcset="'+srcset+'" imagesizes="'+sizes+'"':'')+'></head>');
  }
 }
 if(m.canonical==='/')return html.replace('</head>','<link rel="alternate" type="text/markdown" href="/index.md"><script type="module" src="/site-guide.js"></script></head>').replace('Kontakt oss på <a','<a href="/om-oss#kontakt">Kontakt oss</a> på <a');
 return initialSiteData(html,{products,settings});
}
export function sitemap(products,indexable,settings=getSiteSettings(),catalogModified,productDates=new Map()){
 // All public pages received new organization metadata in this release.
 const release='2026-12-03';
 const day=value=>{const date=new Date(value);return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)>release?date.toISOString().slice(0,10):release;};
 const representatives=rentalRepresentatives(products);
 const seriesDates=new Map();
 for(const p of products.filter(rental)){
  const main=representatives.get(p.moduleSeries);
  if(main){
   const modified=day(productDates.get(p.id));
   if(!seriesDates.has(main.id)||modified>seriesDates.get(main.id))seriesDates.set(main.id,modified);
  }
 }
 const lastmod=path=>{
  const id=new URL(path,siteOrigin).searchParams.get('produkt');
  if(path.startsWith('/leieprodukt.html')&&seriesDates.has(id))return seriesDates.get(id);
  return day(id?productDates.get(id):catalogModified);
 };
const paths=indexable?['/om-oss','/','/utvalg.html','/kjop.html','/midlertidig-moblering.html','/kundeinfo.html','/utvalg.html?kategori=Dekor','/utvalg.html?bruk=boligsalg',...(products.some(p=>rental(p)&&p.isPackage)?['/utvalg.html?kategori=Pakker']:[]),...contentPages(settings).map(p=>'/anledning.html?bruk='+p.area+'&anledning='+p.id),...Object.entries(occasions).filter(([key])=>key!=='boligfoto').map(([key,v])=>'/anledning.html?bruk='+v[1]+'&anledning='+key),...[...new Set(products.filter(rental).map(p=>p.category))].map(c=>'/utvalg.html?kategori='+encodeURIComponent(c)),...[...new Set(products.filter(p=>visible(p)&&salesEnabled(p)).map(p=>p.category))].map(c=>'/kjop.html?kategori='+encodeURIComponent(c)),...linkedProducts(products.filter(rental),representatives).map(p=>url(p)),...products.filter(p=>visible(p)&&salesEnabled(p)).map(p=>url(p,true))]:[];return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...new Set(paths)].map(p=>'<url><loc>'+e(siteOrigin+p)+'</loc><lastmod>'+lastmod(p)+'</lastmod></url>').join('')+'</urlset>';}
export function robots(indexable){return indexable?'User-agent: *\nAllow: /\nContent-Signal: search=yes, ai-train=no\nDisallow: /admin\nDisallow: /api/\nDisallow: /previews/\nDisallow: /*?*oppsett=\nDisallow: /*?*sok=\nSitemap: '+siteOrigin+'/sitemap.xml\n':'User-agent: *\nDisallow: /\n';}

function purchaseDiscovery(products){return `<section class="section seo-discovery"><h2>Spørsmål om kjøp</h2><h2>Hvordan sender jeg en kjøpsforespørsel?</h2><p>Velg produkter og antall, og send kjøpsforespørselen med kontakt- og leveringsinformasjon. Vi bekrefter tilgjengelighet, pris og levering før du godkjenner en ordrebekreftelse. Innsendingen er uforpliktende og innebærer ingen betaling eller bindende kjøp.</p><h2>Hvordan avtales levering?</h2><p>Frakt og eventuell montering oppgis før du godkjenner bestillingen. Vi bekrefter leveringsdatoen i ordrebekreftelsen.</p><h2>Kan jeg hente produktene selv?</h2><p>Levering eller henting avtales med oss. Oppgi hva du ønsker i kjøpsforespørselen, så avklarer vi dette i tilbudet.</p><p><a href="/kjop.html">Se kjøpsutvalget</a> · <a href="/kundeinfo.html">Kundeinformasjon</a> · <a href="/utvalg.html">Se leieutvalget</a></p></section>`;}
