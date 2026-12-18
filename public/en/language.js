const initialHash = location.hash;
const englishPage = document.documentElement.lang === 'en';
function updateTarget(link) {
  const url = new URL(location.href);
  if (location.pathname === '/bekreft-nyhetsbrev.html') url.hash = initialHash;
  url.searchParams.delete('token');
  url.searchParams.set('lang', englishPage ? 'nb' : 'en');
  link.href = url.href;
}

document.addEventListener('click', event => {
  const link = event.target.closest('a.language-link');
  if (link) updateTarget(link);
},true);

if (englishPage) {
  const {english} = await import('./translate.js?v=attachmentprivacy1');
  const saved=document.getElementById('editorialEnglish');
  const translate=saved?(await import('./editorial.js')).editorialTranslator(JSON.parse(saved.textContent),new URL(location.href),english):english;
  const info = document.querySelector('#customerInfo');
  if (info) {
    const note = document.createElement('p');
    note.lang = 'en';
    note.translate = false;
    note.textContent = 'This is an automated English translation. Use the flags to read the original Norwegian text.';
    info.before(note);
  }
  const labels = ['placeholder','title','aria-label','alt'];
  const excluded = '.about-team-grid h3,.about-team-grid img,.mobile-price-switch,[data-price-gross],script,style,textarea,.proposal-confirmation dd,code,pre,[translate="no"],.language-link,[contenteditable]';
  const taxLabels = new Map();
  function translateText(node) {
    const parent = node.parentElement;
    if (!parent || parent.closest(excluded) || !node.data.trim()) return;
    const priceButton = parent.closest('button[data-price-mode]');
    if (priceButton && /^(?:inkl|ekskl)\. mva\.$/i.test(node.data.trim())) {
      node.data = priceButton.dataset.priceMode === 'incl' ? 'Incl. VAT' : 'Excl. VAT';
      return;
    }
    if (parent.tagName === 'OPTION' && !parent.hasAttribute('value')) parent.value = parent.value;
    if (parent.closest('[data-price-caption],.rate-caption,.sale-price,.sale-card,#catalogUsageHelp,.cart-period-price,.sale-catalog-heading,.recommendation-card') && /inkl\. mva\.|ekskl\. mva\./i.test(node.data)) taxLabels.set(node,node.data);
    const value = translate(node.data,parent);
    if (value !== node.data) node.data = value;
  }
  function translateLabels(element) {
    if (element.matches('.language-link,.about-team-grid img,.about-team-grid h3')) return;
    for (const name of labels) {
      const original = element.getAttribute(name);
      if (!original) continue;
      const value = translate(original,element);
      if (original !== value) element.setAttribute(name,value);
    }
  }
  function translateTree(root) {
    if (root.nodeType === Node.TEXT_NODE) return translateText(root);
    if (root.nodeType !== Node.ELEMENT_NODE || root.matches(excluded)) return;
    translateLabels(root);
    const walker = document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) translateText(walker.currentNode);
    root.querySelectorAll('[placeholder],[title],[aria-label],[alt]').forEach(translateLabels);
  }
  const observe = () => observer.observe(document.documentElement,{
    subtree:true,childList:true,characterData:true,attributeFilter:labels
  });
  const observer = new MutationObserver(records => {
    observer.disconnect();
    try {
      for (const record of records) {
        if (record.type === 'attributes') translateLabels(record.target);
        else if (record.type === 'characterData') translateText(record.target);
        else record.addedNodes.forEach(translateTree);
      }
    } finally { observe(); }
  });
  const taxObserver = new MutationObserver(() => {
    const excludeVat = document.documentElement.dataset.priceMode === 'excl';
    for (const [node,source] of taxLabels) {
      if (!node.isConnected) { taxLabels.delete(node); continue; }
      const caption = source.replace(/(?:ekskl|inkl)\. mva\./ig,excludeVat ? 'ekskl. mva.' : 'inkl. mva.');
      const value = english(caption);
      if (node.data !== value) node.data = value;
    }
  });
  taxObserver.observe(document.documentElement,{attributeFilter:['data-price-mode']});
  translateTree(document.documentElement);
  observe();
}

// Show a keyboard cue only during Tab navigation, never on focus restored after a tap.
document.addEventListener('keydown', event => {
  if (event.key === 'Tab') document.documentElement.setAttribute('data-tab-navigation','');
}, true);
document.addEventListener('pointerdown', () => document.documentElement.removeAttribute('data-tab-navigation'), true);

const mobileFlags = document.querySelector('header .header-tools .language-link');
if (mobileFlags && typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal) {
  const narrow = matchMedia('(max-width:640px)');
  const sheet = document.createElement('dialog');
  sheet.className = 'language-sheet';
  sheet.setAttribute('translate','no');
  sheet.setAttribute('aria-labelledby','language-heading');
  const heading = englishPage ? 'Select language' : 'Velg språk';
  sheet.innerHTML = '<button type="button" autofocus aria-label="'+(englishPage?'Close':'Lukk')+'"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 5L19 19M5 19L19 5"/></svg></button><h2 id="language-heading">'+heading+'</h2>';
  document.body.append(sheet);
  const close = () => sheet.close();
  sheet.querySelector('button').onclick = close;
  sheet.addEventListener('click', e => {if(e.clientX < sheet.getBoundingClientRect().left) close()});
  for (const [code,flag,label] of [['nb','no','Norsk'],['en','gb','English']]) {
    const selected = (code==='en')===englishPage;
    const row = document.createElement(selected?'button':'a');
    row.lang=code;
    row.className='language-link';
    row.innerHTML='<span class="flag '+flag+'" aria-hidden="true"></span>'+label;
    if(selected){
      row.setAttribute('aria-current','true');
      row.onclick=close;
      row.innerHTML+='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12l5 5L20 6"/></svg>';
    }else{row.href=mobileFlags.href;row.hreflang=code}
    sheet.append(row);
  }
  function syncFlags(){
    mobileFlags.setAttribute('aria-label',narrow.matches?heading:mobileFlags.title);
    if(narrow.matches) mobileFlags.setAttribute('aria-haspopup','dialog');
    else { mobileFlags.removeAttribute('aria-haspopup'); close(); }
  }
  narrow.addEventListener('change',syncFlags);
  syncFlags();
  mobileFlags.addEventListener('click',e=>{
    if(!narrow.matches)return;
    e.preventDefault();
    document.dispatchEvent(new Event('header-tools-opening'));
    sheet.showModal();
  });
}
