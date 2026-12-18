import {reviewEnglish,changedCopy,englishChanges} from './english-editor.js';
import {siteRows,currentEnglish} from '../english-fields.js';
import {validateEnglish} from '../english-records.js';
import {createStudio} from './visual-studio.js?v=3';
import {contentChanges,showChanges} from './content-review.js?v=2';
import {contentPages,newContentPage} from '../page-model.js?v=fest20261114';
import {homeVisualEditor} from './home-visual-editor.js?v=studio2';
import {pageEditor,pageEditorAction} from './page-editor.js?v=workspace1';
import {landingSettings} from './landing-settings.js?v=workspace1';
import {validateInformationPages} from '../information-settings.js';
// A cached storefront module may predate information pages.
function validateSiteSettings(raw){
 const settings=validateBaseSettings(raw);
 if(raw.english&&!settings.english)settings.english=validateEnglish(raw.english);
 if(raw.informationPages!==undefined&&!settings.informationPages)settings.informationPages=validateInformationPages(raw.informationPages);
 return settings;
}
import {validateSiteSettings as validateBaseSettings,configureSiteSettings} from '/site-settings.js?v=produktvalg2';
const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const visual=homeVisualEditor({root:document.getElementById('homeVisualEditor'),source:document.getElementById('settingsContent'),onView});
let baseline,view=location.hash==='#bruksomrader'?'areas':'';
function onView(key){
 if(key==='new'){
  draft.contentPages.push(newContentPage('side_'+crypto.randomUUID().slice(0,8)));
  key='page:'+draft.contentPages.at(-1).id;setDirty();
 }
 view=['products','occasions','packages','season'].includes(key)?'':key;
 render();
 if(!view)visual.choose(key);
}
function panelFromUrl(){
 const requested=new URLSearchParams(location.search).get('panel');
 return ['home','pricing','delivery'].includes(requested)?requested:'categories';
}
let revision=0,draft,products=[],images=[],panel=panelFromUrl(),dirty=false;
const studio=createStudio({
 read:()=>({draft,products,panel}),go:onView,visual,validate:validateSiteSettings,
 replace:next=>{draft=next;view='';setDirty();render();}
});
async function api(url,options){const response=await fetch(url,options);if(response.status===401){location.href='/admin/login';throw Error('Logg inn på nytt.');}const data=await response.json();if(!response.ok)throw Error(data.error||'Kunne ikke lagre.');return data;}
function allRows(data){return siteRows(data,studio.defaults());}
function changes(){
 const rows=contentChanges(baseline,draft,products,images,studio.defaults());
 if(draft.english){
  const fields=allRows(draft);
  rows.push(...englishChanges(fields,baseline.english,currentEnglish(fields,draft.english)));
 }
 return rows;
}
async function checkEnglish(wholePage){
 const all=allRows(draft),records=draft.english;
 const rows=wholePage?studio.englishRows(all):changedCopy(all,allRows(baseline),records);
 if(!rows.length)return true;
 const next=await reviewEnglish({rows,all,records,storeSuggestions:!wholePage,title:wholePage?'Norsk / English':'Kontroller engelsk',accept:wholePage?'Bruk i utkast':'Se alle endringer'});
 if(!next)return false;
 studio.setEnglish(next);setDirty();
 return true;
}
$('siteEnglish').onclick=()=>checkEnglish(true).catch(e=>feedback(e.message));
function setDirty(v=true){
 if(panel==='home'){
  const count=v?changes().length:0;
  v=count>0;
  $('settingsDirty').textContent=count===1?'1 endring i utkastet':count+' endringer i utkastet';
  $('saveSettings').disabled=!v;
  $('reloadSettings').disabled=!v;
  if(v)$('settingsStatus').textContent='';
 }
 dirty=v;$('settingsDirty').hidden=!v;
}
const input=(label,path,value,type='text',attrs='')=>`<label>${esc(label)}<input type="${type}" data-field="${path}" value="${esc(value)}" ${attrs}></label>`;
const toggle=(label,path,value)=>`<label><input type="checkbox" data-field="${path}" ${value?'checked':''}> ${esc(label)}</label>`;
const choices=(path,value,options)=>`<select data-field="${path}">${options.map(o=>`<option value="${esc(o.value)}" ${o.value===value?'selected':''}>${esc(o.label)}</option>`).join('')}</select>`;
function productOptions(packOnly=false){return [{value:'',label:'Ingen valgt'},...products.filter(p=>!p.deletedAt&&(!packOnly||p.isPackage)).map(p=>({value:p.id,label:p.name+(p.active?'':' (skjult)')}))];}
function actions(path,i,length){return `<div class="settings-actions"><button type="button" data-move="${path}" data-index="${i}" data-delta="-1" ${i?'':'disabled'} aria-label="Flytt opp">↑</button><button type="button" data-move="${path}" data-index="${i}" data-delta="1" ${i<length-1?'':'disabled'} aria-label="Flytt ned">↓</button><button type="button" data-remove="${path}" data-index="${i}">Fjern</button></div>`;}
function homeList(key,title,pack=false){const list=draft.home[key];return `<section data-home-editor="${key}"><h2>${title}</h2>${key==='products'?input('Overskrift','home.productsHeading',draft.home.productsHeading,'text','maxlength="160" required')+`<label>Tekst under overskriften<textarea data-field="home.productsIntro" rows="4" maxlength="1000">${esc(draft.home.productsIntro)}</textarea></label><p>Linjeskift vises i forhåndsvisningen. Teksten publiseres når du lagrer.</p>`:''}<p>Rekkefølgen nedenfor blir rekkefølgen på forsiden. Skjulte produkter vises ikke.</p>${list.map((id,i)=>`<div class="settings-row settings-home-card"><div>${productPreview(id)}<label>Søk etter ${pack?'pakke':'produkt'}<input type="search" data-option-search="home.${key}.${i}" placeholder="Skriv navn for å begrense listen"></label><label>Plass ${i+1}${choices('home.'+key+'.'+i,id,productOptions(pack))}</label></div>${actions('home.'+key,i,list.length)}</div>`).join('')}<button type="button" class="button button-outline" data-home-add="${key}">+ Legg til ${pack?'pakke':'produkt'}</button></section>`;}
function productPreview(id){const p=products.find(x=>x.id===id);return p?'<div>'+(p.image?'<img src="'+esc(p.image)+'" alt="'+esc(p.name)+'">':'')+'<p>'+esc(p.name)+(p.active?'':' · skjult, vises ikke på forsiden')+'</p><a href="/admin?product='+encodeURIComponent(p.id)+'">Rediger produkt</a></div>':'';}
function render(){
 document.querySelector('.settings-main').classList.toggle('is-content',panel==='home');
 $('settingsIntro').hidden=panel==='home';
 $('reloadSettings').textContent=panel==='home'?'Forkast':'Forkast endringer';
  $('contentNavigation').hidden=panel!=='home';$('settingsNavigation').hidden=panel==='home';$('settingsTitle').textContent=panel==='home'?'Nettside og innhold':'Kategorier og innstillinger';for(const b of document.querySelectorAll('[data-panel]')){b.classList.toggle('active',b.dataset.panel===panel);b.setAttribute('aria-pressed',String(b.dataset.panel===panel));}
 if(panel==='categories')$('settingsContent').innerHTML='<h2>Kategorier og underkategorier</h2><p>Endre navn, rekkefølge og legg til nye valg. En kategori eller underkategori som brukes av produkter kan ikke fjernes før produktene er flyttet.</p>'+draft.categories.map((c,i)=>`<details><summary>${esc(c.label)} · ${c.subcategories.length} underkategorier</summary><div class="settings-row">${input('Navn på kategorien','categories.'+i+'.label',c.label)}${actions('categories',i,draft.categories.length)}</div>${c.subcategories.map((s,j)=>`<div class="settings-row">${input('Underkategori','categories.'+i+'.subcategories.'+j+'.label',s.label)}${actions('categories.'+i+'.subcategories',j,c.subcategories.length)}</div>`).join('')}<button type="button" class="button button-outline" data-sub-add="${i}">+ Ny underkategori</button></details>`).join('')+'<button type="button" class="button button-outline" id="addCategory">+ Ny kategori</button>';
 if(panel==='home')$('settingsContent').innerHTML=view.startsWith('page:')?pageEditor(draft,products,images,view)
 :view==='guide'?'<details open><summary>Hvor endrer jeg resten?</summary><p><a href="/admin">Katalog</a> – produkttekster, priser og bilder.</p><p><a href="/admin/catalog-order.html">Produktrekkefølge</a> – rekkefølgen i utvalget.</p><p>Forsidens hovedtekst er en del av sidemalen.</p><a href="/" target="_blank" rel="noopener">Åpne publisert forside ↗</a></details>'
 :view?landingSettings(draft,products,images,view)
 :pageEditor(draft,products,images,view)+homeList('products','Fremhevede produkter')+homeList('packages','Fremhevede pakker',true)+'<section data-home-editor="season"><h2>Sesongfelt</h2>'+productPreview(draft.home.seasonProductId)+toggle('Vis sesongfeltet','home.seasonEnabled',draft.home.seasonEnabled)+`<label>Fremhevet sesongprodukt${choices('home.seasonProductId',draft.home.seasonProductId,[{value:'',label:'Automatisk – dagens julepakke'},...productOptions().slice(1)])}</label>`+'<div class="settings-grid">'+input('Fra måned (1–12)','home.seasonFromMonth',draft.home.seasonFromMonth,'number','min="1" max="12"')+input('Til måned (1–12)','home.seasonToMonth',draft.home.seasonToMonth,'number','min="1" max="12"')+'</div></section>';
 if(panel==='pricing')$('settingsContent').innerHTML='<h2>Leieprismodell</h2><p>Gjelder produkter satt til «Fra veiledende nypris». Manuelle produktpriser beholdes. Pakker med summering følger prisene til innholdet.</p><div class="settings-grid">'+[['price','Døgnandel av nypris (%)'],['weekPrice','Ukeandel av nypris (%)'],['monthPrice','Første 30 dager – boligfoto og visning (%)']].map(([k,label])=>input(label,'pricing.'+k,Math.round(draft.pricing[k]*1000000)/10000,'number','min="0.1" max="1000" step="0.1" data-percent="true"')).join('')+input('Prisfaktor for øvrig bruk (døgn/uke og manuelle priser)','pricing.eventFactor',draft.pricing.eventFactor,'number','min="0.1" max="10" step="0.05"')+input('Første 30 dager – arrangementer og annen bruk (% av nypris)','pricing.eventMonthPrice',(draft.pricing.eventMonthPrice??draft.pricing.monthPrice*draft.pricing.eventFactor)*100,'number','min="0.1" max="10000" step="0.1" data-percent="true"')+input('Avrund opp til nærmeste (kr)','pricing.rounding',draft.pricing.rounding,'number','min="1" max="1000" step="1"')+'</div><p class="hint" id="pricingExample">Eksempel med nypris 3 000 kr: '+[draft.pricing.price,draft.pricing.weekPrice,draft.pricing.monthPrice].map(f=>Math.ceil((3000*f-1e-8)/draft.pricing.rounding)*draft.pricing.rounding+' kr').join(' / ')+' for boligfoto og visning.</p>';
 if(panel==='pricing')$('settingsContent').insertAdjacentHTML('beforeend','<h2>Oppfølging av leieforespørsler</h2>'+input('Kalenderdager før leiestart for normal tilgjengelighetsbekreftelse','confirmationLeadDays',draft.confirmationLeadDays,'number','min="0" max="3650" step="1" required')+'<p class="hint">Fristen brukes i kundeteksten, mottakskvitteringen og forespørselsoversikten. Du kan bekrefte tilgjengeligheten tidligere.</p>');
 if(panel==='delivery')$('settingsContent').innerHTML='<h2>Transportpriser og grenser</h2><p>Priser per levering eller henting, inkl. mva. Levering og senere henting er to besøk. Sofa og sofamoduler krever fortsatt to personer.</p><div class="settings-grid">'+Object.entries({normalSingle:'Normalområde – én person (kr)',normalTwo:'Normalområde – to personer (kr)',extendedSingle:'Utvidet område – én person (kr)',extendedTwo:'Utvidet område – to personer (kr)',normalMinutes:'Normalområde – minutter én vei',maxMinutes:'Maks kjøretid – minutter én vei',sofas:'Maks antall hele sofaer',modules:'Maks antall sofamoduler',otherWithSofa:'Maks øvrige produkter sammen med sofa/moduler',withoutSofa:'Maks produkter uten sofa/moduler'}).map(([k,label])=>input(label,'delivery.'+k,draft.delivery[k],'number','min="0" max="'+(k.endsWith('Minutes')?'240':k.includes('Single')||k.includes('Two')?'100000':'999')+'" step="1"')).join('')+'</div><p class="hint">Dekor, tepper, lamper og bilder teller ikke med. Ved tilpassede forespørsler, ukjent innhold, kombinasjon av hel sofa og moduler eller overskredne grenser må transport avklares i tilbudet. Google-kvoter og sperrer mot mange forespørsler kan ikke fjernes her.</p>';
 visual.render({active:panel==='home',draft,products,images,view});studio.syncDialog();
 $('saveSettings').textContent=panel==='home'?'Se endringer':'Lagre innstillinger';
}
function renderPreservingOpen(){const open=[...document.querySelectorAll('#settingsForm details')].map(x=>x.open);render();document.querySelectorAll('#settingsForm details').forEach((x,i)=>x.open=open[i]||false);}
function get(path){return path.split('.').reduce((v,k)=>v[k],draft);}
function put(path,value){const keys=path.split('.'),key=keys.pop();keys.reduce((v,k)=>v[k],draft)[key]=value;}
$('settingsForm').addEventListener('input',event=>{const e=event.target;if(e.dataset.purposeCategory){
 const area=e.dataset.purposeCategory;
 draft.collections.purposeCategories??={};
 const choices=new Set(draft.collections.purposeCategories[area]||[]);
 if(e.checked)choices.add(e.value);else choices.delete(e.value);
 draft.collections.purposeCategories[area]=[...choices];
 setDirty();
 return;
}if(e.dataset.collectionCategory){const list=draft.collections.productionCategories;draft.collections.productionCategories=e.checked?[...new Set([...list,e.dataset.collectionCategory])]:list.filter(x=>x!==e.dataset.collectionCategory);setDirty();return;}if(e.dataset.optionSearch){const select=[...document.querySelectorAll('select[data-field]')].find(x=>x.dataset.field===e.dataset.optionSearch);for(const option of select.options)option.hidden=option.value!==select.value&&!option.textContent.toLocaleLowerCase('nb').includes(e.value.toLocaleLowerCase('nb'));return;}if(!e.dataset.field)return;put(e.dataset.field,e.type==='checkbox'?e.checked:e.type==='number'?Number(e.value)/(e.dataset.percent?100:1):e.value);setDirty();visual.refresh();if(e.dataset.field.startsWith('pricing.')&&$('pricingExample'))$('pricingExample').textContent='Eksempel med nypris 3 000 kr: '+[draft.pricing.price,draft.pricing.weekPrice,draft.pricing.monthPrice].map(f=>Math.ceil((3000*f-1e-8)/Math.max(1,draft.pricing.rounding))*Math.max(1,draft.pricing.rounding)+' kr').join(' / ')+' for boligfoto og visning.';});
$('settingsForm').addEventListener('change',event=>{if(event.target.dataset.field&&event.target.tagName==='SELECT'){put(event.target.dataset.field,event.target.value);if(event.target.dataset.field.endsWith('.destination.pageId')){const d=get(event.target.dataset.field.replace('.pageId',''));d.area=draft.contentPages.find(p=>p.id===d.pageId)?.area||({bryllup:'fest',jul:'jul',bedrift:'bedrift',boligfoto:'boligsalg'}[d.pageId]||'alle');}setDirty();const open=[...document.querySelectorAll('#settingsForm details')].map(x=>x.open);render();document.querySelectorAll('#settingsForm details').forEach((x,i)=>x.open=open[i]||false);}});
document.addEventListener('click',event=>{const b=event.target.closest('button');if(!b)return;const pageAction=pageEditorAction(b,draft,products);if(pageAction){if(pageAction==='edit'){setDirty();if(b.dataset.pageCopy!==undefined)onView('page:'+draft.contentPages.at(-1).id);else renderPreservingOpen();}return;}if(b.dataset.collectionAdd){const list=draft.collections[b.dataset.collectionAdd],p=products.find(p=>p.active&&!p.deletedAt&&p.rentalEnabled!==false&&!list.includes(p.id));if(p){list.push(p.id);setDirty();const open=[...document.querySelectorAll('#settingsForm details')].map(x=>x.open);render();document.querySelectorAll('#settingsForm details').forEach((x,i)=>x.open=open[i]||false);}return;}if(b.dataset.panel){if(panel===b.dataset.panel)return;panel=b.dataset.panel;
 const url=new URL(location.href);
 if(panel==='categories')url.searchParams.delete('panel');else url.searchParams.set('panel',panel);
 history.pushState(null,'',url);
 render();return;}if(b.dataset.move){const list=get(b.dataset.move),i=Number(b.dataset.index),j=i+Number(b.dataset.delta);if(j>=0&&j<list.length)[list[i],list[j]]=[list[j],list[i]];setDirty();renderPreservingOpen();}if(b.dataset.remove){const [removed]=get(b.dataset.remove).splice(Number(b.dataset.index),1);
 if(b.dataset.remove==='categories'){
   const rules=draft.collections.purposeCategories||{};
   for(const area of Object.keys(rules))rules[area]=rules[area].filter(id=>id!==removed.id);
 }setDirty();renderPreservingOpen();}if(b.id==='addCategory'){draft.categories.push({id:'kategori_'+crypto.randomUUID().slice(0,8),label:'Ny kategori',subcategories:[]});setDirty();render();}if(b.dataset.subAdd!==undefined){draft.categories[Number(b.dataset.subAdd)].subcategories.push({id:'underkategori_'+crypto.randomUUID().slice(0,8),label:'Ny underkategori'});setDirty();render();}if(b.dataset.homeAdd){const list=draft.home[b.dataset.homeAdd],p=products.find(p=>p.active&&!p.deletedAt&&!list.includes(p.id)&&(b.dataset.homeAdd!=='packages'||p.isPackage));if(p)list.push(p.id);setDirty();render();}});
addEventListener('popstate',()=>{
 const next=panelFromUrl();
 if(panel===next)return;
 panel=next;
 if(draft){studio.display();render();}
});
async function load(){const [site,catalog,media]=await Promise.all([api('/api/admin/site-settings'),api('/api/admin/catalog'),api('/api/admin/media')]);revision=site.revision;draft=validateSiteSettings(site.settings);draft.contentPages=contentPages(draft);baseline=structuredClone(draft);products=catalog.products;images=media.images;configureSiteSettings(draft);setDirty(false);$('settingsForm').hidden=false;studio.reset();studio.display();render();$('settingsStatus').textContent=panel==='home'?'':'Innstillingene er lagret i databasen.';}
function feedback(message){
 $('settingsStatus').textContent=message;
 $('settingsStatus').scrollIntoView({block:'nearest'});
}
$('settingsForm').addEventListener('submit',async event=>{
 event.preventDefault();
 if($('studioDialog').open)return;
 if(panel!=='home'){save();return;}
 if(!dirty)return;
 try{
  validateSiteSettings(draft);
  if(!await checkEnglish(false))return;
  if(draft.english&&Object.keys(studio.defaults()).length)draft.english=currentEnglish(allRows(draft),draft.english);
  validateSiteSettings(draft);
  showChanges($('contentReview'),changes());
 }catch(error){feedback(error.message);}
});
$('editMore').onclick=()=>$('contentReview').close();
$('confirmContent').onclick=()=>{
 if(!$('contentReview').open)return;
 $('contentReview').close();save();
};
async function save(){
 if($('settingsForm').inert)return;
 $('saveSettings').disabled=true;$('settingsForm').inert=true;
 try{
  const settings=validateSiteSettings(draft),saved=await api('/api/admin/site-settings',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision,settings})});
  revision=saved.revision;draft=saved.settings;configureSiteSettings(draft);baseline=structuredClone(draft);
  setDirty(false);studio.reset();studio.display();render();feedback(panel==='home'?'Endringene er publisert.':'Innstillingene er lagret.');
 }catch(error){feedback(error.message);}
 finally{$('saveSettings').disabled=panel==='home'&&!dirty;$('settingsForm').inert=false;}
}
$('reloadSettings').onclick=()=>{
 if(dirty&&!confirm('Forkaste alle ulagrede endringer?'))return;
 if(panel==='home')view='';
 load().catch(e=>feedback(e.message));
};
addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
load().then(()=>{if(panel==='home'&&location.hash==='#bruksomrader')$('bruksomrader')?.scrollIntoView();}).catch(e=>feedback(e.message));
