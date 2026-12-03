const origin = 'https://konseptuell.no';
const pages = {
  rent: ['Møbler til leie', '/utvalg.html'],
  buy: ['Kjøp møbler', '/kjop.html'],
  proposal: ['Be om et forslag', '/tilpasset-foresporsel.html'],
  about: ['Om Konseptuell', '/om-oss'],
  contact: ['Kontakt og henting', '/om-oss#kontakt'],
  rental_terms: ['Leiebetingelser', '/kundeinfo.html#leiebetingelser'],
  purchase_terms: ['Kjøpsvilkår', '/kundeinfo.html#kjopsvilkar'],
  privacy: ['Personvern', '/kundeinfo.html#personvern']
};

export const guideTool = {
  name: 'find_site_page',
  description: 'Find the official Konseptuell page for rentals, purchases, enquiries, contact information or terms.',
  inputSchema: {type: 'object', properties: {topic: {type: 'string', enum: Object.keys(pages)}}, required: ['topic'], additionalProperties: false},
  annotations: {readOnlyHint: true, openWorldHint: false}
};

export function findPage(args) {
  if (!args || typeof args.topic !== 'string' || !Object.hasOwn(pages, args.topic) || Object.keys(args).length !== 1) {
    throw new Error('Choose one of the listed topics.');
  }
  const [title, path] = pages[args.topic];
  return {title, url: origin + path};
}

export function siteGuide() {
  const links = Object.values(pages).map(([title, path]) => '- [' + title + '](' + origin + path + ')');
  return ['# Konseptuell', '', '> Møbler, interiør og dekor til leie og kjøp fra Konsept Boligstyling AS.', '',
    'Velg møbler til boligfoto, messer, bedrifter, fest og produksjoner. Send en uforpliktende forespørsel med ønsket periode og antall. Tilgjengelighet, pris og transport bekreftes i tilbudet.', '',
    '## Utvalg og kundeinformasjon', '', ...links, '',
    'Kontakt oss på post@konseptuell.no eller +47 92 24 67 13. Henting og retur avtales på forhånd ved lageret i Segelckes vei 15, 2010 Strømmen.', ''].join('\n');
}

if (typeof window !== 'undefined' && typeof navigator.modelContext?.registerTool === 'function') {
  navigator.modelContext.registerTool({...guideTool, execute: async args => ({
    content: [{type: 'text', text: JSON.stringify(findPage(args))}]
  })});
}
