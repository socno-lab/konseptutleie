export function createReachNewsletter(env,request=fetch){
 const token=env.REACH_API_TOKEN;
 const profile=env.REACH_PROFILE_UUID;
 if(!token||!/^[a-f0-9-]{36}$/i.test(profile||''))return null;
 const url=`https://developers.hostinger.com/api/reach/v1/profiles/${profile}/contacts`;
 return async snapshot=>{
  const response=await request(url,{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
   headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json',Accept:'application/json'},
   body:JSON.stringify({email:snapshot.email})
  });
  if(response.ok){
   if(response.body)await response.body.cancel();
   return 'sent';
  }
  const payload=await response.json().catch(()=>null);
  const fields=['email','name','surname','note','tagUuids','fields'].filter(field=>Object.hasOwn(payload?.errors||{},field));
  console.warn('Reach contact creation rejected with HTTP',response.status,'validation fields',fields.join(',')||'unavailable');
  return response.status===429||response.status>=500?'pending':'failed';
 };
}

export async function reachProfiles(env,request=fetch){
 if(!env.REACH_API_TOKEN)return {configured:false,profiles:[]};
 const response=await request('https://developers.hostinger.com/api/reach/v1/profiles',{
  headers:{Authorization:`Bearer ${env.REACH_API_TOKEN}`,Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(8000)
 });
 if(!response.ok)return {configured:true,profiles:[],upstreamStatus:response.status};
 const payload=await response.json();
 const resources=Array.isArray(payload)?payload:payload.data||[];
 const profiles=resources.flatMap(resource=>resource.profiles||[resource]).filter(profile=>/^[a-f0-9-]{36}$/i.test(profile.uuid||'')).map(({uuid,domain})=>({uuid,domain}));
 return {configured:true,profiles};
}

export async function reachContactStatus(env,email,request=fetch){
 if(!createReachNewsletter(env))return {configured:false};
 const url=new URL(`https://developers.hostinger.com/api/reach/v1/profiles/${env.REACH_PROFILE_UUID}/contacts`);
 url.searchParams.set('search',email);
 const response=await request(url,{
  headers:{Authorization:`Bearer ${env.REACH_API_TOKEN}`,Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(8000)
 });
 if(!response.ok)return {configured:true,found:false,upstreamStatus:response.status};
 const payload=await response.json();
 const contact=payload.data?.find(item=>item.email?.toLowerCase()===email.toLowerCase());
 return {configured:true,found:Boolean(contact),subscriptionStatus:contact?.subscriptionStatus};
}
