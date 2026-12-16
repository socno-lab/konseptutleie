const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const button=(key,title)=>`<button type="button" class="button button-outline" data-project="${key}">${title}</button>`;

export function manualOffers(api){
 document.body.insertAdjacentHTML('beforeend',`<dialog id="createOffer" aria-labelledby="newTitle"><form class="project-form">
 <h2 id="newTitle">Opprett tilbud</h2>
 <label>Tilbudstype<select name="type"><option value="project">Prosjekttilbud · Event og messe</option><option value="standard">Vanlig leietilbud</option></select></label>
 <label>Firma<input name="company" maxlength="160"></label>
 <label>Kontaktperson<input name="contact" maxlength="160"></label>
 <label>E-post til mottaker<input name="email" type="email" required maxlength="200"></label>
 <label>Telefon<input name="phone" type="tel" maxlength="40"></label>
 <label>Prosjektnavn<input name="title" maxlength="160" placeholder="Arrangement og sted"></label>
 <label>Mal<select name="template"><option value="">Event og messe · Thon-oppsett</option></select></label>
 <small id="createHint"></small><p role="alert"></p>
 <div class="project-tools"><button class="button dark" type="submit">Opprett utkast</button>${button('close','Avbryt')}</div>
 </form></dialog>`);
 const dialog=$('createOffer'),form=dialog.querySelector('form'),f=form.elements,warning=form.querySelector('p');
 let source;
 function options(){
  const project=f.type.value==='project';
  f.company.required=f.title.required=project;
  f.title.parentElement.hidden=!project;
  f.template.parentElement.hidden=!project||!!source;
  $('createHint').textContent=source?'Dupliserer lagret seksjonstekst, timepris og produkter. Kontroller tekstene for kundedata.':'Utkastet lagres under Henvendelser. Ingen e-post sendes.';
 }
 f.type.onchange=options;
 form.querySelector('[data-project]').onclick=()=>dialog.close();
 async function open(id){
  source=id;
  form.reset();
  f.type.disabled=!!id;
  f.template.length=1;
  warning.textContent='';
  options();
  dialog.showModal();
  if(!id)try{
   for(const t of (await api('/api/admin/project-templates')).templates)f.template.add(new Option(t.name,t.id));
  }catch(e){warning.textContent=e.message;}
 }
 $('newOffer').onclick=()=>open();
 form.onsubmit=async e=>{
  e.preventDefault();
  const submit=form.querySelector('[type=submit]');
  if(submit.disabled)return;
  submit.disabled=true;
  try{
   const data=Object.fromEntries(new FormData(form));
   const result=await api('/api/admin/enquiries',{...data,type:f.type.value,source,template:!source&&f.type.value==='project'?data.template:''});
   location.assign('/admin/enquiries.html?id='+encodeURIComponent(result.id));
  }catch(error){warning.textContent=error.message;submit.disabled=false;}
 };
 return open;
}
function section(id,s={}){
 return `<div class="project-section" data-image="${esc(s.image)}">
 <label>Overskrift<input maxlength="160" value="${esc(s.title)}"></label>
 <label>Tekst til kunden<textarea rows="3" maxlength="3000">${esc(s.body)}</textarea></label>
 <img alt="Prosjektbilde" ${s.image?'src="/api/admin/enquiries/'+esc(id)+'/images/'+esc(s.image)+'"':'hidden'}>
 <label>Bilde (valgfritt)<input type="file" accept="image/jpeg,image/png,image/webp"></label>
 <div class="project-tools"><label><input type="checkbox" ${s.hidden?'checked':''}> Skjul for kunden</label>
 ${button('up','Flytt opp')}${button('down','Flytt ned')}${button('clear','Fjern bilde')}${button('remove','Fjern del')}</div></div>`;
}
export function projectMarkup(r){
 if(!r.manualCustomer)return '';
 const p=r.project,c=r.manualCustomer;
 return `<section class="project-form"><strong>${[c.company,c.contact,c.phone].filter(Boolean).map(esc).join(' · ')}</strong>
 ${p?`<h2>Prosjekttilbud</h2>
 <label>Prosjektnavn<input id="projectTitle" maxlength="160" value="${esc(p.title)}"></label>
 <div class="project-grid"><label>Sted<input id="venue" maxlength="300" value="${esc(p.venue)}"></label><label>Areal / stand<input id="area" maxlength="160" value="${esc(p.area)}"></label></div>
 <details id="projectContent"><summary>Innhold og bilder i tilbudet</summary>
 <p>Tomme og skjulte deler utelates. Bruk inntil åtte bilder på maks 8 MB hver.</p>
 <div id="sections">${p.sections.map(s=>section(r.id,s)).join('')}</div>
 ${button('add','Legg til del')}</details>
 <div class="project-tools">${button('template','Lagre som mal')}${button('duplicate','Dupliser tilbud')}</div>`:''}</section>`;
}
const prices={hours:'Timer',rate:'Timepris',extras:'Andre kostnader',fixed:'Fast pakkepris (valgfritt)'};
export function calculationMarkup(r){
 const p=r.project;
 if(!p)return '';
 return `<section class="project-form"><h3>Intern kalkyle · ekskl. mva.</h3><p>Kunden ser kun pakkeprisen. Fast pakkepris overstyrer beregningen, inkludert transport og rabatt.</p>
 <div class="project-grid">${Object.entries(prices).map(([key,label])=>`<label>${label}<input type="number" min="0" step="0.01" id="calc-${key}" value="${esc(p[key])}"></label>`).join('')}</div>
 <strong id="calculation"></strong><label>Interne notater<textarea id="internalNotes" maxlength="2000">${esc(p.notes)}</textarea></label></section>`;
}
function extraRow(id,l={}){
 return `<div class="project-section" data-image="${esc(l.image)}">
 <strong>Uten lager · inkludert i pakkeprisen</strong>
 <div class="project-grid">
 <label>Varenavn<input class="extra-name" maxlength="160" value="${esc(l.name)}"></label>
 <label>Antall eller intervall<input class="extra-qty" maxlength="16" placeholder="12–14" value="${esc(l.quantity??1)}"></label>
 </div>
 <label>Beskrivelse til kunden (valgfritt)<input class="extra-info" maxlength="350" value="${esc(l.description)}"></label>
 <img alt="Varebilde" ${l.image?'src="/api/admin/enquiries/'+esc(id)+'/images/'+esc(l.image)+'"':'hidden'}>
 <label>Varebilde (valgfritt)<input type="file" accept="image/jpeg,image/png,image/webp"></label>
 <div class="project-tools">${button('clear','Fjern bilde')}${button('remove','Fjern vare uten lager')}</div>
 </div>`;
}
export function extraMarkup(r){
 if(!r.project)return '';
 return `<div id="extraProducts"><div class="project-form" id="extraRows">${(r.project.extraLines||[]).map(l=>extraRow(r.id,l)).join('')}</div>
 ${button('extra','Legg til vare uten lager')}</div>`;
}
function readExtras(){
 return [...$('extraRows').children].map(row=>({
  name:row.querySelector('.extra-name').value.trim(),quantity:row.querySelector('.extra-qty').value.trim(),
  image:row.dataset.image,description:row.querySelector('.extra-info').value.trim()
 }));
}
export function readProject(){
 const p={extraLines:readExtras(),title:$('projectTitle').value,venue:$('venue').value,area:$('area').value,notes:$('internalNotes').value,
  sections:[...$('sections').children].map(el=>({title:el.querySelector('input').value,body:el.querySelector('textarea').value,hidden:el.querySelector('[type=checkbox]').checked,image:el.dataset.image}))};
 for(const key of Object.keys(prices)){
  const value=$('calc-'+key).value;
  p[key]=key==='fixed'&&!value?null:Number(value);
 }
 return p;
}
export function bindProject(r,{openOffer,saveProject,api,reportError}){
 const root=$('projectTitle').closest('section'),list=$('sections');
 const url='/api/admin/enquiries/'+r.id+'/images';
 function changed(){root.dispatchEvent(new Event('input',{bubbles:true}));}
 function image(row,id){
  row.dataset.image=id;
  const img=row.querySelector('img');
  img.hidden=!id;
  if(id)img.src=url+'/'+id;
  else img.removeAttribute('src');
  changed();
 }
 if(r.status==='cancelled'){for(const b of document.querySelectorAll('#editor .project-form button,#extraProducts button'))b.disabled=true;return;}
 $('extraProducts').onclick=root.onclick=async e=>{
  const key=e.target.dataset.project;
  if(!key)return;
  const row=e.target.closest('.project-section');
  try{
   if(key==='extra'){
    const rows=$('extraRows');
    if(rows.children.length>=30)throw Error('Bruk inntil 30 varer uten lager.');
    rows.insertAdjacentHTML('beforeend',extraRow(r.id));
    rows.lastElementChild.querySelector('input').focus();
   }
   if(key==='add'){
    if(list.children.length>=24)throw Error('Bruk inntil 24 deler.');
    list.insertAdjacentHTML('beforeend',section(r.id));
    list.lastElementChild.querySelector('input').focus();
   }
   if(key==='remove'&&confirm('Fjerne fra tilbudet?'))row.remove();
   if(key==='clear')image(row,'');
   if(key==='up'&&row.previousElementSibling)list.insertBefore(row,row.previousElementSibling);
   if(key==='down'&&row.nextElementSibling)row.nextElementSibling.after(row);
   if(key==='duplicate'){await saveProject();return openOffer(r.id);}
   if(key==='template'){
    const name=prompt('Malnavn. Malen lagrer overskrifter, timepris og produktutvalg uten brødtekst, bilder eller kundeopplysninger.');
    if(!name)return;
    await saveProject();
    await api('/api/admin/project-templates',{id:r.id,name});
    $('status').textContent='Malen er lagret.';
    return;
   }
   changed();
  }catch(error){reportError(error.message);}
 };
 $('extraRows').onchange=list.onchange=async e=>{
  const file=e.target.files?.[0];
  if(!file)return;
  const row=e.target.closest('.project-section');
  e.target.disabled=true;
  row.querySelector('label').insertAdjacentHTML('beforeend','<small role="status">Laster opp …</small>');
  try{
   if(file.size>8*1024*1024)throw Error('Velg et bilde på maks 8 MB.');
   const response=await fetch(url,{method:'POST',body:file}),data=await response.json();
   if(!response.ok)throw Error(data.error||'Opplastingen feilet.');
   if(!row.isConnected)throw Error('Åpne delen og last opp bildet igjen.');
   image(row,data.id);
  }catch(error){reportError(error.message);}
  finally{row.querySelector('small')?.remove();e.target.value='';e.target.disabled=false;changed();}
 };
}
