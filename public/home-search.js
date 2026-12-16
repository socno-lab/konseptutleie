import {readInitialCatalog} from './catalog-card-markup.js?v=images20261215joins2';
import {buildHeaderCatalog, searchHeaderCatalog, searchHeaderCategories} from './header-catalog-model.js?v=images20261215joins2senzohyggen';
import {favoriteRentalHref} from './favorite-rental-href.js';
import {configureSiteSettings, imageUrl} from './site-settings.js?v=produktvalg2';

const form = document.querySelector('.home-product-search');
if (form) mountSearch(form);

function mountSearch(form) {
  const input = form.elements.sok;
  const panel = document.createElement('div');
  panel.className = 'home-search-results';
  panel.id = 'homeSearchResults';
  panel.hidden = true;
  form.after(panel);
  input.setAttribute('aria-controls', panel.id);
  input.autocomplete = 'off';
  const status = document.createElement('span');
  status.className = 'sr-only';
  status.setAttribute('role', 'status');
  panel.after(status);
  let catalog, timer, revision = 0;

  async function loadCatalog() {
    const initial = readInitialCatalog(document);
    const data = initial || await fetch('/api/catalog', {signal: AbortSignal.timeout(12000)}).then(response => {
      if (!response.ok) throw new Error('catalog');
      return response.json();
    });
    if (!Array.isArray(data.products)) throw new Error('catalog');
    configureSiteSettings(data.settings);
    return buildHeaderCatalog(data.products);
  }

  function close() {
    ++revision;
    clearTimeout(timer);
    panel.hidden = true;
    status.textContent = '';
  }

  function makeRow(entry, category) {
    const row = document.createElement('div');
    row.className = 'home-search-row';
    if (!category && entry.image && imageUrl(entry.image)) {
      const img = document.createElement('img');
      img.src = entry.image;
      img.alt = '';
      row.append(img);
    }
    const copy = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = entry.title;
    copy.append(name);
    const links = document.createElement('div');
    for (const [label, href] of [
      [category ? 'Se alle til leie' : 'Se for leie', entry.rentHref && favoriteRentalHref(entry.rentHref)],
      [category ? 'Se alle til kjøp' : 'Se for kjøp', entry.buyHref]
    ]) {
      if (!href) continue;
      const link = document.createElement('a');
      link.href = href;
      link.textContent = label;
      link.setAttribute('aria-label', label + ': ' + entry.title);
      links.append(link);
    }
    copy.append(links);
    row.append(copy);
    return row;
  }

  async function show(query, version) {
    let entries;
    try {
      catalog ??= loadCatalog().catch(error => { catalog = null; throw error; });
      entries = await catalog;
    } catch {
      if (version !== revision) return;
      panel.textContent = 'Trykk Enter for å søke i produktoversikten.';
      panel.hidden = false;
      return;
    }
    if (version !== revision) return;
    const categories = searchHeaderCategories(entries, query);
    const products = searchHeaderCatalog(entries, query, 8);
    panel.replaceChildren(...categories.map(c => makeRow(c, true)), ...products.map(p => makeRow(p, false)));
    if (!panel.childElementCount) panel.textContent = 'Ingen treff. Prøv et annet søkeord.';
    panel.hidden = false;
    status.textContent = products.length || categories.length ? 'Søkeforslag er tilgjengelige.' : 'Ingen treff.';
  }

  function schedule() {
    close();
    const query = input.value.trim();
    if (query) timer = setTimeout(show, 120, query, revision);
  }
  input.addEventListener('input', schedule);
  input.addEventListener('focus', schedule);
  function outside(target) { return !form.contains(target) && !panel.contains(target); }
  document.addEventListener('pointerdown', event => { if (outside(event.target)) close(); });
  document.addEventListener('focusin', event => { if (outside(event.target)) close(); });
  form.parentElement.addEventListener('keydown', event => {
    if (event.key === 'Escape') { input.focus(); close(); }
    if (event.key === 'ArrowDown' && event.target === input && !panel.hidden) {
      const first = panel.querySelector('a');
      if (first) { event.preventDefault(); first.focus(); }
    }
  });
  window.addEventListener('pagehide', close);
}
