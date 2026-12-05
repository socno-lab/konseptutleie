import test from 'node:test';
import assert from 'node:assert/strict';
import {offerFollowUpDate,offerFollowUpEvents,offerFollowUpEmail} from '../server/offer-follow-up.mjs';
import {hasOfferMailReply} from '../server/offer-mail-replies.mjs';
import {createReachNewsletter} from '../server/reach-newsletter.mjs';

const date=Date.parse;
const offer={id:'offer-1',type:'offer',followUpEnabled:true,sentAt:'2026-12-04T15:30:00.000Z',document:{email:'test@example.invalid',workflow:{start:'2026-12-20'}}};
const record={email:offer.document.email,status:'offered',offerAcceptance:{offerId:offer.id,expiresAt:date('2026-12-18')},history:[offer]};
test('counts two Oslo weekdays, skipping public holidays',()=>{
 assert.equal(offerFollowUpDate(offer.sentAt),'2026-12-08');
 assert.equal(offerFollowUpDate('2026-12-24T15:30:00Z'),'2026-12-29');
 assert.deepEqual(offerFollowUpEvents(record,date('2026-12-08T15:29Z')),[]);
 assert.equal(offerFollowUpEvents(record,date('2026-12-08T15:30Z'))[0].key,offer.id);
});
test('skips replied, ended, manually stopped and pre-release offers',()=>{
 const now=date('2026-12-08T15:30Z');
 for(const patch of [{customerReply:{offerId:offer.id}},{status:'accepted'},{offerFollowUpStoppedFor:offer.id},
  {history:[{...offer,followUpEnabled:false}]},{offerAcceptance:{offerId:offer.id,expiresAt:now}}]){
  assert.deepEqual(offerFollowUpEvents({...record,...patch},now),[]);
 }
 assert.equal(offerFollowUpEmail({workflow:{id:'abc'},reminder:{offerId:offer.id,originalSubject:'Tilbud'}}).inReplyTo,'<offer-1.customer@konseptuell.no>');
});
test('checks thread headers in read-only mailboxes',async()=>{
 const seen=[];
 const client={connect:async()=>{},list:async()=>[{path:'Arkiv',specialUse:'\\Archive'}],getMailboxLock:async(path,options)=>{assert.equal(options.readOnly,true);seen.push(path);return {release(){}};},
  search:async query=>{assert.deepEqual(query.or,[{header:{'In-Reply-To':'<offer-1.customer@konseptuell.no>'}},{header:{References:'<offer-1.customer@konseptuell.no>'}}]);return seen.length===2?[1]:[];},close(){seen.push('closed');}};
 assert.equal(await hasOfferMailReply({offerId:offer.id,createClient:()=>client}),true);
 assert.deepEqual(seen,['INBOX','Arkiv','closed']);
});
test('Reach sends only the address and consent record',async()=>{
 const profile='8fec7266-9999-4139-864f-6b185b4d7ed2';
 const newsletter=createReachNewsletter({REACH_PROFILE_UUID:profile,REACH_API_TOKEN:'test'},async(url,options)=>{
  assert.match(url,new RegExp(profile+'/contacts/bulk$'));
  assert.deepEqual(JSON.parse(options.body),{contacts:[{email:'test@example.invalid'}],note:'Samtykke · Konseptuell forespørsel id · date'});
  return new Response(null,{status:202});
 });
 assert.equal(await newsletter({email:'test@example.invalid',id:'id',newsletterConsent:{text:'Samtykke',at:'date'},name:'private'}),'sent');
 assert.equal(createReachNewsletter({REACH_PROFILE_UUID:profile}),null);
});
