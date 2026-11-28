import {productPageUrl} from '../product-page-model.js?v=launch20261024';
import {salesEnabled} from '../sales-model.js?v=fest20261114';

export function productPreview(product, products) {
 if (!product?.active || product.deletedAt) return null;

 if (product.addonOnly) {
  if (product.rentalEnabled === false) return null;
  const offersAddon = parent => parent.active && !parent.deletedAt && !parent.addonOnly
   && parent.rentalEnabled !== false && parent.relatedAddOns?.includes(product.id);
  const parent = products.find(p => p.id === product.requiredProductId && offersAddon(p))
   || products.find(offersAddon);
  return parent ? {url: productPageUrl(parent.id), label: 'Se tilvalget på nettsiden ↗'} : null;
 }

 if (product.rentalEnabled !== false) return {url: productPageUrl(product.id), label: 'Se på nettsiden ↗'};
 if (salesEnabled(product)) return {url: productPageUrl(product.id, 'buy'), label: 'Se på nettsiden ↗'};
 return null;
}
