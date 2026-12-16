import {suggestedAlt} from './product-image-descriptions.js';

// Use only product fields. An upload's original filename may contain a shop,
// campaign text or personal data, and is never a source for the alt text.
const retailers=/(^|[^\p{L}\p{N}])(?:(?:fra|hos|by)\s+)?(?:bohus|skeidar|møbelringen|mobelringen|ikea|jysk|kid(?:\s+interiør)?|ellos(?:\s+home)?|h&m(?:\s+home)?|zara\s+home|westwing|søstrene\s+grene|europris|rusta|princess|home\s*&\s*cottage|fagmøbler|trademax|chilli|nordic\s+nest|royaldesign|finn)(?:\.no|\.com)?(?![\p{L}\p{N}])/giu;
function clean(value){
 return String(value||'').replace(retailers,'$1').replace(/\(\s*\)/g,'').replace(/\s+/g,' ')
  .replace(/^[\s,|/:–—·-]+|[\s,|/:–—·-]+$/g,'').replace(/\s+,/g,',');
}
// A retailer can also be the actual label. Only restore these names when
// the product's brand field identifies them, never from the file or shop.
const ownLabels=new Set(['ikea','jysk','kid','kid interiør','ellos home','h&m home','zara home','westwing','søstrene grene']);
const key=value=>value.toLowerCase().normalize('NFKD').replace(/\p{Mark}/gu,'')
 .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function photoSubject(product){
 const name=clean(product.name);
 if(!name)return '';
 const raw=(product.brand||'').trim().replace(/\s+/g,' ');
 const brand=ownLabels.has(raw.toLowerCase())?raw:clean(raw);
 if(!brand||(' '+key(name)+' ').includes(' '+key(brand)+' '))return name;
 return brand+' '+name;
}
export function automaticPhotoText(product,url){
 const name=photoSubject(product);
 if(!name)return '';
 const draft={...product,name,brand:'',variantLabel:clean(product.variantLabel)};
 const text=suggestedAlt(draft,url);
 return text.length<=300?text:name.slice(0,300).trim();
}
export function photoFilenameLabel(product){
 const name=photoSubject(product),variant=clean(product.variantLabel);
 if(!name)return '';
 return variant&&!name.toLowerCase().includes(variant.toLowerCase())?name+' '+variant:name;
}

const extensions = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'};
export function imageFilename(label, mime) {
  const extension = extensions[mime];
  if (!extension) return '';
  const stem = String(label || '').toLowerCase().replace(/æ/g,'ae').replace(/ø/g,'o').replace(/å/g,'a')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,150).replace(/-+$/,'');
  return stem ? stem+'.'+extension : '';
}

export function uploadPhotoName(product,mime,occupied){
 const base=imageFilename(photoFilenameLabel(product),mime);
 if(!base)return '';
 let name=base,index=2;
 while(occupied.has(name))name=base.replace(/\.[^.]+$/,`-${index++}$&`);
 occupied.add(name);
 return name;
}
