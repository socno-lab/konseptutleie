import {isNorwegianHoliday} from './early-start-consent.mjs';

const osloDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Oslo',dateStyle:'short'});
const osloTime=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Oslo',timeStyle:'medium',hourCycle:'h23'});

export function offerFollowUpDate(sentAt){
 const date=new Date(osloDate.format(new Date(sentAt))+'T12:00:00Z');
 for(let days=0;days<2;){
  date.setUTCDate(date.getUTCDate()+1);
  if(![0,6].includes(date.getUTCDay())&&!isNorwegianHoliday(date))days++;
 }
 return date.toISOString().slice(0,10);
}

export function offerFollowUpEvents(record,now){
 const offer=record.history?.findLast(entry=>entry.type==='offer');
 if(record.status!=='offered'||!offer?.followUpEnabled||!offer.sentAt||record.offerAcceptance?.offerId!==offer.id||record.offerAcceptance.expiresAt<=now||
  record.customerReply?.offerId===offer.id||record.offerFollowUpStoppedFor===offer.id||record.email!==offer.document?.email)return [];
 const today=osloDate.format(now);
 const date=offerFollowUpDate(offer.sentAt);
 const start=offer.document.workflow?.deliveryDate||offer.document.workflow?.start;
 if(today<date||(today===date&&osloTime.format(now)<osloTime.format(new Date(offer.sentAt)))||(start&&today>=start))return [];
 return [{key:offer.id,offerId:offer.id,documentType:'offer_follow_up'}];
}

export function offerFollowUpEmail(snapshot){
 const id=snapshot.workflow.id;
 const parent=`<${snapshot.reminder.offerId}.customer@konseptuell.no>`;
 const subject=`Re: ${snapshot.reminder.originalSubject}`;
 const text=['Hei!','Vi følger opp leietilbudet vi sendte deg. Har du spørsmål eller ønsker du å justere møblene, antallet eller leieperioden, kan du svare direkte på denne e-posten.','Hvis du allerede har svart, kan du se bort fra denne meldingen.','Med vennlig hilsen\nKonseptuell',`Referanse: ${id}`].join('\n\n');
 return {subject,text,inReplyTo:parent,references:[parent]};
}
