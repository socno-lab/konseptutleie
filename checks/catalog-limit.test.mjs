import test from 'node:test';
import assert from 'node:assert/strict';
import {validateCatalog} from '../server/catalog.mjs';
const product={id:'test_sofa',name:'TEST sofa',category:'Sofaer',material:'Teststoff',description:'Syntetisk testprodukt',price:100,weekPrice:500,monthPrice:1500,stock:3,unavailable:1,active:true,isPackage:false,isExample:false,type:'sofa',color:'#ffffff',image:'',saleEnabled:true,salePrice:7500};
test('katalogen tillater 501 og 1000 oppføringer og avviser 1001',()=>{
 const rows=Array.from({length:1001},(_,i)=>({...product,id:'test_sofa_'+i}));
 for(const n of [501,1000]) assert.equal(validateCatalog(rows.slice(0,n)).length,n);
 assert.throws(()=>validateCatalog(rows),/0–1000/);
});
