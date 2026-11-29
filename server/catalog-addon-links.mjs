import {oakTableId} from './oak-table-migration.mjs';

const oakDecor = 'obj_61e16585c22246b7b4c9efab0447e07e';
const treeGifts = 'obj_4e50b18b0bc24c2baacd16253b4181c9';
const links = new Map([
 [oakTableId, oakDecor],
 ['obj_3aaf7f39d05041b5a68f0f51bb66f705', treeGifts],
 ['obj_f3e152bb768e4178a82fd39136efc0ae', treeGifts],
 ['obj_8278a918ddb64adf9f521db17a55fe88', treeGifts],
]);

export function linkCatalogAddons(products, updatedAt = new Date().toISOString()) {
 const available = p => p.active && !p.deletedAt && p.rentalEnabled !== false;
 const addons = new Set(products.filter(p => p.addonOnly && available(p)).map(p => p.id));
 return products.map(parent => {
  const id = links.get(parent.id);
  if (!addons.has(id) || !available(parent) || parent.relatedAddOns?.includes(id)) return parent;
  return {...parent, relatedAddOns: [...(parent.relatedAddOns || []), id], updatedAt};
 });
}
