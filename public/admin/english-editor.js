import {dictionary} from '../en/dictionary.js?v=attachmentprivacy1';
import {currentEnglish} from '../english-fields.js';
import {normalizeCopy} from '../english-records.js';

const el=(tag,cls='',text='')=>{const node=document.createElement(tag);node.className=cls;node.textContent=text;return node;};
function button(text,action,primary=false){
 const b=el('button',primary?'en-primary':'',text);b.type='button';b.onclick=action;return b;
}
export function changedCopy(rows,previous,records={}){
 const prior=new Map(previous.map(r=>[r.key,r.source]));
 return rows.filter(r=>prior.get(r.key)!==r.source&&records[r.key]?.source!==r.source);
}
export function englishChanges(rows,old={},next={}){
 const labels=new Map(rows.map(r=>[r.key,r.label]));
 return Object.entries(next).filter(([key,v])=>old[key]?.text!==v.text||old[key]?.source!==v.source).map(([key,v])=>({label:'Engelsk · '+(labels.get(key)||key),from:old[key]?.text||'—',to:v.text}));
}
const savedPhrase=text=>Object.hasOwn(dictionary,text)?dictionary[text]:null;
async function suggest(lines,signal){
 const map=new Map();
 const missing=[];
 for(const s of new Set(lines)){
  const exact=savedPhrase(s);
  if(exact||!/[a-zæøå]/i.test(s))map.set(s,exact||s);
  else missing.push(s);
 }
 while(missing.length){
  const batch=[];let size=0;
  while(missing.length&&batch.length<12&&size+missing[0].length<=6000){
   const value=missing.shift();size+=value.length;batch.push(value);
  }
  if(!batch.length)throw Error('Del teksten i kortere avsnitt.');
  const response=await fetch('/api/admin/translate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({texts:batch}),signal,cache:'no-store'});
  if(!response.ok)throw Error('Kunne ikke hente forslag.');
  const {translations}=await response.json();
  batch.forEach((s,i)=>map.set(s,translations[i]));
 }
 return map;
}
export async function reviewEnglish({rows,all=rows,records={},title,accept='Bruk i utkast',image,storeSuggestions=false}){
 const current=currentEnglish(all,records);
 if(!rows.length)return current;
 const dialog=el('dialog','en-editor'),head=el('div','en-head'),body=el('div','en-body'),foot=el('div','en-foot');
 const status=el('p','en-status'),header=el('h2','',title);
 dialog.setAttribute('aria-label',title);status.setAttribute('role','status');
 head.append(header,button('Lukk',finish));
 const lead=el('p','en-lead','Kontroller navn, mål og faguttrykk. Du kan skrive direkte i de engelske feltene.');
 body.append(lead);
 if(image){
  const photo=el('img','en-photo');photo.alt='Produktbilde';photo.src=image;body.prepend(photo);
 }
 const controls=[];
 let busy=false,preview=false,result=null;
 const abort=new AbortController();
 const toggle=button('Forhåndsvis',()=>{
  preview=!preview;dialog.classList.toggle('en-preview',preview);
  toggle.textContent=preview?'Rediger':'Forhåndsvis';
  for(const c of controls)c.output.textContent=c.input.value||'Engelsk mangler';
  body.scrollTop=0;
 });
 const apply=button(accept,()=>{
  const invalid=controls.find(c=>!valid(c));
  if(invalid){invalid.input.focus();return;}
  for(const {key,source,input} of controls){
   const text=normalizeCopy(input.value);
   if(current[key]?.text===text||!current[key]&&savedPhrase(source)===text&&!storeSuggestions)continue;
   current[key]={source,text};
  }
  result=current;finish();
 },true);
 const retry=button('Prøv igjen',()=>generate(controls.filter(c=>!valid(c))));
 const valid=c=>!!c.input.value.trim()&&!/[<>\x00-\x08\x0b-\x1f]/.test(c.input.value)&&c.input.value.length<=6000&&c.input.value.trim().split('\n').length===c.source.split('\n').length;
 function update(){
  const count=controls.filter(c=>!valid(c)).length;
  apply.disabled=busy||count>0;toggle.disabled=busy;
  retry.hidden=busy||!count||preview;
  status.textContent=busy?'Lager engelske forslag …':count?count+' felt mangler engelsk eller har feil format.':'Alle felt er fylt ut.';
  for(const c of controls){
   c.input.setAttribute('aria-invalid',String(!busy&&!valid(c)));
   c.hint.textContent=busy&&!c.input.value?'':!valid(c)?(c.input.value?'Bruk ren tekst og samme antall linjer.':'Engelsk mangler'):c.input.value.trim()===c.source?'Lik norsk tekst · sjekk at dette stemmer':c.note;
   c.again.disabled=busy;
  }
 }
 async function generate(list,force=false){
  busy=true;update();
  const originals=list.map(c=>c.input.value);
  try{
   const translations=await suggest(list.flatMap(c=>c.source.split('\n').map(s=>s.trim())).filter(Boolean),abort.signal);
   list.forEach((c,i)=>{
    if(c.input.value!==originals[i]||c.touched&&!force&&c.input.value)return;
    const lines=c.source.split('\n').map(s=>s.trim()?translations.get(s.trim()):'');
    if(lines.every((line,j)=>line||!c.source.split('\n')[j].trim())){
     c.input.value=lines.join('\n');c.note='Automatisk forslag';
    }
   });
  }catch{if(!abort.signal.aborted)lead.textContent='Oversettelse er utilgjengelig. Prøv igjen eller fyll inn engelsk selv. Ingenting er lagret.';}
  finally{busy=false;update();}
 }
 for(const {key,source,label} of rows){
  const row=el('section','en-row'),left=el('div'),right=el('div'),input=el('textarea'),hint=el('small'),output=el('p','en-output');
  const existing=current[key]?.text||savedPhrase(source);
  const c={key,source,input,hint,output,note:current[key]?'Lagret i utkast eller på nettsiden':existing?'Fra ordlisten':''};
  input.lang='en';output.lang='en';input.maxLength=6000;input.rows=Math.min(10,Math.max(2,Math.ceil(source.length/43)+1));
  input.setAttribute('aria-label','Engelsk · '+label);input.dataset.englishKey=key;
  input.value=existing||'';
  input.oninput=()=>{c.note='Redigert';c.touched=true;update();};
  c.again=button('Hent forslag på nytt',()=>generate([c],true));
  left.append(el('small','','Norsk'),el('p','',source));right.append(el('small','','English'),input,output,hint,c.again);
  row.append(el('h3','',label),left,right);body.append(row);controls.push(c);
 }
 foot.append(status,retry,toggle,apply);dialog.append(head,body,foot);
 let complete;
 const closed=new Promise(resolve=>{complete=resolve;});
 function finish(){
  abort.abort();dialog.close();dialog.remove();complete(result);
 }
 dialog.oncancel=event=>{event.preventDefault();finish();};
 document.body.append(dialog);dialog.showModal();
 const need=controls.filter(c=>!c.input.value);
 if(need.length)generate(need);else update();
 return closed;
}
