import {lineTime,selfPickup} from '../public/admin/purchase-delivery.js';
import {purchaseTransport} from './offer-transport.mjs';
import {offerFrame,heading,priceRow,productRow,productTable} from './offer-layout.mjs';
import {productPageUrl} from '../public/product-page-model.js';
import {createHash} from 'node:crypto';
import {customerInformationPages} from '../public/customer-information-content.js';
import {getTermsVersions} from '../public/terms-versions.js';
export const purchaseSource=s=>!s.documentType&&(s.kind==='purchase'||s.kind==='rental'&&s.acquisition==='purchase');
const fail=message=>{throw Object.assign(Error(message),{status:400})};
const imagePath=v=>typeof v==='string'&&/^\/(assets|media)\//.test(v)&&!v.includes('..')?v:'';
const clean=v=>typeof v==='string'?v.trim().slice(0,2000):'';
const amount=v=>v==null||v===''?null:Number.isFinite(v)&&v>=0&&v<=1e7?Math.round(v*100)/100:fail('Kontroller beløpene.');
export function purchaseRecord(s){
 return {id:s.id,kind:'purchase',email:s.email,receivedAt:s.receivedAt,revision:1,status:'new',history:[],reserved:false,requirements:[],appointments:[],customerType:s.company?'business':'consumer',customer:[s.name,s.company,s.phone,s.address].filter(Boolean).join(' · '),comment:s.comment||'',specification:(s.facts||[]).filter(([k])=>/^(Sofa |Ønsker til )/.test(k)).map(pair=>pair.join(': ')).join(' · '),deliveryMode:'sale',deliveryAddress:s.delivery?.deliveryAddress||(/Henter selv/.test(s.delivery?.label)?'':s.address)||'',logistics:s.delivery?.label||'',payment:'',transport:s.delivery?.total??null,discount:s.discount?.discount||0,deliveryTime:'',deliveryPlan:'together',returnCost:'',lines:(s.lines||[]).map((l,i)=>({key:String(i),id:l.id,image:imagePath(l.image),name:[l.group?.name,l.name,...(l.contents||[])].filter(Boolean).join(' · '),quantity:l.quantity,total:l.total??null}))};
}
export function purchaseTerms(r,settings){
 if(r.status==='accepted'||r.status==='confirmed')return r.history.find(h=>h.id===r.acceptedOfferId)?.document.rentalTerms;
 const html=customerInformationPages(settings).kjopsvilkar[1];
 return {purchase:true,html,version:getTermsVersions(settings.delivery).purchase,sha256:createHash('sha256').update(html).digest('hex')};
}
export function editPurchase(r,input,products=[]){
 if(['cancelled','completed','confirmed'].includes(r.status))fail('Kjøpet er avsluttet.');
 if(r.status==='accepted')return {...r};
 const next={...r,lines:r.lines.map(l=>({...l,image:imagePath(l.image)||imagePath(products.find(p=>p.id===l.id)?.image)}))};
 for(const k of ['deliveryAddress','logistics','payment','deliveryTime','returnCost','specification'])next[k]=clean(input[k]??r[k]);
 next.deliveryPlan=input.deliveryPlan===undefined?r.deliveryPlan??'together':input.deliveryPlan;
 if(!['together','split'].includes(next.deliveryPlan))fail('Kontroller leveringsvalget.');
 for(const k of ['transport','discount'])next[k]=amount(input[k]===undefined?r[k]:input[k]);
 if(input.lines){
  if(!Array.isArray(input.lines)||input.lines.length!==r.lines.length)fail('Kontroller varelinjene.');
  next.lines=next.lines.map((l,i)=>{
   const v=input.lines[i];if(v?.key!==l.key||!Number.isInteger(v.quantity)||v.quantity<1||v.quantity>999||!clean(v.name))fail('Kontroller produkt og antall.');
   const time=v.deliveryTime===undefined?l.deliveryTime??'':v.deliveryTime;
   if(typeof time!=='string'||time.trim().length>150)fail('Kontroller leveringstid på varelinjen.');
   return {...l,deliveryTime:time.trim(),name:clean(v.name),quantity:v.quantity,total:amount(v.total)};
  });
 }
 return next;
}
export const purchaseTotal=r=>Math.round((r.lines.reduce((n,l)=>n+l.total,0)+r.transport-r.discount)*100)/100;
export function validatePurchase(r){
 if(!r.lines.length||r.lines.some(l=>l.total==null)||r.transport==null||r.discount==null||purchaseTotal(r)<0||r.discount>r.lines.reduce((n,l)=>n+l.total,0))fail('Kontroller varepriser, rabatt og frakt.');
 if(!r.deliveryTime||!r.logistics||!r.payment||!r.deliveryAddress||!r.returnCost)fail('Fyll ut leveringsmåte, adresse, leveringstid, returkostnad og betaling.');
}
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const kr=n=>n==null?'Avklares':n.toLocaleString('nb-NO',{minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2})+' kr';
export function purchaseEmail(s){
 const r=s.workflow,type=s.documentType,offer=type==='offer',confirm=type==='confirmation';
 const title=offer?'Kjøpstilbud':confirm?'Ordrebekreftelse for kjøp':type==='acceptance'?'Kjøp godkjent med betalingsplikt':s.responseDecision==='change'?'Endring ønsket':'Kjøpstilbud avslått';
 const items=s.lines?.length?s.lines:r.lines;
 const subtotal=items.some(l=>l.total==null)?null:items.reduce((n,l)=>n+l.total,0);
 const total=subtotal==null||r.transport==null||r.discount==null?null:purchaseTotal(r);
 const panel=offer||confirm?purchaseTransport(s):null;
 const deliveryText=panel?panel.text:['Levering: '+r.logistics+' · '+r.deliveryAddress,'Leveringstid: '+r.deliveryTime].join('\n');
 const itemTime=l=>{
  if(!panel)return '';
  if(r.deliveryPlan!=='split')return lineTime(r,l);
  return (selfPickup(r)?'Hentetid: ':'Leveringstid: ')+(l.deliveryTime?.trim()||r.deliveryTime?.trim()||'Avklares');
 };
 const lines=[r.customer,r.specification,...items.map(l=>[l.name,itemTime(l)].filter(Boolean).join(' · ')+' · '+l.quantity+' stk. × '+kr(l.total==null?null:l.total/l.quantity)+' · '+kr(l.total)),'Varesum: '+kr(subtotal),'Frakt: '+kr(r.transport),r.discount?'Rabatt: −'+kr(r.discount):'','Totalt inkl. mva.: '+kr(total),deliveryText,'Retur ved angrerett: '+r.returnCost,'Betaling: '+r.payment];
 const note=offer?'Du kan be om endringer eller avslå. Når du godkjenner tilbudet, godtar du kjøpsvilkårene og forplikter deg til å betale totalbeløpet.':confirm?'Takk for bestillingen. Du har godkjent kjøpet med betalingsplikt.':s.customerMessage||'';
 const url=offer&&s.acceptUrl;
 const terms=s.rentalTerms?'Kjøpsvilkår og angrerettskjema · versjon '+s.rentalTerms.version:'';
 const text=[title,r.email,...lines,note,terms,url].filter(Boolean).join('\n');
 const paragraph=v=>v?`<p style="margin:0 0 20px;overflow-wrap:anywhere">${esc(v)}</p>`:'';
 const rows=items.map(l=>{
  const href='https://konseptuell.no'+productPageUrl(l.id,'buy');
  const src=l.imageSrc||(imagePath(l.image)?'https://konseptuell.no'+l.image:'');
  const unit=l.total==null?null:l.total/l.quantity;
  const photo=src?`<a href="${esc(href)}"><img width="52" style="display:block;width:52px;max-width:100%;height:auto;border:1px solid #e6e3db;border-radius:8px" src="${esc(src)}" alt="${esc(l.name)}"></a>`:'';
  const time=itemTime(l);
  const info=`<strong>${esc(l.name)}</strong>${time?`<div style="font-size:13px;line-height:1.45;color:#526047;overflow-wrap:anywhere">${esc(time)}</div>`:''}<div class="purchase-details" style="display:flex;flex-direction:column"><div style="order:1">${l.quantity} stk. × ${kr(unit)}</div><div><a style="color:#526047" href="${esc(href)}">Se produkt</a></div></div>`;
  return productRow(photo,info,kr(l.total),{purchase:true});
 }).join('');
 const html=offerFrame(s,r,`${title}</h1>
 ${paragraph(s.version>1?'Versjon '+s.version+' – erstatter tidligere tilbud.':'')}
 ${paragraph(offer?'Hei! Takk for forespørselen. Her er vårt tilbud på nye møbler og interiør.':note)}
 ${paragraph(r.customer||r.email)}
 ${heading('Oversikt over produktene')}
 ${productTable(rows,{purchase:true})}
 ${paragraph(r.specification)}
 ${heading('Prisoversikt')}
 <table style="width:100%;border-collapse:collapse;background:#f6f4ed;border-radius:14px">${priceRow('Varesum',kr(subtotal))}${r.discount?priceRow('Rabatt','−'+kr(r.discount)):''}${priceRow('Frakt',kr(r.transport))}${priceRow('Totalt inkl. mva.',kr(total),true)}</table>
 ${panel?heading(panel.title)+panel.html:`${heading('Levering')}<p><strong>Leveringstid</strong><br>${esc(r.deliveryTime||'Avklares')}</p>${paragraph([r.logistics,r.deliveryAddress].filter(Boolean).join(' · '))}`}
 ${heading('Betaling og vilkår')}${paragraph(r.payment)}${paragraph(r.returnCost?'Retur ved angrerett: '+r.returnCost:'')}${offer?paragraph(note):''}${paragraph(terms)}
 ${url?`<p style="margin:24px 0"><a href="${esc(url)}" style="display:inline-block;padding:14px 24px;background:#414b38;color:#fff;text-decoration:none">Svar på tilbudet</a></p><p>Lenken gjelder denne tilbudsversjonen i 14 dager.</p>`:''}`);
 return {subject:title+' · Konseptuell · '+r.id,text,html};
}
