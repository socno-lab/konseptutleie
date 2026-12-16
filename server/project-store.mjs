import {randomUUID} from 'node:crypto';
import sharp from 'sharp';
import {createManual,reusableProject} from './project-offer.mjs';
import {workflowRecord} from './enquiry-workflow.mjs';

const fail=message=>{throw Object.assign(Error(message),{status:400});};
export const projectSchema=[
 'CREATE TABLE IF NOT EXISTS ku_project_images (id CHAR(36) PRIMARY KEY, order_id CHAR(36) NOT NULL, body MEDIUMBLOB NOT NULL, FOREIGN KEY(order_id) REFERENCES ku_workflow(id) ON DELETE CASCADE)',
 'CREATE TABLE IF NOT EXISTS ku_project_templates (id CHAR(36) PRIMARY KEY, name VARCHAR(100) NOT NULL UNIQUE, body TEXT NOT NULL)'
];
export async function projectImage(db,order,id){
 const [[row]]=await db.execute('SELECT body FROM ku_project_images WHERE order_id=? AND id=?',[order,id]);
 if(!row)fail('Bildet finnes ikke i dette prosjektet.');
 return row.body;
}
export async function checkImages(db,r){
 if(!r.project)return;
 const ids=new Set([...r.project.sections,...r.project.extraLines||[]].map(s=>s.image).filter(Boolean));
 if(ids.size>8)fail('Bruk maks åtte bilder.');
 for(const id of ids){
  const [[row]]=await db.execute('SELECT id FROM ku_project_images WHERE order_id=? AND id=?',[r.id,id]);
  if(!row)fail('Kontroller prosjektbildene.');
 }
}
export function projectStore(init,pool){
 async function source(id){
  const [[row]]=await pool.execute('SELECT body FROM ku_workflow WHERE id=?',[id]);
  if(!row)fail('Fant ikke prosjektet.');
  return JSON.parse(row.body);
 }
 return {
  async createManualOffer(input){
   await init();
   let base;
   if(input.source)base=reusableProject(await source(input.source),true);
   else if(input.template){
    const [[row]]=await pool.execute('SELECT body FROM ku_project_templates WHERE id=?',[input.template]);
    if(!row)fail('Malen finnes ikke.');
    base=JSON.parse(row.body);
   }
   const record=createManual(input,workflowRecord,base);
   await pool.execute('INSERT INTO ku_workflow(id,body) VALUES (?,?)',[record.id,JSON.stringify(record)]);
   return {id:record.id};
  },
  async projectTemplates(){
   await init();
   return (await pool.execute('SELECT id,name FROM ku_project_templates ORDER BY name'))[0];
  },
  async saveProjectTemplate({id,name}){
   await init();
   if(typeof name!=='string'||!name.trim()||name.length>100)fail('Oppgi et malnavn på inntil 100 tegn.');
   const body=JSON.stringify(reusableProject(await source(id)));
   if(Buffer.byteLength(body)>65000)fail('Malen har for mange produkter.');
   try{await pool.execute('INSERT INTO ku_project_templates(id,name,body) VALUES (?,?,?)',[randomUUID(),name.trim(),body]);}
   catch(e){if(e.code==='ER_DUP_ENTRY')fail('Malnavnet er i bruk.');throw e;}
  },
  async uploadProjectImage(order,bytes){
   await init();
   const r=await source(order);
   if(!r.project||['cancelled','completed'].includes(r.status))fail('Velg et åpent prosjekt.');
   let body;
   try{
    const image=sharp(bytes,{limitInputPixels:40000000});
    if(!['jpeg','png','webp'].includes((await image.metadata()).format))throw Error();
    body=await image.rotate().resize({width:1440,height:1440,fit:'inside',withoutEnlargement:true}).flatten({background:'white'}).jpeg({quality:82}).toBuffer();
   }catch{fail('Velg et gyldig JPG-, PNG- eller WebP-bilde.');}
   if(body.length>900000)fail('Velg et mindre bilde.');
   const id=randomUUID();
   await pool.execute('INSERT INTO ku_project_images(id,order_id,body) VALUES (?,?,?)',[id,order,body]);
   return {id};
  },
  async projectImage(order,id){await init();return projectImage(pool,order,id);}
 };
}
