import {dictionary} from './dictionary.js?v=attachmentprivacy1';

const terms = {
 'til leie':'for hire','varer':'items','vare':'item','nye varer på bestilling':'new items to order',
 'nytt produkt':'new product','finnes i':'available in','kryssfiner':'plywood','merke':'brand',
 'formål':'occasion','oppsettet på bildet':'Layout shown','valg til messe, stand og event':'options for trade fairs and events',
 'valg til':'options for','messe, stand og event':'trade fairs and events','priser':'prices',
 'har':'have','vi har':'we have','totalt, hvorav':'in total, of which','er ledige? nå':'are available now',
 'kan legges til':'can be added','tekstilpakke til':'textile package for','påbegynte':'started',
 'tillegg':'extra','prisen kommer i tillegg til lenestolen':'charged separately from the armchair',
 'konsept boligstyling på':'Konsept Boligstyling on','org.nr.':'company no.', 'åpne':'open',
 'leiepriser':'rental rates','utvalg':'collection','tilbake til utvalget':'back to the collection',
 'til utleie':'available for hire','sertifisert':'certified','gummitre':'rubberwood','teddytrekk':'teddy upholstery','modulsofa':'modular sofa','midtmodul':'centre module','endemodul':'end module','hjørnemodul':'corner module',
 'sofa':'sofa','sofaer':'sofas','sofagruppe':'sofa set','hjørnesofa':'corner sofa','lenestol':'armchair','loungestol':'lounge chair',
 'spisestol':'dining chair','barstol':'bar stool','barkrakk':'bar stool','krakk':'stool','puff':'pouffe',
 'stoler':'chairs','stol':'chair','sofabord':'coffee table','ståbord':'cocktail table','barbord':'bar table',
 'spisebord':'dining table','sidebord':'side table','bord':'table','nattbord':'bedside table','teppe':'rug',
 'bordlampe':'table lamp','gulvlampe':'floor lamp','lampe':'lamp','lysestake':'candle holder','pute':'cushion',
 'puter':'cushions','pledd':'throw','speil':'mirror','reol':'shelving unit','hylle':'shelf','tv-benk':'TV unit',
 'eikefiner':'oak veneer','eikefinér':'oak veneer','eik':'oak','ask':'ash','heltre':'solid wood','tre':'wood',
 'metall':'metal','jern':'iron','stål':'steel','marmor':'marble','messing':'brass','ull':'wool','bomull':'cotton',
 'papirsnor':'paper cord','flettet':'woven','kunstig':'artificial','plante':'plant','grønn':'green','blå':'blue',
 'rød':'red','grå':'grey','sort':'black','svart':'black','hvit':'white','hvitpigmentert':'whitewashed',
 'lys':'light','mørk':'dark','brun':'brown','natur':'natural','sennep':'mustard','sand':'sand',
 'rundt':'round','rund':'round','med':'with','og':'and','stk':'pcs','døgn':'days','dager':'days',
 'moduler':'modules','moduler til utleie':'modules for hire','på lager':'in stock','utleid':'rented out',
 'leiepris':'rental price','leiesum':'rental total','tilvalg':'extras','leieperiode':'rental period',
 'tilgjengelig':'available','valgfritt':'optional','inkl. mva.':'incl. VAT','ekskl. mva.':'excl. VAT',
 'eks. mva.':'excl. VAT','uten mva.':'excl. VAT','pr. døgn':'per day','uke':'week','måned':'month',
 'treff på':'results for','vis alle':'view all','produkter':'products','produkt':'product','farger':'colours',
 'størrelser':'sizes','velg antall':'choose quantity','se detaljer om':'view details for','fra':'from'
};
const fragments = new Map(Object.entries(terms));
const words = [...fragments.keys()].sort((a,b)=>b.length-a.length).map(key=>key.replaceAll('.','\\.'));
const match = new RegExp('(?<![\\p{L}\\p{N}])('+words.join('|')+')(?![\\p{L}\\p{N}])','giu');
const phrases = new Map(Object.entries(dictionary).map(([a,b])=>[a.toLowerCase(),b]));
function translatePart(text) {
  const key = text.trim().replace(/\s+/g,' ');
  if (!key || !/[a-zæøå]/i.test(key) || key.includes('@') || key.includes('://')) return text;
  const translated = Object.hasOwn(dictionary,key) ? dictionary[key] : phrases.get(key.toLowerCase());
  if (translated) return text.replace(text.trim(),()=>translated);
  return text.replace(match, word=>fragments.get(word.toLowerCase()) ?? word);
}
export function english(text) {
  if (!text) return text;
  const exact = text.trim().replace(/\s+/g,' ');
  if (Object.hasOwn(dictionary,exact)) return text.replace(text.trim(),()=>dictionary[exact]);
  if (text.startsWith(' · ')) return ' · ' + english(text.slice(3));
  const scope = exact.match(/^Du ser leiepriser for (.+)$/i);
  if (scope) return 'Rental rates for ' + english(scope[1]);
  const unavailable = exact.match(/^Vi har ingen ferdige pakker for (.+?)\. Velg et annet formål for å se tilgjengelige pakker og tjenester\.$/i);
  if (unavailable) return 'There are no ready-made packages for ' + english(unavailable[1]).toLowerCase() + '. Choose another occasion to see available packages and services.';
  const receipt = exact.match(/^Forespørselen er registrert\. En kopi sendes til (.+)\. Vi svarer normalt innen én virkedag\.$/);
  if (receipt) return 'We’ve received your enquiry. A copy will be sent to '+receipt[1]+'. We usually reply within one working day.';
  if (exact.startsWith('Referanse: ')) return text.replace('Referanse:', 'Reference:');
  if (exact.startsWith('Valgt: ')) return 'Selected: '+english(exact.slice(7));
  if (exact.endsWith(' – utleid nå')) return english(exact.slice(0,-' – utleid nå'.length))+' – currently rented out';
  if (exact.includes(' · ') || exact.includes(' | ')) {
    return text.split(/(\s+[·|]\s+)/).map((s,i)=>i%2?s:english(s)).join('');
  }
  const label = exact.match(/^(Se detaljer om |Se |Færre |Flere |Kjøp |Lei |Velg farge |Velg størrelse |Valgt antall |Valgt oppsett: |Antall |Bygg modulsofa |Bygg |Lagre som favoritt: |Fjern fra favoritter: |Legg til i favoritter: |Merke: |\/ |Vis bilde \d+: |\d+ × )(.+)$/);
  if (label) {
    const prefix = {
      'Se detaljer om ':'View details for ', 'Se ':'View ', 'Færre ':'Decrease quantity of ',
      'Flere ':'Increase quantity of ', 'Kjøp ':'Buy ', 'Lei ':'Rent ', 'Velg farge ':'Choose colour ',
      'Velg størrelse ':'Choose size ', 'Valgt antall ':'Selected quantity for ', 'Antall ':'Quantity for ',
      'Bygg modulsofa ':'Build modular sofa ', 'Bygg ':'Build ', 'Lagre som favoritt: ':'Save as a favourite: ',
      'Fjern fra favoritter: ':'Remove from favourites: ', 'Legg til i favoritter: ':'Add to favourites: ',
      'Merke: ':'Brand: ', 'Valgt oppsett: ':'Selected layout: '
    }[label[1]] ?? label[1].replace('Vis bilde','Show image');
    return text.replace(text.trim(),()=>prefix+english(label[2]));
  }
  const formatted = text
    .replace(/^(\d+) valg i utvalget$/, '$1 items in the collection')
    .replace(/^(\d+) valg til bedrift$/, '$1 options for businesses')
    .replace(/^Vi har (\d+) pakker totalt\.$/, '$1 packages in total.')
    .replace(/^(\d+) pakker til utleie$/, '$1 packages for hire')
    .replace(/^(\d+) pakker kan legges til$/, 'Add up to $1 packages')
    .replace(/^(\d+) stk\. kan legges til$/, 'Add up to $1')
    .replace(/per (stol|bord|sofa|hylle) \/ påbegynte 30 dager/g, (_,item)=>'per '+terms[item]+' for each 30-day period or part thereof')
    .replace(/^Vi har (\d+) stk\. totalt\. Ingen er ledige nå\./, 'None of $1 available now.')
    .replace(/^(\d+) kan velges$/, 'Up to $1 available')
    .replace(/^(\d+) valg til boligfoto og visning$/i, '$1 options for home staging')
    .replace(/^Forstørr illustrasjon (\d+) av borddekking$/, 'Enlarge table setting illustration $1')
    .replace(/^Illustrasjon (\d+) av et mulig uttrykk for borddekking$/, 'Sample table setting $1')
    .replace(/^Viser (\d+) av (\d+) produkter$/, 'Showing $1 of $2 products')
    .replace(/^Vis (\d+) flere$/, 'Show $1 more')
    .replace(/^Vi har (\d+) stk\. totalt, hvorav (\d+) er ledige? nå\./, '$2 of $1 available now.')
    .replace(/(\d+) stk\. til utleie/g, '$1 available for hire')
    .replace(/første 30 dager/gi,'first 30 days')
    .replace(/\/ døgn/g,'/ day')
    .replace(/inkl\. mva\./gi,'incl. VAT').replace(/ekskl\. mva\./gi,'excl. VAT');
  if (formatted !== text) return english(formatted);
  if (/^Konsept Boligstyling på /.test(text)) return text.replace(' på ',' on ');
  if (/^Konsept Boligstyling/.test(text.trim())) return text.replace('Org.nr.', 'Company no.');
  if (/Segelckes vei|Gimleveien|Konsept Boligstyling AS|@|https?:/.test(text)) return text;
  const key = text.trim().replace(/\s+/g,' ').toLowerCase();
  const parts = text.match(/^(\s*(?:← |\d+\. )?)(.+?)(\s*\(\d+\)|\s*[*↗]|\s*)$/);
  if (parts && phrases.has(parts[2].toLowerCase())) return parts[1]+translatePart(parts[2])+parts[3];
  if (phrases.has(key)) return translatePart(text);
  return text.split(/(\s+[·|–]\s+|(?<=[.!?])\s+|\s+[*↗]$|\n)/).map(translatePart).join('');
}
