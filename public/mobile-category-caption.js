// These aliases are for the compact rental picker only. The catalogue filter stays unchanged.
export function mobileCategoryKey(filter,purpose){
 return purpose==='boligsalg'&&filter==='Enkeltprodukter'?'Alle':filter;
}
export function mobileCategoryCaption(filter,label,purpose){
 const all=mobileCategoryKey(filter,purpose)==='Alle';
 return {visible:all?'Velg kategori':label,accessible:all?'Velg kategori':'Velg kategori: '+label};
}
