import {mediaUsage} from './images.mjs';

const extensions = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'};
export const genericImageName = name => /^(?:codex-clipboard|skjermbilde|produktbilde[-_]|media[-_]|ell_\d|(?:img|image|photo|bilde)[-_.\s\d])|^[a-f\d]{16,}\.(?:png|jpe?g|webp|avif)$/i.test(name || '');
export function imageFilename(label, mime) {
  const extension = extensions[mime];
  if (!extension) return '';
  const stem = String(label || '').toLowerCase().replace(/æ/g,'ae').replace(/ø/g,'o').replace(/å/g,'a')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,150).replace(/-+$/,'');
  return stem ? stem+'.'+extension : '';
}
export function mediaFilenamePlan(images, products, settings, unavailable = new Set()) {
  const custom = new Map((settings?.imageNames || []).map(row => [row.url,row.name]));
  const occupied = new Set(images.map(row => row.name.toLowerCase()));
  const entries=[];
  for (const image of [...images].sort((a,b) => a.id.localeCompare(b.id))) {
    if (!/^\/media\/[a-f0-9]{32}$/.test(image.url) || unavailable.has(image.url) || !genericImageName(image.name)) continue;
    const uses = mediaUsage(image,products,settings).filter(p=>!p.deletedAt && products.some(product=>product.id===p.id));
    const label=uses[0]?.name || custom.get(image.url);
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
