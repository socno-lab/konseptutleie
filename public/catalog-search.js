// Outdoor module families often carry only the series name, e.g. Copacabana.
export function sofaType(p){
 const name=(p.title||p.name||'').toLocaleLowerCase('nb');
 const category=(p.category||'').toLocaleLowerCase('nb');
 if(category==='sofaer')return 'indoor';
 if(category==='utemøbler' || category==='utemobler'){
  if(p.moduleSeries||p.kind==='module'||/sofa(?!bord)/.test(name))return 'outdoor';
 }
 return '';
}
export function sofaMatch(p,term){
 return term==='sofa'?!!sofaType(p):term==='utesofa'&&sofaType(p)==='outdoor';
}
export function rankMatches(items,query){
 const term=query.trim().toLocaleLowerCase('nb');
 if(!term)return items;
 function score(item){
  const p=item.product||item;
  const name=(p.name||'').toLocaleLowerCase('nb');
  const category=(p.category||'').toLocaleLowerCase('nb');
  // Keep poufs in the chair category, after chairs and before incidental mentions.
  if(term==='stol'&&/(?:puff(?:er|en)?|pouffe?s?)\b/u.test(name))return 3.5;
  if(term==='sofa'||term==='utesofa'){
   const type=sofaType(p);
   if(type&&name===term)return -1;
   if(type)return type===(term==='sofa'?'indoor':'outdoor')?0:1;
   if(name.includes('sofabord'))return 2;
   return 4;
  }
  if(name===term)return 0;
  if(category===term||category===term+'er'||category===term+'r')return 1;
  if(name.split(/[^\p{L}\p{N}]+/u).includes(term))return 2;
  if(name.includes(term)||p.moduleSeries?.toLocaleLowerCase('nb').includes(term))return 3;
  return 4;
 }
 return items.map(item=>({item,rank:score(item)})).sort((a,b)=>a.rank-b.rank).map(row=>row.item);
}
