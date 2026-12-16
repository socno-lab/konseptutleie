import PDFDocument from 'pdfkit';

export async function projectPdf(record,photo){
 const doc=new PDFDocument({size:'A4',margin:40,autoFirstPage:true});
 const chunks=[];
 const done=new Promise((resolve,reject)=>{
  doc.on('data',chunk=>chunks.push(chunk));
  doc.on('end',()=>resolve(Buffer.concat(chunks)));
  doc.on('error',reject);
 });
 let y=0,page=0;
 for(const line of record.lines){
  const image=await photo(line.productPhoto||line.image);
  const size=line.measurements||'Mål ikke oppgitt';
  const height=Math.max(104,doc.font('Helvetica-Bold').fontSize(12).heightOfString(line.name,{width:330})+doc.font('Helvetica').fontSize(10).heightOfString(size,{width:330})+38);
  if(!page||y+height>780){
   if(page)doc.addPage();
   doc.rect(0,0,596,120).fill('#e9e3d9');
   doc.fillColor('#665536').font('Helvetica-Bold').fontSize(10).text('KONSEPTUELL   /   PRODUKTOVERSIKT',40,26);
   doc.font('Times-Roman').fontSize(21).fillColor('#332e29').text(record.project.title,40,46,{width:515,height:51,ellipsis:true});
   doc.font('Helvetica').fontSize(10).text([record.start,record.end].map(v=>v?.split('-').reverse().join('.')||'Avtales').join(' – '),40,98);
   doc.text('Side '+(++page),450,98,{width:105,align:'right'});
   y=138;
  }
  if(image)doc.image(image,40,y+9,{fit:[82,82],align:'center',valign:'center'});
  doc.font('Helvetica-Bold').fontSize(12).fillColor('#332e29').text(line.name,137,y+18,{width:330});
  doc.font('Helvetica').fontSize(10).fillColor('#595749').text(size,137,doc.y+8,{width:330});
  doc.font('Helvetica-Bold').fontSize(11).text(line.quantity+' stk.',470,y+18,{width:85,align:'right'});
  y+=height;
  doc.moveTo(40,y).lineTo(555,y).strokeColor('#ded9ce').stroke();
 }
 doc.end();
 return done;
}
