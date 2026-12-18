import test from 'node:test';
import assert from 'node:assert/strict';
import {contentChanges} from '../public/admin/content-review.js';
const before={home:{occasions:[{id:'a',title:'Fest',image:'/assets/old.jpg',visible:true},{id:'b',title:'Bedrift'}],products:['p1']},contentPages:[{id:'side',heading:'Overskrift'}],categories:[]};
test('Editing several sections compares against one original without mutating it',()=>{
 const after=structuredClone(before);
 after.home.occasions[0].title='Bryllup';
 after.contentPages[0].heading='Messe';
 const rows=contentChanges(before,after);
 assert.deepEqual(rows.map(r=>[r.from,r.to]),[['Fest','Bryllup'],['Overskrift','Messe']]);
 assert.match(rows[0].label,/Forside.*Fest.*Tittel/);
 assert.deepEqual(contentChanges(before,structuredClone(before)),[]);
});
test('Moving cards is one change, visibility and pictures stay with their cards',()=>{
 const after=structuredClone(before);after.home.occasions.reverse();
 assert.equal(contentChanges(before,after).length,1);
 after.home.occasions[1].visible=false;
 after.home.occasions[1].image='/media/photo';
 const rows=contentChanges(before,after);
 assert.equal(rows.length,3);
 assert.deepEqual(rows.find(r=>r.images?.[0]).images,['/assets/old.jpg','/media/photo']);
 assert.ok(rows.some(r=>r.from==='Ja'&&r.to==='Nei'));
});
test('Display product names and keep unrelated settings out of the content review',()=>{
 const after=structuredClone(before);after.home.products[0]='p2';after.pricing={price:10};
 const rows=contentChanges(before,after,[{id:'p1',name:'Bord'},{id:'p2',name:'Stol'}]);
 assert.equal(rows.length,1);
 assert.equal(rows[0].from,'Bord');assert.equal(rows[0].to,'Stol');
});
