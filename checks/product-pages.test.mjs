import test from 'node:test';
import assert from 'node:assert/strict';
import {productPageUrl,safeCatalogReturn} from '../public/product-page-model.js';
test('dedicated buy and rental URLs preserve the exact product identity',()=>{assert.equal(productPageUrl('obj_123','buy'),'/kjopsprodukt.html?produkt=obj_123');assert.equal(productPageUrl('obj_123','rent'),'/leieprodukt.html?produkt=obj_123');});
test('return links preserve category search subcategory and usage',()=>{const back='/utvalg.html?bruk=boligsalg&kategori=Sofaer&underkategori=Modulsofaer&sok=Kid#utvalg';const u=new URL(productPageUrl('obj_kid','rent',{returnTo:back,bruk:'boligsalg',prisbruk:'standard',oppsett:'saved-1'}),'https://konseptuell.invalid');assert.equal(u.searchParams.get('retur'),back);assert.equal(u.searchParams.get('oppsett'),'saved-1');assert.equal(u.searchParams.get('prisbruk'),'standard');});
test('catalogue return rejects external sites scripts and admin',()=>{for(const target of ['https://bad.example','//bad.example','javascript:alert(1)','/admin','/kjopsprodukt.html?produkt=x'])assert.equal(safeCatalogReturn(target,'buy'),'/kjop.html');});
test('legacy product parameters are removed from a catalogue return',()=>{assert.equal(safeCatalogReturn('/kjop.html?produkt=old&sok=stol','buy'),'/kjop.html?sok=stol');});
test('only the rental enquiry itself is used as an enquiry return destination',()=>{
 const href=productPageUrl('bed','rent',{returnTo:'/foresporsel.html'});
 assert.equal(new URL(href,'https://konseptuell.no').searchParams.get('retur'),'/foresporsel.html');
 assert.equal(safeCatalogReturn('/foresporsel.html?type=kjop#privat','rent'),'/foresporsel.html');
 assert.equal(safeCatalogReturn('https://elsewhere.test/foresporsel.html','rent'),'/utvalg.html');
 assert.equal(safeCatalogReturn('/foresporsel.html','buy'),'/kjop.html');
});
test('purchase cart links retain the selected product, setup and the canonical purchase return',async()=>{
 const {productReturnLabel}=await import('../public/product-page-model.js');
 const cart='/foresporsel.html?type=kjop';
 const url=new URL(productPageUrl('specific-colour','buy',{returnTo:cart,oppsett:'sofa-2'}),'https://konseptuell.invalid');
 assert.equal(url.searchParams.get('produkt'),'specific-colour');
 assert.equal(url.searchParams.get('oppsett'),'sofa-2');assert.equal(url.searchParams.get('retur'),cart);
 assert.equal(safeCatalogReturn(cart+'&extra=x#ignored','buy'),cart);
 assert.equal(safeCatalogReturn('https://external.invalid'+cart,'buy'),'/kjop.html');
 assert.equal(productReturnLabel(cart),'← Tilbake til forespørselen');
});
