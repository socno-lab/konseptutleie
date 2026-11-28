import test from 'node:test';
import assert from 'node:assert/strict';
import {addDateDays,osloToday} from '../public/rental-dates.js';
import {rentalFollowUp,advanceNotice} from '../public/rental-follow-up.js';
import {validateSiteSettings} from '../public/site-settings.js';
import {enquiryGroup} from '../public/admin/enquiries-model.js';
import {followUpMarkup} from '../public/admin/enquiry-list.js';
import {enquiryEmail} from '../server/enquiry-email.mjs';
import {createEnquirySnapshot} from '../server/enquiry-snapshot.mjs';

const chair={id:'chair',name:'Stol',active:true,stock:2,unavailable:0,category:'Stoler',price:100,weekPrice:300,monthPrice:500};
const value={id:'local',kind:'rental',name:'Test',email:'test@example.invalid',basket:{chair:1}};
const now=new Date('2026-03-21T23:30:00Z'),today=osloToday(now);
for(const days of [7,14,15,30,60]){
 test('rental request, planning copy and receipt at '+days+' days across Oslo DST',()=>{
  const start=addDateDays(today,days);
  const input={...value,confirmationLeadDays:999,details:{phone:'00000000',address:'Testveien 1, 2010 Strømmen',occasion:'Bedrift',start,end:start,delivery:'Ønsker levering og henting'}};
  const snapshot=createEnquirySnapshot(value,input,[chair],{now});
  assert.equal(snapshot.acquisition,'rental');
  assert.equal(rentalFollowUp(start,14,today).days,days);
  assert.equal(Boolean(advanceNotice(start,14,undefined,today)),days>14);
  for(const format of ['text','html']){
   assert.equal(enquiryEmail(snapshot)[format].includes('tidligst 14 dager'),days>14);
   assert.equal(enquiryEmail(snapshot)[format].includes('reserverer ingen varer'),days>14);
   assert.doesNotMatch(enquiryEmail(snapshot,'internal')[format],/tidligst 14 dager/);
  }
  const custom=createEnquirySnapshot(value,input,[chair],{now,confirmationLeadDays:5});
  assert.match(enquiryEmail(custom).text,/tidligst 5 dager/);
 });
}
test('follow-up advances across dates and stays overdue until closure',()=>{
 const start='2026-04-06',r={status:'waiting',start};
 assert.equal(enquiryGroup(r),'waiting');
 assert.equal(rentalFollowUp(start,14,today).date,'2026-03-23');
 assert.match(followUpMarkup(r,today),/Oppfølging om 1 dag/);
 assert.match(followUpMarkup(r,'2026-03-23'),/Klar for oppfølging/);
 for(const day of ['2026-03-24','2026-04-07'])assert.match(followUpMarkup(r,day),/Oppfølging på overtid/);
 for(const status of ['confirmed','completed','cancelled'])assert.equal(followUpMarkup({...r,status},today),'');
 assert.equal(advanceNotice('',14,undefined,today),'');
 assert.equal(validateSiteSettings({}).confirmationLeadDays,14);
 assert.equal(validateSiteSettings({confirmationLeadDays:0}).confirmationLeadDays,0);
 assert.throws(()=>validateSiteSettings({confirmationLeadDays:1.5}));
});

test('advance event receipts allow early reservation based on the submitted occasion',()=>{
 const start=addDateDays(today,35);
 for(const occasion of ['Messe, stand og event','Messe og stand','Event og selskap','Bedrift','Bryllup og fest','Boligfoto og visning']){
  const input={...value,details:{phone:'00000000',address:'Testveien 1, 2010 Strømmen',occasion,start,end:start,delivery:'Ønsker levering og henting'}};
  const snapshot=createEnquirySnapshot(value,input,[chair],{now});
  const event=['Messe, stand og event','Messe og stand','Event og selskap'].includes(occasion);
  const mail=enquiryEmail(snapshot);
  for(const format of ['html','text']){
   const receipt=mail[format];
   assert.match(receipt,/tilsvarende alternativ/);
   assert.equal(receipt.includes('Da kan vi vurdere'),['Bedrift','Bryllup og fest'].includes(occasion));
   assert.equal(receipt.includes('tidligst 14 dager'),!event);
   assert.equal(receipt.includes('reservere møbler i god tid'),event);
  }
 }
});

test('planning notices follow the selected purpose and confirmation window',()=>{
 for(const purpose of ['messe','bedrift','fest','boligsalg']){
  assert.equal(advanceNotice(addDateDays(today,14),14,purpose,today),'');
  const notice=advanceNotice(addDateDays(today,15),14,purpose,today);
  assert.equal(notice.includes('reservere møbler i god tid'),purpose==='messe');
  assert.equal(notice.includes('tidligst 14 dager'),purpose!=='messe');
  assert.equal(notice.includes('Da kan vi vurdere'),['bedrift','fest'].includes(purpose));
 }
});
