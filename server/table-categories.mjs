const outdoor=new Set(['obj_venture_order_2113_222','obj_venture_order_2113_555']);
const side=new Set(['obj_fc9e2ecde7a7433b8894d293aa3e90ef','obj_f56b19236e944312b455cd5300b6829e']);
export function updateTableCategories(products,settings){
 const label=settings.categories?.find(c=>c.id==='Bord')?.subcategories?.find(s=>s.id==='Sidebord');
 if(label?.label==='Sidebord')label.label='Sidebord og småbord';
 return products.map(p=>{
  if(p.category!=='Bord'||p.subcategory!=='Sofabord')return p;
  if(outdoor.has(p.id))return {...p,category:'Utemøbler',subcategory:'Utebord'};
  if(side.has(p.id))return {...p,subcategory:'Sidebord'};
  return p;
 });
}
