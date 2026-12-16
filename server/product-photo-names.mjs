import {photoFilenameLabel,imageFilename} from '../public/automatic-product-photo.js';
import {productPhotoUrls} from '../public/product-image-descriptions.js';

function sharedLabel(items){
 const first=items[0],names=items.map(photoFilenameLabel);
 if(names.every(n=>n===names[0]))return names[0];
 if(first.moduleSeries&&items.every(p=>p.moduleSeries===first.moduleSeries))return first.moduleSeries+' modulsofa';
 if(items.every(p=>p.name.startsWith('Bildevegg')))return 'Bildevegg illustrasjon';
 if(items.some(p=>p.name.includes('ILSKOV'))&&items.every(p=>p.name.includes('seng')))return items.some(p=>/dobbel/i.test(p.name))?'ILSKOV dobbeltseng':'ILSKOV enkeltseng';
 if(first.name.startsWith('Stylist til borddekking'))return names[0];
 if(items.slice(1).every(p=>p.isService||p.isPackage)&&!first.isService)return names[0];
 if(items.every(p=>p.name.startsWith('Jakobsdals '))) {
  const models=[...new Set(items.map(p=>p.name.split(' ')[1]))];
  if(models.length>1)return 'Jakobsdals '+models.join(' og ')+' miljø';
 }
 if(items.every(p=>/Forma Dining Chair/.test(p.name)))return 'Hübsch Forma Dining Chair';
 if(items.every(p=>/Långön/.test(p.name)))return 'VIND Långön spisestol mørk brun';
 const words=names[0].split(' ');
 while(words.length&&!names.every(n=>n.startsWith(words.join(' '))))words.pop();
 return words.join(' ').replace(/\s*\d+\s*×$/,'').replace(/[–, -]+$/,'')||names[0];
}

// One physical file may illustrate several colors or sizes. Do not give
// the shared file one variant's dimensions. Each product keeps its own alt.
export function catalogPhotoLabels(products){
 const uses=new Map();
 for(const p of products){
  if(p.deletedAt)continue;
  for(const url of productPhotoUrls(p)){
   if(!uses.has(url))uses.set(url,[]);
   uses.get(url).push(p);
  }
 }
 const labels=new Map();
 for(const [url,items] of uses){
  let label=items.length===1?photoFilenameLabel(items[0]):sharedLabel(items);
  if(url==='/assets/sofa-tekstilpakke-eksempel.png')label='Tekstilpakke til lys beige modulsofa';
  if(url.startsWith('/assets/beige-sofa-'))label='Lys beige modulsofa '+(url.includes('-tre-')?'tre':'to')+' moduler';
  const detail=url.startsWith('/assets/')&&url.match(/-(front|bak|side|detalj|miljo|sammenlagt|vinkel)\./)?.[1];
  if(detail)label+=' '+detail;
  if(label)labels.set(url,label);
 }
 return labels;
}

export function productFilenamePlan(images,products,unavailable=new Set()){
 const labels=catalogPhotoLabels(products);
 const targets=new Map(images.filter(m=>labels.has(m.url)&&!unavailable.has(m.url)).map(m=>[m.url,m]));
 const occupied=new Set(images.filter(m=>!targets.has(m.url)).map(m=>m.name.toLowerCase()));
 const result=[];
 for(const [url,label] of labels){
  const m=targets.get(url);
  if(!m)continue;
  const base=imageFilename(label,m.mime);
  if(!base)continue;
  let name=base,index=2;
  while(occupied.has(name))name=base.replace(/\.[^.]+$/,`-${index++}$&`);
  occupied.add(name);
  if(m.name!==name)result.push({id:m.id,url,previousName:m.name,name,product:label});
 }
 return result;
}
