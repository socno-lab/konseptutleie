// Use the same live summary for the initial and interactive product views.
export function placeSelectedPrice(summary, tariffs, restore) {
 if(!summary || !tariffs || !restore) return;
 if(summary.querySelector('.rental-period-price') && tariffs.querySelector('.rate-grid')){
  if(tariffs.previousElementSibling!==summary) tariffs.before(summary);
 }else if(tariffs.previousElementSibling===summary){
  restore.before(summary);
 }
}
