export function mobileCategoryCaption(filter,label){
 return ['Alle','Enkeltprodukter'].includes(filter)?label.replace(/^(?:Alle|Enkeltprodukter)(?=\s|$)/,'Velg kategori'):label;
}
