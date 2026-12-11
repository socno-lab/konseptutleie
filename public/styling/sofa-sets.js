// These fixed rental products are booked as one sofa and handled as separate modules.
const ends=['left','right'];
const fixedSets=new Map([
  ['obj_ad924a25666544b685fc595b19264d85',ends],
  ['obj_c117be97954541c994dee4b8c841dcce',['left','mid','right']]
]);

export const fixedSofaParts=id=>fixedSets.get(id);
export const moduleNames={left:'Venstre endemodul',mid:'Midtmodul',right:'Høyre endemodul'};

export function completeSofas(product,count){
  return count('whole')+Math.min(...(fixedSofaParts(product)||ends).map(count));
}

export function completeUnits(product,units){
  const counts=new Map();
  for(const unit of units){
    const role=unit.side||'whole';
    counts.set(role,(counts.get(role)||0)+1);
  }
  return completeSofas(product,role=>counts.get(role)||0);
}
