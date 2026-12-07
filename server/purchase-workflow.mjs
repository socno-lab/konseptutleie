import {purchaseTransport} from './offer-transport.mjs';
import {offerFrame,heading,priceRow} from './offer-layout.mjs';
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
 return {id:s.id,kind:'purchase',email:s.email,receivedAt:s.receivedAt,revision:1,status:'new',history:[],reserved:false,requirements:[],appointments:[],customerType:s.company?'business':'consumer',customer:[s.name,s.company,s.phone,s.address].filter(Boolean).join(' · '),comment:s.comment||'',specification:(s.facts||[]).filter(([k])=>/^(Sofa |Ønsker til )/.test(k)).map(pair=>pair.join(': ')).join(' · '),deliveryMode:'sale',deliveryAddress:s.delivery?.deliveryAddress||(/Henter selv/.test(s.delivery?.label)?'':s.address)||'',logistics:s.delivery?.label||'',payment:'',transport:s.delivery?.total??null,discount:s.discount?.discount||0,deliveryTime:'',returnCost:'',lines:(s.lines||[]).map((l,i)=>({key:String(i),id:l.id,image:imagePath(l.image),name:[l.group?.name,l.name,...(l.contents||[])].filter(Boolean).join(' · '),quantity:l.quantity,total:l.total??null}))};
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
 for(const k of ['transport','discount'])next[k]=amount(input[k]===undefined?r[k]:input[k]);
 if(input.lines){
  if(!Array.isArray(input.lines)||input.lines.length!==r.lines.length)fail('Kontroller varelinjene.');
  next.lines=next.lines.map((l,i)=>{
   const v=input.lines[i];if(v?.key!==l.key||!Number.isInteger(v.quantity)||v.quantity<1||v.quantity>999||!clean(v.name))fail('Kontroller produkt og antall.');
   return {...l,name:clean(v.name),quantity:v.quantity,total:amount(v.total)};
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
 const lines=[r.customer,r.specification,...items.map(l=>l.name+' · '+l.quantity+' stk. × '+kr(l.total==null?null:l.total/l.quantity)+' · '+kr(l.total)),'Varesum: '+kr(subtotal),'Frakt: '+kr(r.transport),r.discount?'Rabatt: −'+kr(r.discount):'','Totalt inkl. mva.: '+kr(total),deliveryText,'Retur ved angrerett: '+r.returnCost,'Betaling: '+r.payment];
 const note=offer?'Du kan be om endringer eller avslå. Når du godkjenner tilbudet, godtar du kjøpsvilkårene og forplikter deg til å betale totalbeløpet.':confirm?'Takk for bestillingen. Du har godkjent kjøpet med betalingsplikt.':s.customerMessage||'';
 const url=offer&&s.acceptUrl;
 const terms=s.rentalTerms?'Kjøpsvilkår og angrerettskjema · versjon '+s.rentalTerms.version:'';
 const text=[title,r.email,...lines,note,terms,url].filter(Boolean).join('\n');
 const paragraph=v=>v?`<p style="margin:0 0 20px;overflow-wrap:anywhere">${esc(v)}</p>`:'';
 const rows=items.map(l=>{
  const href='https://konseptuell.no'+productPageUrl(l.id,'buy');
  const src=l.imageSrc||(imagePath(l.image)?'https://konseptuell.no'+l.image:'');
  const unit=l.total==null?null:l.total/l.quantity;
  return `<tr><td style="width:76px;padding:10px 6px;border-bottom:1px solid #e6e3db;vertical-align:middle">${src?`<a href="${esc(href)}"><img width="64" style="display:block;width:64px;max-width:100%;height:auto;border:1px solid #e6e3db;border-radius:8px" src="${esc(src)}" alt="${esc(l.name)}"></a>`:''}</td>
  <td style="padding:10px 4px;border-bottom:1px solid #e6e3db;overflow-wrap:anywhere"><strong>${esc(l.name)}</strong><br>${l.quantity} stk. × ${kr(unit)}<br><a style="color:#526047" href="${esc(href)}">Se produkt</a></td>
  <td style="width:31%;padding:10px 6px;text-align:right;border-bottom:1px solid #e6e3db;font-weight:bold;overflow-wrap:anywhere">${kr(l.total)}</td></tr>`;
 }).join('');
 const html=offerFrame(s,r,`${title}</h1>
 ${paragraph(s.version>1?'Versjon '+s.version+' – erstatter tidligere tilbud.':'')}
 ${paragraph(offer?'Hei! Takk for forespørselen. Her er vårt tilbud på nye møbler og interiør.':note)}
 ${paragraph(r.customer||r.email)}
 ${heading('Oversikt over produktene')}
 <style>@media(max-width:520px){
 .purchase-lines thead{display:none}
 .purchase-lines{table-layout:auto!important}
 .purchase-lines td:first-child{vertical-align:top!important}
 .purchase-lines td:nth-child(2),.purchase-lines td:last-child{display:block;width:auto!important;text-align:left!important;padding:10px 4px!important}
 .purchase-lines td:nth-child(2){border:0!important;padding-bottom:0!important}
 .purchase-lines td:last-child{padding-top:4px!important}
 }</style><table class="purchase-lines" style="width:100%;table-layout:fixed;border-collapse:collapse;border:1px solid #e6e3db"><thead><tr style="background:#f6f4ed;color:#6d7366;font-size:12px;text-align:left"><th style="width:76px;padding:10px 6px">BILDE</th><th style="padding:10px 4px">PRODUKT</th><th style="width:31%;padding:10px 6px;text-align:right">SUM</th></tr></thead><tbody>${rows}</tbody></table>
 ${paragraph(r.specification)}
 ${heading('Prisoversikt')}
 <table style="width:100%;border-collapse:collapse;background:#f6f4ed;border-radius:14px">${priceRow('Varesum',kr(subtotal))}${r.discount?priceRow('Rabatt','−'+kr(r.discount)):''}${priceRow('Frakt',kr(r.transport))}${priceRow('Totalt inkl. mva.',kr(total),true)}</table>
 ${panel?heading(panel.title)+panel.html:`${heading('Levering')}<p><strong>Leveringstid</strong><br>${esc(r.deliveryTime||'Avklares')}</p>${paragraph([r.logistics,r.deliveryAddress].filter(Boolean).join(' · '))}`}
 ${heading('Betaling og vilkår')}${paragraph(r.payment)}${paragraph(r.returnCost?'Retur ved angrerett: '+r.returnCost:'')}${offer?paragraph(note):''}${paragraph(terms)}
 ${url?`<p style="margin:24px 0"><a href="${esc(url)}" style="display:inline-block;padding:14px 24px;background:#414b38;color:#fff;text-decoration:none">Svar på tilbudet</a></p><p>Lenken gjelder denne tilbudsversjonen i 14 dager.</p>`:''}`);
 return {subject:title+' · Konseptuell · '+r.id,text,html};
}
