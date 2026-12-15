export function mountFilenameReview({api,reload}) {
  const el=id=>document.getElementById(id),dialog=el('filenameDialog');
  let rows=[],saving=false;
  const selected=()=>rows.filter(row=>row.checked);
  function count(){el('filenameCount').textContent=rows.length+' filnavn kan forbedres · '+selected().length+' valgt';el('filenameSave').disabled=saving||!selected().length;}
  function render(){
    el('filenameRows').replaceChildren();
    for(const row of rows){
      const card=document.createElement('div'),choice=document.createElement('label'),check=document.createElement('input'),old=document.createElement('p'),next=document.createElement('p');
      check.type='checkbox';check.checked=row.checked;check.onchange=()=>{row.checked=check.checked;count();};
      choice.append(check,' '+row.product);old.textContent='Fra: '+row.previousName;next.textContent='Til: '+row.name;
      card.append(choice,old,next);el('filenameRows').append(card);
    }
    count();
  }
  el('reviewFilenames').onclick=async()=>{
    el('filenameStatus').textContent='Henter forslag …';rows=[];render();dialog.showModal();
    try{rows=(await api('/api/admin/media/filenames')).entries.map(row=>({...row,checked:false}));render();el('filenameStatus').textContent=rows.length?'Se gjennom forslagene og velg filene som skal endres.':'Ingen generiske filnavn med kjent produkt eller visningsnavn.';}catch(error){el('filenameStatus').textContent=error.message;}
  };
  el('filenameSelect').onclick=()=>{rows.forEach(row=>{row.checked=true;});render();};
  el('filenameClear').onclick=()=>{rows.forEach(row=>{row.checked=false;});render();};
  el('filenameClose').onclick=()=>dialog.close();
  dialog.addEventListener('cancel',event=>{if(saving)event.preventDefault();});
  el('filenameSave').onclick=async()=>{
    if(saving||!selected().length)return;
    const entries=selected().map(({id,previousName,name})=>({id,previousName,name}));saving=true;dialog.querySelectorAll('button,input').forEach(control=>control.disabled=true);
    try{const result=await api('/api/admin/media/filenames',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({entries})});rows=rows.filter(row=>!row.checked);await reload();render();el('filenameStatus').textContent=result.renamed+' filnavn er endret. Bildelenkene og produktkoblingene er beholdt.';}
    catch(error){el('filenameStatus').textContent=error.message;}
    finally{saving=false;dialog.querySelectorAll('button,input').forEach(control=>control.disabled=false);count();}
  };
}
