import {escapeHtml} from './enquiry-email.mjs';
import {english} from '../public/en/translate.js';

export function englishReceipt(request) {
 const money = amount => Number.isFinite(amount) ? new Intl.NumberFormat('en-GB',{style:'currency',currency:'NOK'}).format(amount) : 'To be confirmed';
 const rows = request.lines.map(line => line.quantity + ' × ' + english(line.name) + ' — ' + money(line.total));
 const period = request.facts?.find(([label]) => label === 'Ønsket leieperiode')?.[1];
 const text = [
  'Hello ' + request.name + ',',
  'Thank you for your enquiry. We usually reply within one working day.',
  'Reference: ' + request.id,
  ...(period ? ['Rental dates: ' + period.replace(' til ',' to ')] : []),
  ...rows,
  ...(request.discount ? ['Discount: ' + money(request.discount.discount)] : []),
  ...(request.delivery ? ['Transport: ' + money(request.delivery.total)] : []),
  'Estimated total including VAT: ' + money(request.total),
  ...(request.comment ? ['Your notes: ' + request.comment] : []),
  'We will confirm availability, delivery and pricing in our quote. Sending this enquiry does not commit you to an order or payment.',
  'Reply to this email if you have any questions.',
  'Kind regards, Konseptuell'
 ];
 const html = '<!doctype html><html lang="en"><body><img src="cid:konseptuell-logo" width="180" alt="Konseptuell">' +
  text.map(line => '<p>' + escapeHtml(line) + '</p>').join('') + '</body></html>';
 return {subject:'Your enquiry – Konseptuell · ' + request.id,html,text:text.join('\n\n')};
}
