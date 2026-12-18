const max=5*1024*1024;
const local=(no,en)=>document.documentElement.lang==='en'?en:no;
export function fileError(file){
 if(!file)return '';
 if(!file.size||file.size>max||!/[.](pdf|jpe?g|png)$/i.test(file.name))
  return local('Velg én PDF, JPG eller PNG på maks 5 MB.','Choose one PDF, JPG or PNG up to 5 MB.');
 return '';
}
async function pdfImage(bytes){
 const pdf=await import('/proposal-pdf/pdf.min.mjs?v=6.5.438');
 pdf.GlobalWorkerOptions.workerSrc='/proposal-pdf/pdf.worker.min.mjs?v=6.5.438';
 const task=pdf.getDocument({data:bytes,useWorkerFetch:false,useWasm:false,enableXfa:false,
  isEvalSupported:false,stopAtErrors:true,canvasMaxAreaInBytes:64000000});
 const timer=setTimeout(()=>void task.destroy().catch(()=>{}),30000);
 const canvas=document.createElement('canvas');
 try{
  const doc=await task.promise;
  if(doc.numPages<1||doc.numPages>5)throw Error();
  const pages=[];
  for(let i=1;i<=doc.numPages;i++){
   const page=await doc.getPage(i),base=page.getViewport({scale:1});
   const viewport=page.getViewport({scale:Math.min(1600/base.width,1950/base.height)});
   if(!(viewport.width>=1&&viewport.height>=1))throw Error();
   pages.push({page,viewport});
  }
  canvas.width=Math.max(...pages.map(p=>Math.ceil(p.viewport.width)));
  canvas.height=pages.reduce((n,p)=>n+Math.ceil(p.viewport.height)+8,0);
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#eee';ctx.fillRect(0,0,canvas.width,canvas.height);
  let top=0;
  for(const {page,viewport} of pages){
   const sheet=document.createElement('canvas');
   sheet.width=Math.ceil(viewport.width);sheet.height=Math.ceil(viewport.height);
   await page.render({canvas:sheet,viewport}).promise;
   ctx.drawImage(sheet,Math.floor((canvas.width-sheet.width)/2),top);
   top+=sheet.height+8;sheet.width=0;page.cleanup();
  }
  return await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.88));
 }finally{clearTimeout(timer);canvas.width=0;await task.destroy();}
}
export async function prepareAttachment(file){
 if(!file)return null;
 if(fileError(file))throw Error(fileError(file));
 try{
  const blob=/\.pdf$/i.test(file.name)?await pdfImage(await file.arrayBuffer()):file;
  if(!blob?.size||blob.size>max)throw Error();
  const hash=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
  return {blob,digest:Array.from(new Uint8Array(hash)).join('-')};
 }catch{throw Error(local('Kunne ikke lese vedlegget. Velg et mindre bilde eller en PDF uten passord på maks fem sider.','Unable to read the file. Choose a smaller image or an unlocked PDF of up to five pages.'));}
}
