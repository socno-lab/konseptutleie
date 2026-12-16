import {approvedAlt,productPhotoUrls} from './product-image-descriptions.js';
import {saleUnitPrice,salesEnabled} from './sales-model.js?v=fest20261114';
import {purchaseProductText} from './purchase-copy.js?v=copy20261028';
import {linkedProducts} from './rental-product-links.js';

export const siteOrigin='https://konseptuell.no';
const org=siteOrigin+'/#organization', website=siteOrigin+'/#website';
const ref=id=>({'@id':id});
const clean=v=>typeof v==='string'&&!/^(?:-|ukjent|n\/?a|null|undefined|ikke oppgitt)$/i.test(v.trim())?v.trim()||undefined:undefined;
const productUrl=(p,buy)=>siteOrigin+(buy?'/kjopsprodukt.html':'/leieprodukt.html')+'?produkt='+encodeURIComponent(p.id);
function eligible(p,buy){
 return p.active&&!p.deletedAt&&!p.addonOnly&&p.id&&clean(p.name)&&(buy?salesEnabled(p):p.rentalEnabled!==false);
}
function photo(src){
 if(!clean(src))return;
 try{
  const u=new URL(src,siteOrigin);
  if(u.origin===siteOrigin&&!u.username&&!u.password&&!u.search&&!u.hash&&/^\/(assets|media)\/.+/.test(u.pathname))return u.href;
 }catch{/* Malformed legacy image */}
}

function facts(p){
 const dimensions=p.dimensions||{},result={color:clean(p.color),material:clean(p.material)};
 const additional=[];
 for(const [key,name] of Object.entries({width:'Bredde',depth:'Dybde',height:'Høyde',length:'Lengde',diameter:'Diameter',seatWidth:'Setebredde',seatHeight:'Setehøyde',seatDepth:'Setedybde'})){
  const value=dimensions[key];
  if(!Number.isFinite(value)||value<=0)continue;
  const measure={value,unitCode:'CMT',unitText:'cm'};
  if(['width','height','depth'].includes(key))result[key]={'@type':'QuantitativeValue',...measure};
  else additional.push({'@type':'PropertyValue',name,...measure});
 }
 if(clean(dimensions.other))additional.push({'@type':'PropertyValue',name:'Øvrige mål',value:clean(dimensions.other)});
 if(additional.length)result.additionalProperty=additional;
 return result;
}

function productNodes(m,page,category,images){
 const p=m.product,url=page.url,product=url+'#product',service=url+'#rental';
 const physical=!p.isService&&p.offeringType!=='service';
 const brand=clean(p.brand);
 const common={url,category,brand:brand&&!/^bohus$/i.test(brand)?{'@type':'Brand',name:brand}:undefined,
  image:images.length===1?images[0]:images.length?images:undefined};
 const nodes=[];
 page.mainEntity=ref(physical?product:service);
 if(physical){
  const item={'@type':'Product','@id':product,...common,name:p.name,
   description:clean(m.buy?purchaseProductText(p.description):p.description)||clean(m.description),
   mainEntityOfPage:ref(page['@id']),...facts(p)};
  // No rental Offer. Search engines can interpret even time-limited rates as sale prices.
  if(!m.buy)item.isRelatedTo=ref(service);
  else{
   // Use only the explicit public sales price, never a fallback cost or a module example.
   const price=p.salePrice;
   if(Number.isFinite(price)&&price>0&&!p.moduleSeries&&saleUnitPrice(p)===price)item.offers={'@type':'Offer',url,price,priceCurrency:'NOK',
    seller:ref(org),priceSpecification:{'@type':'PriceSpecification',price,priceCurrency:'NOK',valueAddedTaxIncluded:true},
    description:'Pris inkl. mva. Frakt, levering og tilgjengelighet bekreftes i tilbudet.'};
  }
  nodes.push(item);
 }
 if(!m.buy)nodes.push({'@type':'Service','@id':service,...common,name:physical?'Leie av '+p.name:p.name,
  description:[clean(p.description),'Møbler og pakker med oppgitt pris har fastpriser for valgt bruk og periode. Leiesummen beregnes på nett. Større oppdrag og tjenester uten oppgitt pris prises individuelt.'].filter(Boolean).join(' '),
  serviceType:physical?'Møbelutleie':p.name,provider:ref(org),isRelatedTo:physical?ref(product):undefined});
 return nodes;
}

function listedProducts(m){
 if(m.visibleItems)return m.visibleItems;
 if(!m.occasionKey)return linkedProducts(m.items,m.rentalLinks);
 const links=m.renderedLinks??(m.pageContent?.sections||[]).flatMap(s=>[...(s.productLinks||[]).map(link=>link.href),s.href]);
 const byId=new Map((m.linkPool||m.items).map(p=>[p.id,p]));
 const result=[];
 for(const href of links)if(href)try{
  const u=new URL(href,siteOrigin);
  if(u.origin===siteOrigin&&u.pathname==='/leieprodukt.html')result.push(byId.get(u.searchParams.get('produkt')));
 }catch{/* Invalid editor link */}
 return linkedProducts(result.filter(Boolean),m.rentalLinks);
}

export function pageNodes(m,settings){
 if(m.status!==200||m.product&&!eligible(m.product,m.buy))return [];
 const url=siteOrigin+m.canonical,id=url+'#webpage',p=m.product;
 const catalog=m.buy?'/kjop.html':'/utvalg.html';
 const decor=m.canonical==='/utvalg.html?kategori=Dekor';
 const collection=!p&&(/^\/(?:utvalg|kjop|anledning)\.html/.test(m.canonical)||m.canonical==='/midlertidig-moblering.html');
 const page={'@type':collection?'CollectionPage':'WebPage','@id':id,url,name:m.title,description:clean(m.description),inLanguage:'nb',isPartOf:ref(website),publisher:ref(org)};
 const nodes=[page];
 const categoryId=p?.category||new URL(url).searchParams.get('kategori');
 const category=settings.categories?.find(c=>c.id===categoryId);
 const label=clean(category?.label)||(!categoryId?.startsWith('kategori_')?clean(categoryId):undefined);
 if(m.canonical!=='/'){
  const trail=[['Konseptuell',siteOrigin+'/']];
  if(p||categoryId)trail.push([m.buy?'Kjøp møbler':'Møbler til leie',siteOrigin+catalog]);
  if(p&&label&&category)trail.push([label,siteOrigin+catalog+'?kategori='+encodeURIComponent(categoryId)]);
  trail.push([m.h1,url]);
  page.breadcrumb=ref(url+'#breadcrumb');
  nodes.push({'@type':'BreadcrumbList','@id':url+'#breadcrumb',itemListElement:trail.map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))});
 }
 const images=p?[...new Set(productPhotoUrls(p).map(photo).filter(Boolean))]:[];
 const main=images[0]||photo(m.canonical==='/om-oss'?'/assets/team/team.jpg':m.pageContent?.image);
 if(main){
  page.primaryImageOfPage=ref(url+'#image');
  nodes.push({'@type':'ImageObject','@id':url+'#image',contentUrl:main,url:main,caption:p?clean(approvedAlt(p,productPhotoUrls(p).find(src=>photo(src)===main))):undefined});
 }
 if(p)return nodes.concat(productNodes(m,page,label,images));
 if(m.canonical==='/')page.about=ref(org);
 if(m.canonical==='/om-oss'||m.canonical==='/kundeinfo.html')page.about=[ref(org),ref(siteOrigin+'/#warehouse')];
 if(collection){
  const seen=new Set(),entries=[];
  for(const item of listedProducts(m)){
   if(!eligible(item,m.buy)||seen.has(item.id))continue;
   seen.add(item.id);
   entries.push({'@type':'ListItem',position:entries.length+1,name:item.name,url:productUrl(item,m.buy)});
  }
  if(entries.length){
   page.mainEntity=ref(url+'#items');
   nodes.push({'@type':'ItemList','@id':url+'#items',name:m.h1,numberOfItems:entries.length,itemListElement:entries});
  }
 }
 if(decor||m.occasionKey||m.canonical==='/midlertidig-moblering.html'||m.canonical==='/utvalg.html'||m.canonical==='/utvalg.html?bruk=boligsalg'){
  if(page.mainEntity)page.mentions=page.mainEntity;
  page.mainEntity=ref(url+'#service');
  nodes.push({'@type':'Service','@id':url+'#service',url,name:m.h1,description:clean(m.description),serviceType:decor||m.occasionKey?m.h1:'Møbelutleie',provider:ref(org)});
 }
 return nodes;
}

export function serializeGraph(nodes){
 return JSON.stringify({'@context':'https://schema.org','@graph':nodes}).replace(/</g,'\\u003c');
}
