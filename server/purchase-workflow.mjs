import {createHash} from 'node:crypto';
import {customerInformationPages} from '../public/customer-information-content.js';
import {getTermsVersions} from '../public/terms-versions.js';
export const purchaseSource=s=>!s.documentType&&(s.kind==='purchase'||s.kind==='rental'&&s.acquisition==='purchase');
const fail=message=>{throw Object.assign(Error(message),{status:400})};
const clean=v=>typeof v==='string'?v.trim().slice(0,2000):'';
const amount=v=>v==null||v===''?null:Number.isFinite(v)&&v>=0&&v<=1e7?Math.round(v*100)/100:fail('Kontroller beløpene.');
export function purchaseRecord(s){
 return {id:s.id,kind:'purchase',email:s.email,receivedAt:s.receivedAt,revision:1,status:'new',history:[],reserved:false,requirements:[],appointments:[],customerType:s.company?'business':'consumer',customer:[s.name,s.company,s.phone,s.address].filter(Boolean).join(' · '),comment:s.comment||'',specification:(s.facts||[]).filter(([k])=>/^(Sofa |Ønsker til )/.test(k)).map(pair=>pair.join(': ')).join(' · '),deliveryMode:'sale',deliveryAddress:s.delivery?.deliveryAddress||(/Henter selv/.test(s.delivery?.label)?'':s.address)||'',logistics:s.delivery?.label||'',payment:'',transport:s.delivery?.total??null,discount:s.discount?.discount||0,deliveryTime:'',returnCost:'',lines:(s.lines||[]).map((l,i)=>({key:String(i),id:l.id,name:[l.group?.name,l.name,...(l.contents||[])].filter(Boolean).join(' · '),quantity:l.quantity,total:l.total??null}))};
}
export function purchaseTerms(r,settings){
 if(r.status==='accepted'||r.status==='confirmed')return r.history.find(h=>h.id===r.acceptedOfferId)?.document.rentalTerms;
 const html=customerInformationPages(settings).kjopsvilkar[1];
 return {purchase:true,html,version:getTermsVersions(settings.delivery).purchase,sha256:createHash('sha256').update(html).digest('hex')};
}
export function editPurchase(r,input){
 if(['cancelled','completed','confirmed'].includes(r.status))fail('Kjøpet er avsluttet.');
 if(r.status==='accepted')return {...r};
 const next={...r};
 for(const k of ['deliveryAddress','logistics','payment','deliveryTime','returnCost','specification'])next[k]=clean(input[k]??r[k]);
 for(const k of ['transport','discount'])next[k]=amount(input[k]===undefined?r[k]:input[k]);
 if(input.lines){
  if(!Array.isArray(input.lines)||input.lines.length!==r.lines.length)fail('Kontroller varelinjene.');
  next.lines=r.lines.map((l,i)=>{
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
const kr=n=>n==null?'Avklares':n.toLocaleString('nb-NO',{minimumFractionDigits:2})+' kr';
export function purchaseEmail(s){
 const r=s.workflow,type=s.documentType,offer=type==='offer',confirm=type==='confirmation';
 const title=offer?'Kjøpstilbud':confirm?'Ordrebekreftelse for kjøp':type==='acceptance'?'Kjøp godkjent med betalingsplikt':s.responseDecision==='change'?'Endring ønsket':'Kjøpstilbud avslått';
 const lines=[r.customer,r.specification,...r.lines.map(l=>l.quantity+' × '+l.name+' · '+kr(l.total)),'Frakt og tillegg: '+kr(r.transport),'Rabatt: '+kr(r.discount),'Totalt inkl. mva.: '+kr(purchaseTotal(r)),'Levering: '+r.logistics+' · '+r.deliveryAddress,'Leveringstid: '+r.deliveryTime,'Retur ved angrerett: '+r.returnCost,'Betaling: '+r.payment];
 const note=offer?'Du kan be om endringer eller avslå. Når du godkjenner tilbudet, godtar du kjøpsvilkårene og forplikter deg til å betale totalbeløpet.':confirm?'Takk for bestillingen. Du har godkjent kjøpet med betalingsplikt.':s.customerMessage||'';
 const url=offer&&s.acceptUrl;
 const terms=s.rentalTerms?'Kjøpsvilkår og angrerettskjema · versjon '+s.rentalTerms.version:'';
 const text=[title,r.email,...lines,note,terms,url].filter(Boolean).join('\n');
 const html='<html lang="nb"><body style="margin:0;background:#f4f2eb;color:#2d332a;font:15px/1.6 Arial,sans-serif;overflow-wrap:anywhere"><div style="max-width:640px;margin:auto;padding:20px"><strong>KONSEPTUELL</strong><h1 style="font-size:24px">'+title+'</h1>'+[r.email,...lines,note,terms].filter(Boolean).map(v=>'<p>'+esc(v)+'</p>').join('')+(url?'<a style="display:inline-block;background:#414b38;color:white;padding:12px 20px" href="'+esc(url)+'">Se og svar på kjøpstilbudet</a>':'')+'</div></body></html>';
 return {subject:title+' · Konseptuell · '+r.id,text,html};
}
