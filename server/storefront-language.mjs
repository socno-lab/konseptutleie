const pages = new Set([
  '/', '/utvalg.html', '/leieprodukt.html', '/kjop.html', '/kjopsprodukt.html',
  '/foresporsel.html', '/tilpasset-foresporsel.html', '/anledning.html',
  '/om-oss', '/midlertidig-moblering.html', '/kundeinfo.html',
  '/aksepter-tilbud.html', '/bekreft-nyhetsbrev.html', '/en/'
]);

export function storefrontLanguage(req, res, url, secure) {
  if (!pages.has(url.pathname) || !['GET','HEAD'].includes(req.method)) return null;
  const chosen = url.pathname === '/en/' ? 'en' : url.searchParams.get('lang');
  if (chosen === 'en' || chosen === 'nb') {
    const cookie = chosen === 'en' ? 'en' : 'nb; Max-Age=0';
    res.setHeader('Set-Cookie', 'konsept_language=' + cookie + '; Path=/; SameSite=Lax; HttpOnly' + (secure ? '; Secure' : ''));
    return chosen;
  }
  return /(?:^|;\s*)konsept_language=en(?:;|$)/.test(req.headers.cookie || '') ? 'en' : 'nb';
}

export function languageMarkup(source, url, language) {
  const english = language === 'en';
  const target = new URL(url);
  const code = english ? 'nb' : 'en';
  const label = english ? 'Norsk' : 'English';
  if (url.pathname === '/en/') target.pathname = '/';
  target.searchParams.delete('token');
  target.searchParams.set('lang', code);
  const href = (target.pathname + target.search).replaceAll('&','&amp;').replaceAll('"','&quot;');
  const flags = `<a class="language-link" href="${href}" hreflang="${code}" lang="${code}" aria-label="${label}" title="${label}"><span class="flag gb" aria-hidden="true"></span><span class="flag no" aria-hidden="true"></span></a>`;
  const tools = '<div class="header-tools">';
  let html = source.toString();
  if (html.includes(tools)) html = html.replace(tools, () => tools + flags);
  else html = html.replace(/<body\b[^>]*>/, tag => tag + '<div class="language-only">' + flags + '</div>');
  if (english && url.pathname === '/') {
    const link = '<a href="/en/">Event furniture rental in Oslo</a>';
    html = html.replace('<p class="home-delivery-compact">', '<p class="home-delivery-compact">' + link + ' · ');
  }
  if (english) html = html.replace('<html lang="nb"', '<html lang="en"');
  const script = '<script type="module" src="/en/language.js"></script>';
  return html.replace('</head>', '<link rel="stylesheet" href="/en/home-menu.css">' + script + '</head>');
}
