const standardRentalPurposes = ['boligsalg', 'messe', 'bedrift', 'fest'];

export function physicalRentalProduct(p){
 return !p.deletedAt&&!p.isPackage&&p.offeringType!=='service'&&!p.isService&&!p.isExample&&!p.addonOnly&&!p.wallGroup&&p.rentalEnabled!==false;
}

export function applyNewRentalPurposes(product, previous) {
 if (previous && previous.rentalEnabled !== false) return product;
 if (!physicalRentalProduct(product) || product.purposesExplicit || product.purposes?.length) return product;
 return {...product, purposesExplicit: true, purposes: [...standardRentalPurposes]};
}
