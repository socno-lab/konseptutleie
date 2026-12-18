import {aboutMain} from '../public/information-view.js';
export {aboutTeam} from '../public/information-view.js';
export function aboutPageHtml(source,page){
 const head=source.slice(0,source.indexOf('</head>'));
 const shell=source.slice(source.indexOf('</head>')+7,source.indexOf('<main'))
 .replace(/<body\b[^>]*>/,'<body class="about-page">')
 .replace(/<button\b([^>]*class="bag"[^>]*)>([\s\S]*?)<\/button>/,(_,attrs,content)=>'<a '+attrs.replace(/id="openCart"/,'href="/foresporsel.html"')+'>'+content+'</a>');
 const footer=(source.match(/<footer\b[\s\S]*?<\/footer>/)?.[0]||'').replace('<div class="footer-contact">','<div class="footer-contact" id="kontakt">').replace('<span id="year"></span>',String(new Date().getFullYear())).replace('</footer>','<nav class="customer-links" aria-label="Vilkår og personvern"><a href="/kundeinfo.html#leiebetingelser">Leiebetingelser</a><a href="/kundeinfo.html#kjopsvilkar">Kjøpsvilkår</a><a href="/kundeinfo.html#personvern">Personvern</a><a href="/kundeinfo.html#informasjonskapsler">Informasjonskapsler</a></nav></footer>');
 return head+'<link rel="stylesheet" href="/about-page.css?v=about20261107"></head>'+shell+
 aboutMain(page)+footer+'</body></html>';
}
