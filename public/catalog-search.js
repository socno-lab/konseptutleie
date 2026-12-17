const searchAliases = new Map(Object.entries({
  chair:'stol', chairs:'stol', 'dining chair':'spisestol', 'lounge chair':'loungestol',
  'bar stool':'barstol','bar stools':'barstol', armchair:'lenestol', tables:'bord',table:'bord',
  'coffee table':'sofabord','side table':'sidebord','dining table':'spisebord','cocktail table':'ståbord',
  'bar table':'ståbord',rug:'teppe',rugs:'teppe',plant:'plante',plants:'plante',lamp:'lampe',lighting:'belysning',
  sofas:'sofa', 'modular sofa':'modulsofa', 'outdoor sofa':'utesofa',shelf:'hylle',shelving:'hyller',
  black:'sort',white:'hvit',green:'grønn',brown:'brun',oak:'eik',pouffe:'puff',stool:'krakk'
}));
export function catalogQuery(value) {
 const term=value.trim().toLowerCase();
 return searchAliases.get(term) || term;
}
import {productSubcategory} from './catalog-subcategories.js?v=fest20261114';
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
const outdoorTypes=new Map([['stol','Utestoler'],['utestol','Utestoler'],['bord','Utebord'],['utebord','Utebord']]);
function isOutdoorMatch(p,term){
 if(p.category!=='Utemøbler'||!outdoorTypes.has(term))return false;
 // Avoid interpreting the letters “table” in Norwegian “stablebar” as a table.
 const candidate=!p.subcategory&&/stablebar/i.test(p.name)?{...p,name:p.name.replace(/stablebar/gi,'')}:p;
 return productSubcategory(candidate,'Utemøbler')===outdoorTypes.get(term);
}
export function furnitureMatch(p,term){
 if(outdoorTypes.has(term))return isOutdoorMatch(p,term);
 return term==='sofa'?!!sofaType(p):term==='utesofa'&&sofaType(p)==='outdoor';
}
export function rankMatches(items,query){
 const term=query.trim().toLocaleLowerCase('nb');
 if(!term)return items;
 function score(item){
  const p=item.product||item;
  const name=(p.name||'').toLocaleLowerCase('nb');
  const category=(p.category||'').toLocaleLowerCase('nb');
  if(outdoorTypes.has(term)){
   const outdoor=isOutdoorMatch(p,term);
   if(term.startsWith('ute'))return outdoor?0:4;
   if(outdoor)return 2;
   if(term==='stol'&&category==='stoler'&&(p.subcategory==='Puffer'||/puff|pouf|ottoman/.test(name)))return 3;
   if(category===(term==='stol'?'stoler':'bord'))return name===term?0:1;
   return 4;
  }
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
