const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function offerFrame(s,r,content){
 return `<!doctype html><html lang="nb"><body style="margin:0;padding:20px 8px;font:14px/1.65 Arial,sans-serif;color:#50564b;background:#f4f2eb"><table role="presentation" style="max-width:680px;width:100%;margin:auto;border-collapse:collapse"><tr><td style="padding:0 0 20px;text-align:center"><img src="${s.logoSrc||'https://konseptuell.no/assets/konseptuell-leie-og-kjop-logo.png'}" width="320" alt="Konseptuell" style="width:320px;max-width:85%;height:auto"></td></tr><tr><td style="background:#fff;padding:28px 24px;border-radius:0 0 18px 18px"><h1 style="font:700 26px/1.3 Arial,sans-serif;color:#30352b;margin:0 0 24px">${content}<p style="margin:28px 0 12px">Med vennlig hilsen</p><p style="margin:0"><strong style="font-size:19px;color:#30352b">Andreas Bygdås</strong><br>922 46 713<br><a style="color:#526047" href="mailto:post@konseptuell.no">post@konseptuell.no</a><br><a style="color:#526047" href="https://konseptuell.no">konseptuell.no</a></p><p style="font-size:11px;color:#6d7366;margin:28px 0 0;overflow-wrap:anywhere">Referanse: ${e(r.id)}</p></td></tr></table></body></html>`;
}
export const heading=v=>`<h2 style="font:700 19px/1.4 Arial,sans-serif;margin:28px 0 14px;color:#30352b">${v}</h2>`;
export const priceRow=(label,value,total=false)=>`<tr><td style="padding:14px 16px;border-bottom:1px solid #e6e3db;${total?'font-weight:bold':''}">${label}</td><td style="padding:14px 16px;text-align:right;border-bottom:1px solid #e6e3db;white-space:nowrap;${total?'font-weight:bold;color:#526047':''}">${e(value)}</td></tr>`;

// The inline fallback stacks quantity under the details even when a mail app strips styles.
const desktopLines=`
 .rent-lines thead{display:table-header-group!important}
 .rent-lines .rent-photo{width:76px!important;padding:12px!important;vertical-align:middle!important}
 .rent-lines .rent-photo img{width:64px!important}
 .rent-lines .rent-info,.rent-lines .rent-qty{display:table-cell!important;padding:12px!important;line-height:1.65!important;border-bottom:1px solid #e6e3db!important}
 .rent-lines .rent-qty{text-align:right!important;font-weight:400!important}`;
const purchaseDesktop=`
 .purchase-lines{table-layout:fixed!important}
 .purchase-lines thead{display:table-header-group!important}
 .purchase-lines .purchase-photo{width:76px!important;padding:10px 6px!important;vertical-align:middle!important}
 .purchase-lines .purchase-photo img{width:64px!important}
 .purchase-lines .purchase-info,.purchase-lines .purchase-sum{display:table-cell!important;padding:10px 4px!important;line-height:1.65!important;border-bottom:1px solid #e6e3db!important}
 .purchase-lines .purchase-info{word-break:normal!important}
 .purchase-lines .purchase-details{display:block!important}
 .purchase-lines .purchase-sum{width:31%!important;padding:10px 6px!important;text-align:right!important;font-weight:bold!important}`;
export function productTable(rows,{purchase=false}={}){
 const rules=purchase?purchaseDesktop:desktopLines;
 const headers=purchase?`<th style="width:76px;padding:10px 6px">BILDE</th><th style="padding:10px 4px">PRODUKT</th><th style="width:31%;padding:10px 6px;text-align:right">SUM</th>`:
  `<th style="padding:12px">BILDE</th><th style="padding:12px">PRODUKT</th><th style="padding:12px;text-align:right">ANTALL</th>`;
 return `<style>@media screen and (min-width:521px){${rules}}</style>
 <!--[if mso]><style>${rules}</style><![endif]-->
 <table class="${purchase?'purchase':'rent'}-lines" width="100%" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;border:1px solid #e6e3db">
 <thead style="display:none"><tr style="background:#f6f4ed;color:#6d7366;font-size:12px;text-align:left">${headers}</tr></thead>
 <tbody>${rows}</tbody></table>`;
}
export function productRow(photo,info,value,{removed=false,purchase=false}={}){
 const prefix=purchase?'purchase':'rent';
 return `<tr${removed?' style="background:#faf7f5"':''}>
 <td class="${prefix}-photo" valign="top" style="width:54px;padding:12px 10px;border-bottom:1px solid #e6e3db">${photo}</td>
 <td class="${prefix}-info" style="display:block;padding:12px 8px 0 0;line-height:1.45;overflow-wrap:anywhere;word-break:break-word">${info}</td>
 <td class="${purchase?'purchase-sum':'rent-qty'}" style="display:block;padding:3px 8px 12px 0;font-weight:600;line-height:1.45;${purchase?'overflow-wrap:anywhere':'white-space:nowrap'};border-bottom:1px solid #e6e3db;${removed?'color:#858078':''}">${value}</td></tr>`;
}
