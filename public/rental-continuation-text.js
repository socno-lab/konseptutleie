// Use the same scoped component rates as ratePlan. Copy only, no price calculation.
export function rentalContinuationText(product, products = []) {
  const full = 'Etter 30 dager: halv pris på videre leie.';
  if (!product.isPackage || product.rentalPricingMode !== 'components')
    return product.stylingContinuation ? full : '';
  const included = (product.components || []).filter(c => c.quantity > 0)
    .map(c => products.find(p => p.id === c.id));
  if (!included.length || included.some(p => !p) || !included.some(p => p.stylingContinuation)) return '';
  const ordinary = included.filter(p => !p.stylingContinuation);
  if (!ordinary.length) return full;
  if (ordinary.every(p => /^Full sengeoppredning/i.test(p.name)) &&
      included.filter(p => p.stylingContinuation).every(p => /seng/i.test(p.name)))
    return 'Fra dag 31 er det halv pris på sengeleien. Oppredningen har ordinær pris.';
  if (ordinary.some(p => /^Tekstilpakke/i.test(p.name)) && ordinary.some(p => /^Dekorpakke/i.test(p.name)) &&
      ordinary.every(p => /^(Tekstilpakke|Dekorpakke)/i.test(p.name)))
    return 'Fra dag 31 er det halv pris på videre leie, unntatt tekstilpakken og dekorpakken.';
  return 'Fra dag 31 er det halv pris på deler av pakken. Øvrig innhold har ordinær pris.';
}
