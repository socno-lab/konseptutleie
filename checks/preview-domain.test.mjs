import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from '../app-server.mjs';
import http from 'node:http';

test('Styling domains permanently redirect visitors to the Norwegian site without exposing Konseptuell',async()=>{
 const server=createServer({env:{}});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 try{
  const preview=await fetch(origin+'/');assert.equal(preview.status,200);assert.match(preview.headers.get('x-robots-tag'),/noindex/);assert.match(await preview.text(),/name="robots" content="noindex/);
  assert.equal((await fetch(origin+'/api/catalog')).status,200);
  const request=(host,path,method='GET')=>new Promise((resolve,reject)=>{
   http.request(origin+path,{headers:{Host:host},method},res=>{res.resume();resolve(res);}).on('error',reject).end();
  });
  const destination='https://konseptboligstyling.no/';
  for(const host of ['konseptboligstyling.com','www.konseptboligstyling.com','KonseptBoligstyling.COM:443']){
   for(const path of ['/','/api/catalog','/admin','/old?token=private','//example.org/'])for(const method of ['GET','HEAD']){
    const response=await request(host,path,method);
    assert.equal(response.statusCode,301);assert.equal(response.headers.location,destination);
   }
   const post=await request(host,'/api/submissions','POST');
   assert.equal(post.statusCode,405);assert.equal(post.headers.location,undefined);
  }
  const forwarded=await fetch(origin+'/',{headers:{'X-Forwarded-Host':'www.konseptboligstyling.com'},redirect:'manual'});
  assert.equal(forwarded.status,301);assert.equal(forwarded.headers.get('location'),destination);
  assert.equal((await request('konseptuell.no','/')).statusCode,200);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
