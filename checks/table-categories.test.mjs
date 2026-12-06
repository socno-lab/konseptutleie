import test from 'node:test';
import assert from 'node:assert/strict';
import {updateTableCategories} from '../server/table-categories.mjs';
import {defaultSettings} from '../public/site-settings.js';
test('table update preserves the filter key, unrelated tables and inventory',()=>{
 const settings=structuredClone(defaultSettings);
 const items=['obj_venture_order_2113_222','obj_venture_order_2113_555','obj_fc9e2ecde7a7433b8894d293aa3e90ef','obj_f56b19236e944312b455cd5300b6829e','other'].map(id=>({id,category:'Bord',subcategory:'Sofabord',stock:5,price:400}));
 const next=updateTableCategories(items,settings);
 assert.deepEqual(next,items.map((p,i)=>i<2?{...p,category:'Utemøbler',subcategory:'Utebord'}:i<4?{...p,subcategory:'Sidebord'}:p));
 assert.equal(settings.categories.find(c=>c.id==='Bord').subcategories.find(s=>s.id==='Sidebord').label,'Sidebord og småbord');
 assert.deepEqual(updateTableCategories(next,settings),next);
});

test('only Noma and Magia copy changes, preserving image keys and empty descriptions',async()=>{
 const {updateSideTableCopy}=await import('../server/table-categories.mjs');
 const items=['obj_fc9e2ecde7a7433b8894d293aa3e90ef','obj_f56b19236e944312b455cd5300b6829e','other'].map((id,i)=>({id,subcategory:'Sidebord',name:'Bloomingville sofabord',description:i?'Beige sofabord':'',imageDescriptions:{'/sofabord':'Noma-sofabord'}}));
 const result=updateSideTableCopy(items);
 assert.equal(result[0].description,'');
 assert.equal(result[1].description,'Beige sidebord');
 assert.equal(result[0].imageDescriptions['/sofabord'],'Noma-sidebord');
 assert.equal(result[1].name,'Bloomingville sidebord');
 assert.equal(result[2],items[2]);
 assert.deepEqual(updateSideTableCopy(result),result);
});
