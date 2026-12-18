import {blockHidden,blockOrder,pageBlocks} from './content-layout.js';
import {contentHeroAttributes} from './content-hero-image.js?v=20261109';
import {renderContentGallery} from './content-gallery.js?v=heromobile20261109';
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arrow='<span aria-hidden="true">↗</span>';
export function renderContentPage(p){
 const action=(label,type,category,css='text-button',href='')=>!label||type==='none'?'':type==='request'?`<button type="button" class="${css}" data-custom-request>${e(label)} ${arrow}</button>`:type==='link'?`<a class="${css}" href="${e(href)}">${e(label)} ${arrow}</a>`:`<a class="${css}" href="/utvalg.html?bruk=${e(p.area)}&kategori=${e(category)}#utvalg">${e(label)} ${arrow}</a>`;
 const sections=`<section class="content-page-options"><h2>${e(p.sectionsTitle)}</h2>${p.sectionsIntro?`<p>${e(p.sectionsIntro)}</p>`:''}<div class="production-services">${p.sections.map(s=>`<article${s.image?' class="content-option-image"':''}>${s.image?`<img src="${e(s.image)}" alt="${e(s.imageAlt||s.heading)}" width="320" height="240" loading="lazy" decoding="async">`:""}<h3>${e(s.heading)}</h3><p>${e(s.text)}</p>${s.productLinks?.length?'<p>'+s.productLinks.map(link=>'<a href="'+e(link.href)+'"><u>'+e(link.label)+'</u></a>').join(' · ')+'</p>':''}${action(s.label,s.type,s.category,'text-button',s.href)}</article>`).join('')}</div></section>`;
 const venues=p.venueSections?.length?`<section class="content-page-options" aria-labelledby="messeVenuesTitle"><h2 id="messeVenuesTitle">Møbler til messe- og konferansearenaer i Oslo, på Romerike og Gardermoen</h2><p>Vi leverer på hele Østlandet og til nesten hele Norge ved større oppdrag. Levering og henting avtales ut fra arenaens adkomst, riggetider og regler for godshåndtering. Vi koordinerer ved behov med arrangørens logistikk. Transport og eventuell godshåndtering avklares i tilbudet. Du kan også hente og returnere selv på Strømmen etter avtale.</p><div class="production-services">${p.venueSections.map(s=>`<article><h3>${e(s.heading)}</h3><p>${e(s.text)}</p></article>`).join('')}</div></section>`:'';
 const parts={
 intro:`<section class="production-hero${p.kind==='choice'?' content-choice-hero':''}"><div><p class="eyebrow">${e(p.eyebrow)}</p><h1>${p.heading.split('\n').map(e).join('<br>')}</h1><p class="occasion-intro">${e(p.intro)}</p>${p.text?`<p>${e(p.text)}</p>`:''}${p.kind==='content'?`<div class="production-actions">${action(p.primaryLabel,p.primaryType,p.primaryCategory,'button dark')}${action(p.secondaryLabel,p.secondaryType,p.secondaryCategory)}</div>${p.note?`<p class="content-note">${e(p.note)}</p>`:''}`:''}</div>${p.kind==='content'?`<figure><img src="${e(p.image)}" ${contentHeroAttributes(p.image)} decoding="sync" width="1536" height="1024" loading="eager" fetchpriority="high" alt="${e(p.imageAlt)}">${p.caption?`<figcaption>${e(p.caption)}</figcaption>`:''}</figure>`:''}</section>${p.benefits?.length?`<div class="content-benefits">${p.benefits.map(t=>`<span>${e(t)}</span>`).join('')}</div>`:''}`,
 gallery:p.kind==='content'?renderContentGallery(p):'',
 sections:sections+venues,
 contact:`<aside class="content-contact"><div><h2>${e(p.contactTitle)}</h2><p>${e(p.contactText)}</p></div>${action(p.contactLabel,'request','Alle')}</aside>`,
 faq:`${p.faq.length?`<section class="content-faq"><h2>${e(p.faqTitle)}</h2>${p.faq.map(q=>`<details><summary>${e(q.question)}</summary><p>${e(q.answer)}</p></details>`).join('')}</section>`:''}`
 };
 const body=blockOrder(p.layout,pageBlocks).filter(k=>!blockHidden(p.layout,k)).map(k=>parts[k]).join('');
 return `<div class="content-page" data-page-template="${p.kind}"><a class="text-button" href="/">← Til forsiden</a>${body}</div>`;
}
