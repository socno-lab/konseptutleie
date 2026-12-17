import {english} from '../public/en/translate.js';
import {siteOrigin} from '../public/page-schema.js';

export const eventPath = '/anledning.html?bruk=messe&anledning=messe';
export const englishEventPath = eventPath+'&lang=en';
export const englishEventHeading = 'Event furniture rental in Oslo';
export const eventAlternates = [['nb',eventPath],['en',englishEventPath],['x-default',eventPath]]
  .map(([lang,path])=>`<link rel="alternate" hreflang="${lang}" href="${siteOrigin+path.replaceAll('&','&amp;')}">`).join('');

export function eventModel(model,language) {
  if (model.canonical!==eventPath) return model;
  if (language!=='en') return {...model,eventAlternates};
  return {...model,eventAlternates,englishEvent:true,canonical:englishEventPath,
    title:englishEventHeading+' | Exhibitions & conferences | Konseptuell',
    description:'Hire furniture for events, exhibitions and conferences in Oslo and Lillestrøm. Choose lounge sets, tables and seating with delivery and styling by arrangement.'};
}

// Only process escaped text in the shared event template. Leave all URLs,
// gallery controls, product IDs and structured data intact.
export function eventMarkup(html) {
  const translate=value=>{
    const source=value.replaceAll('&amp;','&').replaceAll('&#39;',"'").replaceAll('&quot;','"');
    const result=english(source);
    if (source===result) return value;
    return result.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  };
  return html.replace(/>([^<>]+)</g,(_,text)=>'>'+translate(text)+'<')
    .replace(/( (?:aria-label|alt|title)=")([^"]*)"/g,(_,start,text)=>start+translate(text)+'"');
}
