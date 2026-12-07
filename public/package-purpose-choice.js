import {matchesPurpose,purposes} from './rental-purpose-model.js?v=produktvalg2';

export function packagePurposeChoice(category,current,products,isPackageCard){
 if(category!=='Pakker'||current==='alle')return null;
 const available=purposes.filter(({id})=>id!=='alle'&&id!=='boligsalg'&&products.some(p=>
  p.active!==false&&!p.deletedAt&&p.rentalEnabled!==false&&!p.addonOnly&&!p.moduleSeries&&
  isPackageCard(p,id)&&matchesPurpose(p,id)
 )).map(p=>p.id);
 if(available.includes(current)||!available.length)return null;
 const label=purposes.find(p=>p.id===current)?.label.toLocaleLowerCase('nb-NO');
 return {available,hint:'Vi har ingen ferdige pakker for '+label+'. Velg et annet formål for å se tilgjengelige pakker og tjenester.'};
}
