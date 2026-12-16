import {choiceBlock,choiceButton} from './offer-choices.mjs';
import {choicePrices,hasChoices} from '../public/admin/choice-prices.js';
import {productRow,productTable} from './offer-layout.mjs';
import {randomUUID} from 'node:crypto';
import {offerTotals} from '../public/admin/offer-prices.js';
import {dimensionSearchText} from '../public/product-dimensions.js';
import {workflowCopy} from '../public/admin/offer-copy.js';
import {workflowTransport,transportModes} from '../public/admin/transport-model.js';

const fail = message => { throw Object.assign(Error(message), {status:400}); };
function field(value, limit=160) {
 const text=String(value??'').trim();
 if(text.length>limit || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text)) fail('Kontroller teksten i prosjekttilbudet.');
 return text;
}
function amount(value) {
 if(!Number.isFinite(value)||value<0||value>10000000) fail('Kontroller beløp og timer i kalkylen.');
 return Math.round(value*100)/100;
}
export function projectFields(input) {
 if(!input||typeof input!=='object')fail('Prosjektet mangler.');
 const title=field(input.title);
 if(!title||/[\r\n]/.test(title)) fail('Oppgi prosjektnavn på én linje.');
 if(!Array.isArray(input.sections)||input.sections.length>24) fail('Bruk inntil 24 seksjoner.');
 const sections=input.sections.map(s=>{
  if(!s||typeof s!=='object')fail('Ugyldig seksjon.');
  const image=field(s.image,36);
  if(image&&!/^[a-f0-9-]{36}$/.test(image)) fail('Ugyldig bilde.');
  return {title:field(s.title),body:field(s.body,3000),image,hidden:s.hidden===true};
 });
 const items=input.extraLines??[];
 if(!Array.isArray(items)||items.length>30)fail('Bruk inntil 30 varer uten lager.');
 const extraLines=items.map(item=>{
  const name=field(item?.name),quantity=field(item?.quantity,16).replace(/\s*[-–]\s*/g,'–'),image=field(item?.image,36);
  if(!name||/[\r\n]/.test(name))fail('Oppgi navn på varen uten lager.');
  const [low,high]=quantity.split('–').map(Number);
  if(!/^[1-9]\d{0,4}(–[1-9]\d{0,4})?$/.test(quantity)||high<low)fail('Oppgi antall, for eksempel 4 eller 12–14.');
  if(image&&!/^[a-f0-9-]{36}$/.test(image))fail('Ugyldig varebilde.');
  return {name,quantity,image,description:field(item.description,350)};
 });
 return {title,extraLines,venue:field(input.venue,300),area:field(input.area),sections,
  hours:amount(input.hours),rate:amount(input.rate),extras:amount(input.extras),
  fixed:input.fixed==null?null:amount(input.fixed),notes:field(input.notes,2000)};
}
export function createManual(data,workflowRecord,base) {
 const email=field(data.email,200),company=field(data.company),contact=field(data.contact),phone=field(data.phone,40);
 if(!/^[^\s<>,;:"\\@]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)) fail('Oppgi en gyldig e-postadresse.');
 if(!['standard','project'].includes(data.type))fail('Velg tilbudstype.');
 const project=data.type==='project';
 if(project&&!company) fail('Oppgi firmanavn for prosjekttilbud.');
 const r=workflowRecord({id:randomUUID(),email,company,kind:'rental',receivedAt:new Date().toISOString(),lines:[]});
 Object.assign(r,{manualCustomer:{company,contact,phone},purpose:project?'messe':company?'bedrift':'',deliveryMode:'delivery',transport:0,scope:'messe'});
 if(!project)return r;
 r.project=projectFields({title:data.title,hours:0,rate:0,extras:0,sections:[
  {title:'Lounge og sitteplasser'}, {title:'Ståbord, grønt og tekstiler'},
  {title:'Inkludert arbeid og styling'}, {title:'Praktiske avklaringer'}, {title:'Visualisering'}
 ]});
 r.intro='Takk for hyggelig forespørsel. Her er vårt forslag til arrangementet deres.';
 r.logistics='Klokkeslett for levering, opprigg, nedrigg og henting avtales før bestilling.';
 r.payment='Faktura sendes etter levering og styling, med 30 dagers betalingsfrist.';
 if(base){
  r.project.sections=base.sections;
  r.project.extraLines=base.extraLines||[];
  r.project.rate=base.rate;
  r.lines=base.lines.map(({id,name,quantity,image})=>({key:'new-'+randomUUID(),id,name,image,quantity,originalId:id,originalName:name,review:'pending',total:null}));
 }
 return r;
}
export function reusableProject(r,duplicate=false){
 if(!r?.project)fail('Velg et prosjekttilbud.');
 return {extraLines:(r.project.extraLines||[]).map(l=>({...l,image:'',description:duplicate?l.description:''})),sections:r.project.sections.map(s=>({...s,body:duplicate?s.body:'',image:''})),rate:r.project.rate,
  lines:r.lines.map(({id,name,quantity,image})=>({id,name,quantity,image}))};
}
export function editProject(next,input,products){
 if(next.project.extraLines?.length&&!Array.isArray(input.project?.extraLines))fail('Last siden på nytt for å beholde varer uten lager.');
 next.project=projectFields(input.project);
 for(const line of next.lines){
  const p=products.find(x=>x.id===line.id);
  line.measurements=dimensionSearchText(p);
  line.hasProductPage=!p.addonOnly&&p.rentalEnabled!==false;
  line.productPhoto=p.image||(/^Tekstilpakke til sofa$/i.test(p.name)?'/assets/sofa-tekstilpakke-eksempel.png':'');
 }
}
const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const date=s=>s?.split('-').reverse().join('.')||'Ikke avtalt';
export function projectProducts(r){
 const catalog=r.lines.filter(l=>!l.choices?.length).map(l=>({...l,image:l.productPhoto||l.image,url:(l.hasProductPage??!l.isAddon)?'https://konseptuell.no/leieprodukt.html?'+new URLSearchParams({produkt:l.id,bruk:'messe',prisbruk:'messe'}):''}));
 const custom=(r.project.extraLines||[]).map(l=>({name:l.name,quantity:l.quantity,measurements:l.description,
  privateImage:l.image,image:l.image?'':/pute/i.test(l.name)?'/assets/addon-pillow.png':'/assets/addon-service.png'}));
 return [...catalog,...custom];
}
function projectRows(s,text){
 const r=s.workflow;
 const rows=projectProducts(r).map((l,i)=>{
  const src=l.privateImage?s.projectImages?.[l.privateImage]||'/api/admin/enquiries/'+r.id+'/images/'+l.privateImage:
   s.productImages?.[i]||(l.image?'https://konseptuell.no'+l.image:'https://konseptuell.no/assets/addon-service.png');
  const link=content=>l.url?'<a target="_blank" rel="noopener" href="'+escape(l.url)+'" style="color:#414b38;text-decoration:none">'+content+'</a>':content;
  const photo='<img width="52" style="display:block;width:52px;height:auto;border-radius:6px" alt="'+escape(l.name)+'" src="'+escape(src)+'">';
  const details=l.measurements?'<br><span style="font-size:12px;color:#655f54">'+escape(l.measurements)+'</span>':'';
  text.push([l.quantity+' × '+l.name,l.measurements,l.url].filter(Boolean).join('\n'));
  return productRow(link(photo),link('<strong>'+escape(l.name)+'</strong>'+details),link(escape(l.quantity)+' stk.'));
 }).join('');
 return rows?productTable(rows):'';
}
export function projectEmail(s){
 const r=s.workflow,p=r.project,order=s.documentType==='confirmation';
 const kind=order?'Ordrebekreftelse':'Tilbud',copy=workflowCopy(r,'excl');
 const price=offerTotals(r,'excl').total;
 const sum=hasChoices(r)?choicePrices(r).display:price==null?'Avklares':'NOK '+price.toLocaleString('nb-NO',{maximumFractionDigits:2});
 const transport=workflowTransport(r);
 const period=date(r.start)+' – '+date(r.end);
 const text=[kind+' · '+period,p.title];
 const paragraph=value=>{
  if(!value)return '';
  text.push(value);
  return '<p style="margin:0 0 18px">'+escape(value).replaceAll('\n','<br>')+'</p>';
 };
 const heading=value=>{
  if(!value)return '';
  text.push(value);
  return '<h2 style="font:normal 22px/28px Georgia,serif;color:#332e29;margin:26px 0 10px">'+escape(value)+'</h2>';
 };
 let body=paragraph([r.manualCustomer.company,p.venue,p.area].filter(Boolean).join(' · '));
 if(s.version>1)body+=paragraph('Versjon '+s.version+' erstatter forrige versjon.')+paragraph(r.changeReason);
 body+=paragraph(r.manualCustomer.contact?'Hei '+r.manualCustomer.contact+'!':'Hei,')+paragraph(order?copy.confirmationIntro:copy.intro);
 text.push('Samlet pakkepris eks. mva. '+sum);
 body+='<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td bgcolor="#f3f0eb" style="padding:20px;border-left:3px solid #a58b66">Samlet pakkepris eks. mva.<br><strong style="font:normal 30px/42px Georgia,serif">'+escape(sum)+'</strong></td></tr></table>';
 for(const section of p.sections){
  if(section.hidden||(!section.body&&!section.image))continue;
  body+=heading(section.title);
  if(section.image){
   const src=s.projectImages?.[section.image]||'/api/admin/enquiries/'+r.id+'/images/'+section.image;
   body+='<img width="576" style="width:100%;max-width:576px;height:auto;display:block;margin:12px 0" alt="'+escape(section.title)+'" src="'+escape(src)+'">';
  }
  body+=paragraph(section.body);
 }
 body+=heading('Produkter i pakken')+projectRows(s,text);
 if(hasChoices(r)){const block=choiceBlock(r,s.choiceImages,s.onPage);body+=block.html;text.push(block.text);}
 body+=heading('Leieperiode og praktiske avklaringer')+paragraph(['Leieperiode '+period,transportModes.find(([v])=>v===r.deliveryMode)?.[1],
  transport.dateLine,transport.addressLine,copy.logistics].filter(Boolean).join('\n'));
 body+=heading(order?'Betaling':'Betaling og bestilling')+paragraph(copy.payment);
 if(!order){
  body+=paragraph('Svarfrist 14 dager fra utsendelse. Vi tar forbehold om tilgjengelighet frem til aksept. Vedlagte leie- og leveringsbetingelser gjelder.');
  const action=hasChoices(r)?choiceButton:'Se og svar på tilbudet';
  if(s.preview&&hasChoices(r)&&!s.acceptUrl)body+='<p style="display:inline-block;background:#414b38;color:white;padding:14px 20px">'+action+'</p>';
  if(s.acceptUrl){
   text.push(action+': '+s.acceptUrl);
   body+='<p style="margin:24px 0"><a style="display:inline-block;background:#414b38;color:white;padding:14px 20px;text-decoration:none" href="'+escape(s.acceptUrl)+'">'+action+'</a></p>';
  }
 }
 body+=paragraph('Vedlegg: Leie- og leveringsbetingelser (PDF).')+paragraph('Med vennlig hilsen\nKonseptuell · Konsept Boligstyling AS\nkonseptuell.no');
 const html=`<!doctype html><html lang="nb"><body style="margin:0;background:#f3f0eb"><table role="presentation" width="100%" bgcolor="#f3f0eb"><tr><td align="center" style="padding:24px 8px"><table role="presentation" width="640" cellspacing="0" cellpadding="0" bgcolor="#ffffff" style="width:100%;max-width:640px;text-align:left"><tr><td bgcolor="#e9e3d9" style="padding:26px 32px;border-bottom:3px solid #a58b66"><img src="${s.logoSrc||'https://konseptuell.no/assets/konseptuell-leie-og-kjop-logo.png'}" alt="Konseptuell" width="230" style="max-width:100%;height:auto"></td></tr><tr><td style="padding:28px;font:14px/24px Arial,sans-serif;color:#332e29;overflow-wrap:anywhere"><p style="letter-spacing:2px;font-size:11px;color:#795f40">${kind.toUpperCase()} · ${escape(period)}</p><h1 style="font:normal 28px/34px Georgia,serif">${escape(p.title)}</h1>${body}</td></tr></table></td></tr></table></body></html>`;
 return {subject:kind+': '+p.title+' – '+date(r.start),html,text:text.join('\n\n')};
}
