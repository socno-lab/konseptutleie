import {homeSeasonContent as renderSeason} from './home-sections.js?v=framed20261218';
import {seasonCopy} from './content-layout.js';
const texts=new Map(Object.entries(seasonCopy).map(([key,value])=>[value,key]));
export function homeSeasonContent(products,home,month){
 const markup=renderSeason(products,home,month);
 if(!home.layout?.copy)return markup;
 return markup.replace(/>([^<>]+)</g,(match,text)=>{
  const key=texts.get(text.trim()),value=key&&home.layout.copy['season_'+key];
  return value?match.replace(text.trim(),()=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')):match;
 });
}
