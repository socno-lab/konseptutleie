import {createCipheriv,createDecipheriv,hkdfSync,randomBytes,createHmac,timingSafeEqual} from 'node:crypto';
const day=86400000;
export function databaseTls(env){
 const local=['localhost','127.0.0.1','::1'].includes(env.DB_HOST);
 return !local||env.DB_SSL==='true'?{rejectUnauthorized:true,verifyIdentity:true}:undefined;
}
export function controls(env){
 const key=label=>Buffer.from(hkdfSync('sha256',env.SECURITY_MASTER_KEY||env.DB_PASSWORD,'konseptuell-v1',label,32));
 const mail=key('offer'),news=key('newsletter');
 const sign=value=>createHmac('sha256',news).update(value).digest('base64url');
 return {
  seal(id,token,expires){
   const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',mail,iv);
   c.setAAD(Buffer.from(id+':'+expires));
   return Buffer.concat([iv,c.update(token,'utf8'),c.final(),c.getAuthTag()]).toString('base64url');
  },
  open(id,value,expires,now){
   if(!(expires>now))throw Error('Utløpt tilbudsutsending');
   const b=Buffer.from(value,'base64url'),c=createDecipheriv('aes-256-gcm',mail,b.subarray(0,12));
   c.setAAD(Buffer.from(id+':'+expires));c.setAuthTag(b.subarray(-16));
   return Buffer.concat([c.update(b.subarray(12,-16)),c.final()]).toString();
  },
  emailHash:email=>sign('email:'+email.trim().toLowerCase()),
  consentToken:(id,s)=>sign(JSON.stringify([id,s.email,s.newsletterConsent.at,s.newsletterConsent.text])),
  valid(id,s,token,now){
   const at=Date.parse(s.newsletterConsent?.at);
   return at<=now&&now<at+2*day&&typeof token==='string'&&/^[\w-]{43}$/.test(token)&&timingSafeEqual(Buffer.from(token),Buffer.from(this.consentToken(id,s)));
  }
 };
}
export async function queueSecret(db,security,id,token,expires){
 await db.execute('INSERT INTO ku_offer_mail_secret_v2(message_id,ciphertext,expires) VALUES (?,?,?)',[id,security.seal(id,token,expires),expires]);
}
export async function protectLegacy(db,security){
 const [rows]=await db.execute('SELECT k.message_id,k.token,e.created_at FROM ku_offer_mail_secret k JOIN ku_enquiries e ON e.id=k.message_id FOR UPDATE');
 for(const r of rows){
  const expires=Number(r.created_at)+14*day;
  if(expires>Date.now())await queueSecret(db,security,r.message_id,r.token,expires);
  else await db.execute("UPDATE ku_enquiry_mail SET status='cancelled' WHERE submission_id=? AND channel='customer' AND status IN ('pending','uncertain','failed')",[r.message_id]);
  await db.execute('DELETE FROM ku_offer_mail_secret WHERE message_id=?',[r.message_id]);
 }
}
