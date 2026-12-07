import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {controls,databaseTls,protectLegacy} from '../server/security-controls.mjs';
import {publicCatalog} from '../app-server.mjs';
import {defaultSettings} from '../public/site-settings.js?v=produktvalg2';
const security=controls({SECURITY_MASTER_KEY:randomBytes(32)});
test('remote database requires certificate and host validation even with opt-out',()=>{
 for(const host of ['db.invalid','10.1.0.1'])assert.deepEqual(databaseTls({DB_HOST:host,DB_SSL:'false'}),{rejectUnauthorized:true,verifyIdentity:true});
 assert.equal(databaseTls({DB_HOST:'localhost'}),undefined);
});
test('offer queue binds ciphertext to message and expiry, rejects manipulation and expired sends',async()=>{
 const token=randomBytes(32).toString('base64url'),now=Date.now(),writes=[];
 await protectLegacy({execute:async(sql,params)=>{if(sql.startsWith('SELECT'))return [[{message_id:'id',token,created_at:now}]];writes.push(params);}},security);
 const [id,cipher,expires]=writes[0];
 assert.ok(!JSON.stringify(writes).includes(token));
 assert.equal(security.open(id,cipher,expires,now),token);
 for(const args of [['other',cipher,expires,now],[id,cipher,expires+1,now],[id,cipher,expires,expires],[id,(cipher[0]==='a'?'b':'a')+cipher.slice(1),expires,now]])assert.throws(()=>security.open(...args));
 assert.deepEqual(writes[1],['id']);
});
test('newsletter confirmation binds email, text and request, expires after 48 hours',()=>{
 const now=Date.now(),s={email:'a@example.invalid',newsletterConsent:{at:new Date(now).toISOString(),text:'yes'}},t=security.consentToken('a',s);
 assert.ok(security.valid('a',s,t,now));
 assert.ok(!security.valid('a',s,t,now+172800000));
 assert.ok(!security.valid('b',s,t,now));
 assert.ok(!security.valid('a',{...s,email:'b@example.invalid'},t,now));
 s.newsletterConsent.text='changed';assert.ok(!security.valid('a',s,t,now));
});
test('public catalog suppresses unknown fields at all three entry points',()=>{
 const p={id:'chair',active:true,stock:1,unavailable:0,name:'Chair',price:100,weekPrice:300,monthPrice:500,qrStock:true,dimensionsMigration:1,privateField:'secret'};
 const c=publicCatalog({products:[p],settings:{...defaultSettings,privateField:'secret'},privateField:'secret'});
 assert.equal(c.products[0].name,'Chair');assert.equal(c.inventoryFlags[0].qrStock,true);assert.ok(!JSON.stringify(c).includes('qrStock'));
 for(const o of [c,c.settings,c.products[0]])assert.ok(!('privateField' in o));
 assert.ok(!('qrStock' in c.products[0]));assert.ok(!('dimensionsMigration' in c.products[0]));
});
