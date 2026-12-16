import {readFileSync} from 'node:fs';

// Keep each sheet at its original position so that later mobile/desktop
// overrides still win. Read only the approved local files, once at startup.
const sheets=new Map(['catalog-usage','catalog-quick','header-tools','catalog-refinements','rental-status','price-display'].map(name=>{
 const css=readFileSync(new URL('../public/'+name+'.css',import.meta.url),'utf8');
 return [name,'<style id="catalog-'+name+'-style">'+css+'</style>'];
}));

export function inlineCatalogStyles(html){
 return html.replace(/<link rel="stylesheet" href="\/([\w-]+)\.css(?:\?[^"]*)?">/g,(link,name)=>sheets.get(name)??link);
}
