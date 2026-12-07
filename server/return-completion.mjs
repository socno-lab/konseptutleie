import {randomUUID} from 'node:crypto';

export function returnedRental(current,sendThanks){
 const at=new Date().toISOString();
 return {...current,status:'completed',returnedAt:at,closedAt:at,reserved:false,
   requirements:[],reservation:null,appointments:[],thankYouRequested:sendThanks};
}

export async function guardPendingMail(c,current,action){
 const fail=message=>{throw Object.assign(Error(message),{status:409});};
 for(const h of current.history.filter(h=>['reminder','invoice_reminder'].includes(h.type))){const [[job]]=await c.execute("SELECT status FROM ku_enquiry_mail WHERE submission_id=? AND channel=? FOR UPDATE",[h.id,h.type==='invoice_reminder'?'internal':'customer']);if(job?.status==='sending')fail('En påminnelse sendes nå. Vent til sendingen er ferdig før du endrer avtalen.');if(action==='complete')await c.execute("UPDATE ku_enquiry_mail SET status='cancelled' WHERE submission_id=? AND status IN ('pending','failed','uncertain')",[h.id]);}
 for(const h of current.history.filter(h=>h.type==='confirmation')){
  const [[job]]=await c.execute("SELECT status FROM ku_enquiry_mail WHERE submission_id=? AND channel='internal' FOR UPDATE",[h.id]);
  if(job?.status==='sending')fail('Lagerdokumentene sendes nå. Prøv igjen om et øyeblikk.');
  await c.execute("UPDATE ku_enquiry_mail SET status='superseded' WHERE submission_id=? AND channel='internal' AND status IN ('pending','failed','uncertain')",[h.id]);
 }
}

export async function queueReturnThanks(c,next){
 const messageId=randomUUID(),snapshot={id:messageId,email:next.email,kind:'rental',receivedAt:next.updatedAt,documentType:'return',workflow:{...next,history:[]},lines:[]};
 next.history=[...next.history,{id:messageId,type:'return',at:next.updatedAt,document:snapshot}];
 await c.execute('INSERT INTO ku_enquiries(id,fingerprint,body,created_at) VALUES (?,?,?,?)',[messageId,'workflow',JSON.stringify(snapshot),Date.now()]);
 await c.execute("INSERT INTO ku_enquiry_mail(submission_id,channel,next_at) VALUES (?,'customer',?)",[messageId,Date.now()]);
 }
