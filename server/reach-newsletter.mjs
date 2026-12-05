export function createReachNewsletter(env,request=fetch){
 const token=env.REACH_API_TOKEN;
 const profile=env.REACH_PROFILE_UUID;
 if(!token||!/^[a-f0-9-]{36}$/i.test(profile||''))return null;
 const url=`https://developers.hostinger.com/api/reach/v1/profiles/${profile}/contacts/bulk`;
 return async snapshot=>{
  const response=await request(url,{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
   headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json',Accept:'application/json'},
   body:JSON.stringify({contacts:[{email:snapshot.email}],note:`${snapshot.newsletterConsent.text} · Konseptuell forespørsel ${snapshot.id} · ${snapshot.newsletterConsent.at}`})
  });
  if(response.body)await response.body.cancel();
  if(response.ok)return 'sent';
  return response.status===429||response.status>=500?'pending':'failed';
 };
}
