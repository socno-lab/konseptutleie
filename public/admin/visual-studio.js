import {infoPages} from '../information-settings.js';
import {originalPeople} from '../information-view.js';
import {infoDocument,infoEditor,saveInfoFields} from './info-editor.js';
import {messeSeoContent} from '../messe-seo-content.js?v=messeheading20261120';
import {seasonPageCopy} from '../season-page-copy.js?v=seasoncopy20261120';
import {originalHero,homeBlocks,pageBlocks,blockOrder,blockHidden,homeMarkup,homeClasses,templateFields,seasonCopy} from '../content-layout.js';
import {renderContentPage} from '../content-page.js?v=venues20261120';
import {renderProductCopy} from '../home-product-copy.js?v=productcopy20261115';
import {homeOccasionCards} from '../home-occasions.js?v=fest20261114';
import {homeProductCards,homeRateGrid} from '../home-sections.js?v=framed20261218';
import {homeSeasonContent} from '../managed-season.js';
import {previewDocument} from './home-visual-editor.js?v=studio2';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={edit:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4',hide:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',up:'M12 20V4M5 11l7-7 7 7',down:'M12 4v16M5 13l7 7 7-7',undo:'M4 10h10a6 6 0 0 1 0 12M10 4l-6 6 6 6',close:'M5 5l14 14M19 5 5 19'};
const icon=k=>`<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`;
const names={hero:['Hovedoverskrift','Uthevet del'],cards:['Overskrift','Leveringstekst'],process:['Overskrift','Introduksjon','Trinn 1','Tekst 1','Trinn 2','Tekst 2','Trinn 3','Tekst 3'],packages:['Liten overskrift','Overskrift','Uthevet del','Ingress'],custom:['Liten overskrift','Overskrift','Uthevet del','Avsnitt 1','Avsnitt 2','Knappetekst','Merknad'],closing:['Liten overskrift','Overskrift','Uthevet del','Knappetekst'],season:['Liten overskrift','Overskrift','Uthevet del','Avsnitt 1','Avsnitt 2','Merknad','Første knapp','Andre knapp'],faq:['Liten overskrift','Overskrift']};
const pageSelectors={intro:'.production-hero',gallery:'.content-gallery',sections:'.content-page-options',contact:'.content-contact',faq:'.content-faq'};
const pageNames={messe:'Messe og event',produksjon:'Foto, film og reklame',bryllup:'Fest og sesong'};
const pageKeys=Object.keys(pageSelectors);
const byId=id=>document.getElementById(id);
export function createStudio({read,replace,go,visual,validate}){
 const root=byId('studio'),form=byId('settingsForm'),editor=byId('studioDialog'),advanced=byId('studioAdvanced');
 const tools=byId('studioTools'),frame=byId('studioPage'),screen=byId('studioScreen'),layer=byId('studioLayer');
 const menu=byId('studioMenu'),jump=byId('studioJump'),undo=byId('studioUndo'),preview=byId('studioPreview');
 const area=byId('studioFields'),extra=byId('studioCopy'),editorFields=byId('studioOriginal');
 const shortcuts={'om-oss':'info:about','slik':'focus:process','faq':'focus:faq','midlertidig':'info:temporary','forslag':'info:proposal'};
 const initial=new URLSearchParams(location.search).get('side');
 let pageId=Object.hasOwn(shortcuts,initial)?shortcuts[initial]:'',clean=false,advancedMode=location.hash==='#bruksomrader',template='',defaults={},active=null,history=[],before,raf,observer,ready=false;
 const page=()=>read().draft.contentPages.find(p=>p.id===pageId);
 const info=()=>pageId.startsWith('info:')?pageId.slice(5):'';
 const focus=()=>pageId.startsWith('focus:')?pageId.slice(6):'';
 function editable(draft){
  if(info())return (draft.informationPages??={})[info()]??={};
  return draft.contentPages.find(p=>p.id===pageId)||draft.home;
 }
 const record=()=>info()?read().draft.informationPages?.[info()]||{}:page()||read().draft.home;
 const cardsOf=obj=>info()?(obj.people||originalPeople):obj.occasions;
 const ensurePeople=obj=>obj.people??=structuredClone(originalPeople);
 const hasPage=()=>!!(info()||page());
 function ensureSelection(){if(!hasPage()&&!focus())pageId='';}
 const blocks=()=>info()?infoPages[info()].blocks:page()?pageBlocks:homeBlocks;
 function list(){return blockOrder(record().layout,blocks());}
 function hidden(key){return key==='season'?!record().seasonEnabled:blockHidden(record().layout,key);}
 function push(old){
  if(JSON.stringify(old)===JSON.stringify(read().draft))return;
  history.push(old);if(history.length>25)history.shift();undo.disabled=false;
 }
 function change(fn){
  const next=structuredClone(read().draft),old=read().draft;
  fn(editable(next));
  replace(next);push(old);draw();
 }
 function act(key,action,id){
  if(action==='edit'){openEditor(key,id);return;}
  change(obj=>{
   if(id){
    const cards=info()?ensurePeople(obj):obj.occasions,i=cards.findIndex(c=>c.id===id);
    if(i<0)return;
    if(action==='hide')cards[i].visible=cards[i].visible===false;
    else move(cards,i,action);
   }else if(action==='hide'&&key==='season')obj.seasonEnabled=!obj.seasonEnabled;
   else{
    const layout=obj.layout??={};
    if(action==='hide'){
     const set=new Set(layout.hidden??(hasPage()?[]:['packages']));
     if(set.has(key))set.delete(key);else set.add(key);
     layout.hidden=[...set];
    }else{layout.order=[...list()];move(layout.order,layout.order.indexOf(key),action);}
   }
  });
 }
 function move(items,i,dir){const j=i+(dir==='up'?-1:1);if(i>=0&&j>=0&&j<items.length)[items[i],items[j]]=[items[j],items[i]];}
 function reset(){before=null;history=[];undo.disabled=true;ensureSelection();}
 function draw(){
  if(advancedMode||!template||!read().draft)return;
  const {draft,products}=read(),p=page(),h=draft.home;
  menu.replaceChildren(new Option('Forside',''),new Option('Om oss','info:about'),new Option('Slik fungerer det','focus:process'),new Option('Spørsmål og svar','focus:faq'),new Option('Få et forslag','info:proposal'),new Option('Midlertidig møblering','info:temporary'),...draft.contentPages.map(p=>new Option(pageNames[p.id]||p.heading,p.id)));
  menu.value=pageId;
  jump.hidden=!!focus()||list().length===1;
  const message=byId('studioMessage');message.replaceChildren();
  if(focus())message.textContent=hidden(focus())?'Seksjonen er skjult på forsiden.':focus()==='process'?'Trykk på et trinn for å endre det på forsiden.':'Endringer her vises på forsiden.';
  if(info()==='temporary')message.textContent='Produktene nedenfor er eksempler. Utvalget hentes automatisk fra katalogen.';
  if(info()==='about'&&!clean){
   const add=document.createElement('button');add.type='button';add.textContent='+ Legg til teammedlem';
   add.disabled=cardsOf(record()).length>=30;add.onclick=()=>openEditor('team','new');message.append(add);
  }
  jump.replaceChildren(new Option('Gå til seksjon',''),...list().map(k=>new Option(blocks()[k]+(hidden(k)?' · skjult':''),k)));
  preview.textContent=clean?'Rediger':'Forhåndsvis';
  root.classList.toggle('clean',clean);
  const layout=record().layout;
  const editing={...layout,hidden:[]};
  let html;
  if(info())html=infoDocument(info(),record(),products,clean);
  else if(p){
   html='<html lang="nb"><head><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/production-landing.css?v=galleryplain20261108"><style>body{padding:3%}</style></head><body>'+renderContentPage(clean?seasonPageCopy(messeSeoContent(p,products)):{...p,layout:editing})+'</body></html>';
  }else{
   html=renderProductCopy(homeMarkup(template,clean?layout:editing),h);
   const doc=new DOMParser().parseFromString(html,'text/html');
   const cards=clean?h.occasions:h.occasions.map(c=>({...c,visible:true}));
   const grid=doc.getElementById('homeUseCases');
   grid.innerHTML=homeOccasionCards(products,{...draft,home:{...h,occasions:cards}});
   if(!clean)[...grid.children].forEach((el,i)=>{el.dataset.cardId=cards[i].id;if(h.occasions[i].visible===false)el.classList.add('studio-muted');});
   doc.getElementById('homeProducts').innerHTML=homeProductCards(products,draft,p=>homeRateGrid(p,{products}));
   doc.getElementById('homePackages').innerHTML=h.packages.map(id=>products.find(p=>p.id===id&&p.active)).filter(Boolean).map(p=>`<article><button class="home-package-photo"><img src="${esc(p.image)}" alt=""></button><div class="home-package-copy"><h3>${esc(p.name)}</h3><p>${esc(p.material)}</p>${homeRateGrid(p,{products})}</div></article>`).join('');
   const search=doc.querySelector('.home-product-search');
   if(search){
    const inert=doc.createElement('div');inert.className=search.className;inert.inert=true;
    inert.append(...search.childNodes);search.replaceWith(inert);
   }
   const season=doc.getElementById('homeSeason'),current=homeSeasonContent(products,h);
   season.innerHTML=current||(clean?'':homeSeasonContent(products,{...h,seasonEnabled:true},h.seasonFromMonth)||'<h2>Velg et sesongprodukt</h2>');
   season.hidden=!season.innerHTML;
   if(!current&&!clean&&h.seasonEnabled)season.dataset.inactive='Utenfor sesong eller mangler produkt';
   if(!clean){
    doc.querySelector('header')?.remove();
    doc.querySelector('footer')?.remove();
   }
   if(focus()){
    const selected=doc.querySelector('main>.'+homeClasses[focus()]);
    doc.body.replaceChildren(doc.createElement('main'));
    doc.querySelector('main').append(selected);
   }
   html=doc.documentElement.outerHTML;
  }
  const parsed=new DOMParser().parseFromString(previewDocument(html),'text/html');
  const style=parsed.createElement('style');
  style.textContent='.studio-muted{opacity:.36!important}html{overflow:hidden!important}body{margin:0!important}'+(clean?'':'body.home-page{padding-top:0!important} [data-zone]{position:relative} [data-zone]:not([data-zone=cards]){min-height:94px} @media(max-width:760px){[data-zone=cards] #purposeHeading{padding-right:80px} .content-page [data-zone]{padding-top:50px!important} [data-zone=process]{padding-top:48px!important}}')
  if(!clean&&info())style.textContent+='[data-zone]{padding-top:52px!important;overflow-wrap:anywhere}main{padding-top:8px!important} .about-intro{align-items:start}';
  if(focus())style.textContent+='body.home-page{padding:0!important} .home-process-steps li{position:relative}';
  if(!clean)style.textContent+='[data-zone=process]{padding-top:54px!important}';
  parsed.head.append(style);
  if(!clean){
   for(const key of list()){
    const el=parsed.querySelector(info()?'[data-zone="'+key+'"]':p?pageSelectors[key]:'main>.'+homeClasses[key]);
    if(!el)continue;
    el.dataset.zone=key;
    if(hidden(key))el.classList.add('studio-muted');
   }
  }
  for(const img of parsed.images)img.loading='eager';
  ready=false;layer.replaceChildren();frame.srcdoc='<!doctype html>'+parsed.documentElement.outerHTML;
 }
 function place(){
  if(!ready||!screen.clientWidth||!frame.contentDocument?.body)return;
  const doc=frame.contentDocument;
  frame.style.height=Math.ceil(doc.body.getBoundingClientRect().height+doc.body.getBoundingClientRect().top)+'px';
  for(const t of layer.children){
   const r=t.zone.getBoundingClientRect();
   Object.assign(t.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
   t.hidden=!r.width||!r.height;
  }
 }
 function schedule(){cancelAnimationFrame(raf);raf=requestAnimationFrame(place);}
 function target(el,key,id){
  const t=document.createElement('div'),cards=cardsOf(record());
  const i=id?cards.findIndex(c=>c.id===id):list().indexOf(key),len=id?cards.length:list().length;
  const title=id?(cards[i].title||cards[i].name):blocks()[key],off=id?cards[i].visible===false:hidden(key);
  t.zone=el;t.className='studio-target'+(id?' for-card':'')+(off?' muted':'');t.dataset.key=key;
  const button=(type,title,label,disabled=false)=>`<button type="button" data-tool="${type}" title="${esc(title)}" aria-label="${esc(title)}" ${disabled?'disabled':''}>${label}</button>`;
  t.innerHTML=button('edit','Rediger '+title,'')+'<div class="studio-actions">'+
   (off||el.dataset.inactive?'<span>'+esc(off?'Skjult':el.dataset.inactive)+'</span>':'')+
   button('edit','Endre '+title,icon('edit'))+
   (['hero','intro'].includes(key)?'':button('hide',(off?'Vis ':'Skjul ')+title,off?'Vis':key==='season'?'Skjul':icon('hide')))+
   button('up','Flytt '+title+' opp',icon('up'),!i)+button('down','Flytt '+title+' ned',icon('down'),i===len-1)+'</div>';
  if(focus()||len===1)for(const b of t.querySelectorAll('[data-tool=up],[data-tool=down]'))b.remove();
  t.onclick=e=>{const b=e.target.closest('button');if(b)act(key,b.dataset.tool,id);};
  layer.append(t);
 }
 frame.onload=()=>{
  const doc=frame.contentDocument;if(!doc?.body)return;
  ready=true;layer.replaceChildren();observer?.disconnect();observer=new ResizeObserver(schedule);observer.observe(doc.body);
  if(!clean){
   for(const el of doc.querySelectorAll('[data-zone]'))target(el,el.dataset.zone);
   for(const el of doc.querySelectorAll('[data-person]'))target(el,'team',el.dataset.person);
   doc.querySelectorAll('[data-zone=process] li').forEach((el,i)=>{
    const t=document.createElement('div');t.zone=el;t.className='studio-target step';t.dataset.step=i+1;
    t.innerHTML='<button type="button" aria-label="Rediger trinn '+(i+1)+'"></button>';
    t.onclick=()=>openEditor('process',null,i+1);layer.append(t);
   });
   for(const el of doc.querySelectorAll('[data-card-id]'))target(el,'cards',el.dataset.cardId);
  }
  place();doc.fonts.ready.then(schedule);
 };
 menu.onchange=()=>{pageId=menu.value;screen.scrollTop=0;draw();};
 jump.onchange=()=>{
  const k=jump.value;if(!k)return;
  const t=[...layer.children].find(t=>t.dataset.key===k&&!t.hidden);
  if(t){screen.scrollTop=Math.max(0,t.offsetTop-8);t.querySelector('button').focus({preventScroll:true});}
  else openEditor(k);
  jump.value='';
 };
 preview.onclick=()=>{clean=!clean;draw();};
 undo.onclick=()=>{if(history.length){replace(history.pop());undo.disabled=!history.length;ensureSelection();draw();}};
 advanced.onclick=()=>{
  advancedMode=!advancedMode;clean=false;
  if(advancedMode)before=structuredClone(read().draft);else if(before)push(before);ensureSelection();
  display();
 };
 function display(){
  const enabled=read().panel==='home';
  tools.hidden=!enabled;root.hidden=!enabled||advancedMode;
  editorFields.hidden=enabled&&!advancedMode;
  form.classList.toggle('direct-mode',enabled&&!advancedMode);
  advanced.textContent=advancedMode?'Visuell redigering':'Avansert';
  if(enabled&&!advancedMode)draw();
 }
 function openEditor(key,id,step){
  before=structuredClone(read().draft);
  const obj=editable(read().draft);
  let person;
  if(info()&&id){
   const people=ensurePeople(obj);
   if(id==='new'){
    id='member-'+crypto.randomUUID();
    people.push({id,name:'',role:'',image:'',visible:true});
   }
   person=people.find(p=>p.id===id);
  }
  active={key,id,person};
  editor.dataset.info=info();
  editor.dataset.key=key;editor.dataset.card=String(!!id);editor.dataset.page=String(!!page());
  byId('studioTitle').textContent=person?person.name||'Nytt teammedlem':step?'Slik fungerer det · Trinn '+step:id?record().occasions.find(c=>c.id===id).title:blocks()[key];
  byId('studioError').textContent='';
  const visible=byId('studioVisible');
  visible.hidden=!!step||!!id&&!person||['intro','hero','season'].includes(key);
  visible.querySelector('input').checked=person?person.visible:!hidden(key);
  extra.replaceChildren();
  if(info())infoEditor({id:info(),page:obj,key,person,extra,visual});
  if(key==='hero'){
   const wrapper=document.createElement('div'),photo=document.createElement('img'),button=document.createElement('button'),select=document.createElement('select');
   wrapper.className='visual-card-image';
   select.hidden=true;select.id='studioHero';select.add(new Option('Bilde',record().layout?.heroImage||originalHero));
   photo.src=select.value;photo.alt='Hovedbilde';
   button.type='button';button.textContent='Bytt hovedbilde';button.onclick=()=>visual.openImagePicker(select);
   select.onchange=()=>{photo.src=select.value;};
   wrapper.append(photo,button,select);extra.append(wrapper);
  }
  const values=key==='season'?Object.values(seasonCopy):defaults[key]||[];
  if(!hasPage()&&!id)values.forEach((value,i)=>{
   if(step&&Math.floor(i/2)!==step)return;
   if(key==='packages'&&i===4)return;
   const name=key+'_'+(key==='season'?Object.keys(seasonCopy)[i]:i);
   const label=document.createElement('label'),input=document.createElement('textarea');
   label.textContent=names[key]?.[i]||(i%2?'Svar ':'Spørsmål ')+Math.floor(i/2);
   input.value=record().layout?.copy?.[name]??value;
   input.rows=value.length>100?4:2;input.maxLength=1500;
   input.dataset.copy=name;input.dataset.original=value;
   label.append(input);extra.append(label);
  });
  area.append(editorFields);
  editorFields.hidden=!(page()||id||['products','packages','season'].includes(key));
  go(page()?'page:'+pageId:id?'occasions':editorFields.hidden?'occasions':key);
  if(id&&!info())visual.choose('occasions',id);
  if(key==='hero'||info()){editorFields.hidden=false;}
  const moves=byId('studioMoves');
  moves.hidden=!!step||!!focus()||!!id&&!person||!person&&list().length===1;
  moves.replaceChildren();
  if(!moves.hidden){
   const order=person?obj.people:[...list()],item=person||key;
   for(const [label,dir] of [['↑ Flytt opp','up'],['↓ Flytt ned','down']]){
    const b=document.createElement('button');b.type='button';b.textContent=label;
    b.onclick=()=>{
     move(order,order.indexOf(item),dir);if(!person)(record().layout??={}).order=order;
     updateMoves();
    };
    moves.append(b);
   }
   function updateMoves(){
    moves.firstChild.disabled=order.indexOf(item)===0;
    moves.children[1].disabled=order.indexOf(item)===order.length-1;
    moves.lastChild.textContent='Plass '+(order.indexOf(item)+1)+' av '+order.length;
   }
   moves.append(document.createElement('small'));updateMoves();
  }
  syncDialog();
  editor.showModal();byId('studioTitle').focus({preventScroll:true});area.scrollTop=0;
 }
 function syncDialog(){
  if(!active||!page())return;
  for(const d of editorFields.querySelectorAll('#settingsContent>details>details')){
   const n=parseInt(d.querySelector('summary').textContent,10);
   d.hidden=pageKeys[n-1]!==active.key;
   if(!d.hidden)d.open=true;
  }
 }
 function finish(commit){
  if(!active)return;
  if(commit){
   try{
    if(info())saveInfoFields(info(),record(),active.key,active.person,extra);
    const hero=byId('studioHero');
    if(hero&&hero.value!==originalHero)(record().layout??={}).heroImage=hero.value;
    else if(hero&&record().layout)delete record().layout.heroImage;
    for(const input of extra.querySelectorAll('textarea[data-copy]')){
     const name=input.dataset.copy;
     if(input.value!==input.dataset.original){
      const layout=record().layout??={};(layout.copy??={})[name]=input.value.trim();
     }else if(record().layout?.copy){
      delete record().layout.copy[name];if(!Object.keys(record().layout.copy).length)delete record().layout.copy;
     }
    }
    const visible=byId('studioVisible');
    if(active.person)active.person.visible=visible.querySelector('input').checked;
    else if(!visible.hidden&&visible.querySelector('input').checked===hidden(active.key)){
     const l=record().layout??={},set=new Set(l.hidden??(hasPage()?[]:['packages']));
     if(set.has(active.key))set.delete(active.key);else set.add(active.key);l.hidden=[...set];
    }
    validate(read().draft);
    push(before);
   }catch(e){byId('studioError').textContent=e.message;return;}
  }
  const next=commit?read().draft:before;
  active=null;editor.close();editorFields.hidden=true;editor.before(editorFields);
  replace(next);draw();
 }
 byId('studioDone').onclick=()=>finish(true);
 byId('studioCancel').onclick=byId('studioClose').onclick=()=>finish(false);
 editor.oncancel=e=>{e.preventDefault();finish(false);};
 editor.addEventListener('input',()=>{byId('studioError').textContent='';});
 byId('studioClose').innerHTML=icon('close');
 undo.innerHTML=icon('undo')+' Angre';
 if(read().panel==='home')fetch('/api/admin/home-template',{cache:'no-store'}).then(r=>{
  if(!r.ok)throw Error();return r.text();
 }).then(text=>{
  if(!text.includes('id="homeUseCases"'))throw Error();
  template=text;defaults=templateFields(text);draw();
 }).catch(()=>{byId('studioMessage').textContent='Kunne ikke laste malen. Bruk Avansert eller last siden på nytt.';});
 return {display,reset,syncDialog,defaults:()=>defaults,
  englishRows:rows=>rows.filter(r=>info()?r.scope==='info.'+info():page()?r.scope==='page.'+pageId:focus()?r.key.startsWith('home.'+focus()+'_'):r.scope==='home'),
  setEnglish:records=>{const old=structuredClone(read().draft);read().draft.english=records;push(old);}
 };
}
