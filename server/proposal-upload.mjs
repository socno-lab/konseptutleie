import sharp from 'sharp';
const max=5*1024*1024;
const fail=(status,message)=>Object.assign(Error(message),{status});
const invalid=()=>fail(422,'Vedlegget kunne ikke leses. Velg en annen fil eller fjern vedlegget.');
export async function cleanImage(data){
 if(!data.length||data.length>max)throw invalid();
 const jpg=data[0]===255&&data[1]===216&&data[2]===255;
 const png=data.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'));
 if(!jpg&&!png)throw invalid();
 try{
  const image=sharp(data,{limitInputPixels:24000000,failOn:'warning',unlimited:false});
  const info=await image.metadata();
  if(info.format!==(jpg?'jpeg':'png')||info.width>12000||info.height>12000||(info.pages||1)>1)throw invalid();
  const result=await image.autoOrient().resize(2200,10000,{fit:'inside',withoutEnlargement:true})
   .flatten({background:'#fff'}).jpeg({quality:87}).timeout({seconds:5}).toBuffer();
  if(result.length>max)throw invalid();
  return result;
 }catch{throw invalid();}
}

// Per-process sliding attempt windows include failed reads. The database also
// enforces persistent quotas across processes for accepted submissions.
export function createUploadGate(){
 let attempts=[];
 const active=new Set();
 return async function receive(req,peer,submit){
  const now=Date.now();
  attempts=attempts.filter(a=>a.time>now-3600000);
  if(active.size>=2||active.has(peer)||attempts.length>=30||
     attempts.filter(a=>a.peer===peer&&a.time>now-900000).length>=6)
   throw fail(429,'For mange opplastinger. Prøv senere eller send uten vedlegg.');
  attempts.push({time:now,peer});
  const size=Number(req.headers['content-length']),offset=Number(req.headers['x-proposal-length']);
  if(req.headers['content-type']!=='application/octet-stream'||req.headers['content-encoding']||req.headers['transfer-encoding'])throw fail(415,'Ugyldig filformat.');
  if(!Number.isSafeInteger(size)||!Number.isSafeInteger(offset)||offset<2||offset>90000||size<=offset||size-offset>max)
   throw fail(413,'Kontroller vedlegget. Maksimal størrelse er 5 MB.');
  active.add(peer);
  const timeout=setTimeout(()=>req.destroy(),20000);
  try{
   const body=Buffer.alloc(size);
   let read=0;
   for await(const part of req){
    if(read+part.length>size)throw invalid();
    part.copy(body,read);read+=part.length;
   }
   clearTimeout(timeout);
   if(read!==size)throw invalid();
   let input;
   try{input=JSON.parse(body.toString('utf8',0,offset));}catch{throw invalid();}
   if(input?.requestType!=='proposal'||input.kind!=='rental'||input.website)throw invalid();
   return await submit(input,body.subarray(offset));
  }finally{clearTimeout(timeout);active.delete(peer);}
 };
}
