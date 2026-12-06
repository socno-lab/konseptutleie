import {productPageUrl} from '../product-page-model.js?v=kurvlenke20261206';
import {salesEnabled} from '../sales-model.js?v=fest20261114';

export function productPreview(product, products) {
 if (!product?.active || product.deletedAt) return null;

 if (product.addonOnly) {
  if (product.rentalEnabled === false) return null;
  const publicParent = parent => parent.active && !parent.deletedAt && !parent.addonOnly && parent.rentalEnabled !== false;
  const offersAddon = parent => publicParent(parent) && parent.relatedAddOns?.includes(product.id);
  const parent = products.find(p => p.id === product.requiredProductId && offersAddon(p))
   || products.find(offersAddon);
  if (parent) return {url: productPageUrl(parent.id), label: 'Se tilvalget på nettsiden ↗'};

  const bundle = products.find(p => publicParent(p) && p.isPackage && p.components?.some(c => c.id === product.id));
  return bundle ? {url: productPageUrl(bundle.id), label: 'Se pakken på nettsiden ↗'} : null;
 }

 if (product.rentalEnabled !== false) return {url: productPageUrl(product.id), label: 'Se på nettsiden ↗'};
 if (salesEnabled(product)) return {url: productPageUrl(product.id, 'buy'), label: 'Se på nettsiden ↗'};
 return null;
}
