import {decorHeading} from './catalog-intro.js?v=decorbrand20261126';
const rentalCategoryDescriptions={
 'bord':'Lei spisebord, sofabord, sidebord og ståbord til messer, arrangementer og boligfoto. Velg bord som passer arealet og antall gjester, og be om et tilbud.',
 'stoler':'Lei spisestoler, barstoler, loungestoler og puffer til messer, selskaper og boligfoto. Se utvalget, velg antall og send en uforpliktende forespørsel.',
 'sofaer':'Lei sofaer og modulsofaer til loungeområder, messestander, venterom og boligfoto. Velg størrelse og oppsett, og be om et tilbud for ønsket leieperiode.',
 'senger':'Lei senger til gjester, midlertidig overnatting og boligfoto. Se modeller, mål og tilvalg, og send en uforpliktende forespørsel for ønsket periode.',
 'utemøbler':'Lei hagestoler, hagebord og utesofaer til terrassen, sommerfesten eller arrangementet. Velg møbler og antall, og be om et tilbud for ønsket leieperiode.',
 'servise':'Lei servise og glass til bryllup, selskaper og arrangementer. Fortell oss om antall gjester og ønsket borddekking, så avklarer vi innhold og pris.',
 'pakker':'Lei ferdige møbelpakker til lounge, mingling og venteområder. Se møbler og tilvalg i hver pakke, og send en forespørsel for ønsket antall og leieperiode.',
 'bilder':'Lei bilder og bildevegger til boligfoto, arbeidsplasser og arrangementer. Finn et uttrykk som passer rommet, og be om et uforpliktende tilbud.',
 'hyller':'Lei hyller, reoler og klesstativer til messestander, arbeidsplasser og boligfoto. Se mål og materialer, og be om et tilbud for ønsket leieperiode.',
 'belysning':'Lei bordlamper og gulvlamper til loungeområder, messestander, arbeidsplasser og boligfoto. Finn belysning som passer uttrykket, og be om et tilbud.',
 'tepper':'Lei tepper til loungeområder, messestander og boligfoto. Se størrelser, farger og materialer, og finn et teppe som samler møblene i rommet.',
 'kunstige planter':'Lei kunstige planter til messestander, kontorer, loungeområder og boligfoto. Velg høyde og uttrykk, og send en uforpliktende forespørsel.',
 'kunstige blomster':'Lei kunstige blomster til borddekking, boligfoto og arrangementer. Fortell oss om ønsket uttrykk, så avklarer vi sammensetning og pris i tilbudet.',
 'styling':'Få hjelp med styling og sesongdekor. Se ferdig pyntede juletrær, eller be om et forslag tilpasset lokalet, anledningen og ønsket uttrykk.',
 'speil':'Lei speil til boligfoto, visning og innredning av midlertidige rom. Se størrelser og utførelser, og be om et tilbud for ønsket leieperiode.',
 'skap':'Lei skap til boligfoto, messestander og midlertidig innredning. Se mål, materialer og utførelser, og send en uforpliktende forespørsel.',
 'annet':'Lei romdelere og andre møbler som kompletterer messestanden, loungeområdet eller rommet. Se utvalget og be om et tilbud for ønsket leieperiode.'
};
function rentalCategoryDescription(label){const intro=(rentalCategoryDescriptions[label.toLocaleLowerCase('nb-NO')]||'Lei '+label.toLocaleLowerCase('nb-NO')+' til event, messe og midlertidige rom.').split('. ')[0];return intro+'. Se oppgitte fastpriser og beregn leiesummen på nett for valgt bruk og periode. Større oppdrag prises individuelt.';}
export function catalogMetadata(path,buy,housing,category,validCategory,categoryLabel){
  const h1=buy?(validCategory?'Kjøp '+categoryLabel(category).toLocaleLowerCase('nb-NO'):'Kjøp møbler og interiør'):validCategory?(category==='Dekor'?decorHeading:category==='Pakker'?'Loungepakker og ferdige møbelpakker':categoryLabel(category)+' til leie'):housing?'Møbelleie ved boligsalg':'Møbler til leie';
  return {status:200,h1,title:h1+' | Konseptuell',description:buy?(validCategory?'Kjøp '+categoryLabel(category).toLocaleLowerCase('nb-NO')+' fra vårt salgssortiment. Send en uforpliktende forespørsel; pris og levering bekreftes i tilbudet.':'Se nye møbler og interiør fra salgssortimentet. Send en kjøpsforespørsel; pris og levering avklares før bekreftelse.'):category==='Dekor'?'Dekor til større møbelleveranser og stylingoppdrag. Vi setter sammen vaser, lysestaker, coffee table-bøker og dekor. Enkeltdekor leies ikke ut separat.':housing?'Lei enkeltmøbler til boligfoto og visning til oppgitte fastpriser. Velg datoer og beregn leiesummen på nett. Større oppdrag prises individuelt.':validCategory?rentalCategoryDescription(categoryLabel(category)):'Lei møbler og pakker til oppgitte fastpriser. Velg bruksområde og datoer og beregn leiesummen på nett. Større oppdrag prises individuelt.',canonical:path+(validCategory?'?kategori='+encodeURIComponent(category):housing?'?bruk=boligsalg':'')};
}
