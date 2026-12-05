import {ImapFlow} from 'imapflow';

export async function hasOfferMailReply({user,pass,offerId,createClient=options=>new ImapFlow(options)}){
 const client=createClient({
  host:'imap.hostinger.com',port:993,secure:true,auth:{user,pass},logger:false,
  connectionTimeout:7000,greetingTimeout:7000,socketTimeout:8000,
  tls:{minVersion:'TLSv1.2',rejectUnauthorized:true}
 });
 const messageId=`<${offerId}.customer@konseptuell.no>`;
 try{
  await client.connect();
  const mailboxes=await client.list();
  const folders=['INBOX',...mailboxes.filter(box=>['\\Archive','\\All'].includes(box.specialUse)).map(box=>box.path)];
  for(const folder of new Set(folders)){
   const lock=await client.getMailboxLock(folder,{readOnly:true});
   try{
    const messages=await client.search({or:[{header:{'In-Reply-To':messageId}},{header:{References:messageId}}]},{uid:true});
    if(messages?.length)return true;
   }finally{lock.release();}
  }
  return false;
 }finally{client.close();}
}
