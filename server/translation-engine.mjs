import {Worker} from 'node:worker_threads';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const dir=new URL('./models/nben/',import.meta.url);
const pair={from:'nb',to:'en'};
const failure=()=>Object.assign(Error('Engelsk forslag er utilgjengelig. Prøv igjen eller skriv selv.'),{status:503});
async function loadFiles(){
 const parts=JSON.parse(await readFile(new URL('manifest.json',dir),'utf8'));
 const load=async ({name,sha256})=>{
  const data=await readFile(new URL(name,dir));
  if(createHash('sha256').update(data).digest('hex')!==sha256)throw failure();
  return data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
 };
 return {model:await load(parts.model),shortlist:await load(parts.lex),vocabs:[await load(parts.vocab)],config:{}};
}
export function createTranslator(){
 let worker,timer,pending,serial=0,queued=0,tail=Promise.resolve();
 const stop=()=>{
  clearTimeout(timer);
  const old=worker;worker=null;
  if(pending)pending.reject(failure());
  pending=null;old?.terminate();
 };
 const call=(name,...args)=>new Promise((resolve,reject)=>{
  pending={resolve,reject};worker.postMessage({id:++serial,name,args});
 });
 async function run(texts){
  clearTimeout(timer);
  timer=setTimeout(stop,20000);
  try{
   if(!worker){
    const w=worker=new Worker(new URL('./translation-worker.mjs',import.meta.url),{env:{},execArgv:[],stdout:true,stderr:true});
    w.stdout.resume();w.stderr.resume();
    w.on('message',({id,result,error})=>{
     if(w!==worker||!pending||serial!==id)return;
     const job=pending;pending=null;
     if(error)job.reject(failure());else job.resolve(result);
    });
    const ended=()=>{if(w===worker)stop();};
    w.on('error',ended);w.on('exit',ended);
    await call('initialize',{});
    await call('loadTranslationModel',pair,await loadFiles());
   }
   const result=await call('translate',{models:[pair],texts:texts.map(text=>({text,html:false,qualityScores:false}))});
   return result.map(r=>r.target.text.trim());
  }catch{stop();throw failure();}
  finally{clearTimeout(timer);timer=setTimeout(stop,90000);timer.unref();}
 }
 function translate(texts){
  if(!Array.isArray(texts)||!texts.length||texts.length>16||texts.some(t=>typeof t!=='string'||!t.trim()||t.length>5000||/[<>\x00-\x08\x0b-\x1f]/.test(t))||texts.join('').length>6000)throw Object.assign(Error('Ugyldig mengde tekst.'),{status:400});
  if(queued>=4)throw Object.assign(Error('Vent til pågående oversettelser er klare.'),{status:429});
  queued++;
  const job=tail.then(()=>run(texts)).finally(()=>queued--);
  tail=job.catch(()=>{});
  return job;
 }
 return {translate,stop};
}
