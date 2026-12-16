import {productPhotoUrls} from '../public/product-image-descriptions.js';
export {imageFilename} from '../public/automatic-product-photo.js';
import {photoFilenameLabel,imageFilename} from '../public/automatic-product-photo.js';
import {mediaUsage} from './images.mjs';

export const genericImageName = name => /^(?:codex-clipboard|skjermbilde|produktbilde[-_]|media[-_]|ell_\d|(?:img|image|photo|bilde)[-_.\s\d])|^[a-f\d]{16,}\.(?:png|jpe?g|webp|avif)$/i.test(name || '');
export function mediaFilenamePlan(images, products, settings, unavailable = new Set()) {
  const custom = new Map((settings?.imageNames || []).map(row => [row.url,row.name]));
  const occupied = new Set(images.map(row => row.name.toLowerCase()));
  const entries=[];
  for (const image of [...images].sort((a,b) => a.id.localeCompare(b.id))) {
    if (!/^\/media\/[a-f0-9]{32}$/.test(image.url) || unavailable.has(image.url) || !genericImageName(image.name)) continue;
    const uses = mediaUsage(image,products,settings).filter(p=>!p.deletedAt && products.some(product=>product.id===p.id));
    const product=uses.length&&products.find(p=>p.id===uses[0].id);
    const label=product?photoFilenameLabel(product):custom.get(image.url);
    if (!label || genericImageName(label)) continue;
    const base=imageFilename(label,image.mime);
    if (!base) continue;
    let name=base,index=2;
    while (occupied.has(name.toLowerCase())) name=base.replace(/\.[^.]+$/,`-${index++}$&`);
    occupied.add(name.toLowerCase());
    entries.push({id:image.id,url:image.url,previousName:image.name,name,product:label});
  }
  return entries;
}
export function validateFilenameSelection(input, plan) {
  if (!Array.isArray(input) || !input.length || input.length>2000) throw Object.assign(Error('Velg mellom 1 og 2000 bilder.'),{status:400});
  const available=new Map(plan.map(row=>[row.id,row]));
  const seen=new Set();
  return input.map(row=>{
    const next=available.get(row?.id);
    if (!next || seen.has(row.id) || next.previousName!==row.previousName || next.name!==row.name)
      throw Object.assign(Error('Bildene eller produktnavnene er endret. Last inn filnavnforslagene på nytt.'),{status:409});
    seen.add(row.id);return next;
  });
}

// Assign a file name only on the first product association. Old offers and
// thumbnails retain their immutable /media/ URL, even if the product changes.
export function firstPhotoNames(products,previous){
 const used=new Set(previous.flatMap(p=>[...productPhotoUrls(p),p.builderImage,p.wallCover]));
 const pending=new Map();
 for(const p of products){
  if(p.deletedAt)continue;
  const label=photoFilenameLabel(p);
  if(!label)continue;
  for(const url of productPhotoUrls(p)){
   if(!/^\/media\/[a-f0-9]{32}$/.test(url)||used.has(url))continue;
   pending.set(url,label);
   used.add(url);
  }
 }
 return pending;
}

export async function saveFirstPhotoNames(connection,products,previous){
 const pending=firstPhotoNames(products,previous);
 if(!pending.size)return;
 const [[row]]=await connection.execute('SELECT body FROM ku_site_settings WHERE id=1');
 const settings=JSON.parse(row.body);
 const [files]=await connection.execute('SELECT id,name,mime FROM ku_media');
 const byId=new Map(files.map(file=>[file.id,file]));
 const occupied=new Set(files.map(file=>file.name.toLowerCase()));
 for(const [url,label] of pending){
  const file=byId.get(url.slice(7));
  if(!file||mediaUsage({url},[],settings).length||settings.imageNames?.some(entry=>entry.url===url))continue;
  const base=imageFilename(label,file.mime);
  if(!base)continue;
  let name=base,index=2;
  while(name!==file.name&&occupied.has(name))name=base.replace(/\.[^.]+$/,`-${index++}$&`);
  occupied.add(name);
  if(name!==file.name)await connection.execute('UPDATE ku_media SET name=? WHERE id=? AND name=?',[name,file.id,file.name]);
 }
}
