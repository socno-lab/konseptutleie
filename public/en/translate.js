import {dictionary} from './dictionary.js';

const terms = {
 'til leie':'for hire','varer':'items','vare':'item','nye varer på bestilling':'new items to order',
 'nytt produkt':'new product','finnes i':'available in','kryssfiner':'plywood','merke':'brand',
 'formål':'occasion','oppsettet på bildet':'layout shown','valg til messe, stand og event':'options for trade fairs and events',
 'valg til':'options for','messe, stand og event':'trade fairs and events','priser':'prices',
 'har':'have','vi har':'we have','totalt, hvorav':'in total, of which','er ledige nå':'are available now',
 'kan legges til':'can be added','tekstilpakke til':'textile package for','påbegynte':'started',
 'tillegg':'extra','prisen kommer i tillegg til lenestolen':'charged separately from the armchair',
 'konsept boligstyling på':'Konsept Boligstyling on','org.nr.':'company no.', 'åpne':'open',
 'leiepriser':'rental rates','utvalg':'collection','tilbake til utvalget':'back to the collection',
 'til utleie':'available for hire','sertifisert':'certified','gummitre':'rubberwood','teddytrekk':'teddy upholstery','modulsofa':'modular sofa','midtmodul':'middle module','endemodul':'end module','hjørnemodul':'corner module',
 'sofaer':'sofas','sofagruppe':'sofa set','hjørnesofa':'corner sofa','lenestol':'armchair','loungestol':'lounge chair',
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
 'moduler':'modules','moduler til utleie':'modules for hire','på lager':'in stock','utleid':'on rent',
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
  if (text.includes('inkl. mva.') || text.includes('ekskl. mva.')) {
    const translated = text.replace(/inkl\. mva\./g,'incl. VAT').replace(/ekskl\. mva\./g,'excl. VAT');
    if (/^\s*(?:[0-9., ]+ kr )?(?:inkl|ekskl)\. mva\.\s*$/.test(text)) return translated;
  }
  if (/^Konsept Boligstyling på /.test(text)) return text.replace(' på ',' on ');
  if (/^Konsept Boligstyling/.test(text.trim())) return text.replace('Org.nr.', 'Company no.');
  if (/Segelckes vei|Gimleveien|Konsept Boligstyling AS|@|https?:/.test(text)) return text;
  const key = text.trim().replace(/\s+/g,' ').toLowerCase();
  const parts = text.match(/^(\s*(?:← |\d+\. )?)(.+?)(\s*\(\d+\)|\s*[*↗]|\s*)$/);
  if (parts && phrases.has(parts[2].toLowerCase())) return parts[1]+translatePart(parts[2])+parts[3];
  if (phrases.has(key)) return translatePart(text);
  return text.split(/(\s+[·|–]\s+|(?<=[.!?])\s+|\s+[*↗]$|\n)/).map(translatePart).join('');
}
