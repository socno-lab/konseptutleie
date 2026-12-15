// Only fixed action names enter the audit log. Paths, form input and session identifiers stay out.
const routes = new Map([
 ['POST /api/admin/setup','admin.setup'], ['POST /api/admin/login','admin.password-check'],
 ['POST /api/admin/login/verify','admin.code-check'], ['PUT /api/admin/password','admin.password-change'],
 ['POST /api/styling/invite','stylist.invite'], ['POST /api/styling/disable','stylist.disable'],
 ['PUT /api/admin/catalog','catalog.update'], ['PUT /api/admin/site-settings','site.settings'],
 ['PUT /api/admin/discounts','discount.update'], ['POST /api/admin/trash/purge','trash.purge'],
 ['POST /api/admin/media/filenames','media.rename'], ['POST /api/admin/media','media.upload'], ['POST /api/admin/media/trash','media.trash'],
 ['POST /api/admin/media/restore','media.restore'], ['POST /api/admin/enquiry-mail/retry','mail.retry']
]);
export function securityAction(method,path){
 const action=routes.get(method+' '+path);
 if(action||method!=='POST')return action;
 const order=path.match(/^\/api\/admin\/enquiries\/[a-f0-9-]{36}\/(save|defer|offer|accept|confirmation|cancel|complete|stop-follow-up|read-link)$/);
 if(order)return 'order.'+order[1];
 if(/^\/api\/admin\/manual-enquiries\/[a-f0-9-]{36}\/close$/.test(path))return 'manual.close';
 const product=path.match(/^\/api\/admin\/products\/[a-z0-9_-]+\/(trash|restore)$/);
 if(product)return 'product.'+product[1];
}
