import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogUpdate} from '../server/catalog.mjs';
import {matchesPurpose} from '../public/rental-purpose-model.js';

const chair = {id:'new-chair', name:'Stol', category:'Stoler', material:'', description:'', price:0, weekPrice:0,
 monthPrice:0, priceOnRequest:true, isService:false, isPackage:false, isExample:false,
 active:true, type:'generic', color:'#bbbbbb', stock:1, unavailable:0, image:'', gallery:[]};

test('New physical rentals get four purposes and keep individual exclusions on later saves', () => {
 const [created] = catalogUpdate([chair], []);
 for (const id of ['boligsalg','messe','bedrift','fest']) assert.ok(matchesPurpose(created,id), id);
 assert.equal(matchesPurpose(created,'jul'),false);
 const [edited] = catalogUpdate([{...created,purposeOverrides:{bedrift:false}}], [created]);
 assert.equal(matchesPurpose(edited,'bedrift'), false);
 assert.ok(matchesPurpose(edited,'fest'));
});

test('Existing rentals, explicit empty selections and sale-only listings retain their choices', () => {
 const [existing] = catalogUpdate([chair], [chair]);
 assert.deepEqual(existing.purposes, []);
 const [empty] = catalogUpdate([{...chair,purposesExplicit:true,purposes:[]}], []);
 assert.deepEqual(empty.purposes, []);
 const [saleOnly] = catalogUpdate([{...chair,rentalEnabled:false}], []);
 assert.deepEqual(saleOnly.purposes, []);
 const [converted] = catalogUpdate([{...saleOnly,rentalEnabled:true}], [saleOnly]);
 assert.ok(matchesPurpose(converted,'fest'));
});
