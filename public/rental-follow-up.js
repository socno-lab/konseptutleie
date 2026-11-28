import {addDateDays,osloToday,parseDateOnly} from './rental-dates.js?v=launch20261024';

export const normalConfirmationDays=14;

export function rentalFollowUp(start,leadDays=normalConfirmationDays,today=osloToday()){
 const from=parseDateOnly(today),to=parseDateOnly(start);
 if(from===null||to===null)return null;
 const days=(to-from)/86400000;
 return {days,date:addDateDays(start,-leadDays),until:days-leadDays};
}

const duration=days=>days===1?'1 dag':days+' dager';
function earlyReservationNote(purpose){
 if(purpose==='bedrift'||purpose==='fest')return 'Planlegger du et større arrangement? Da kan vi vurdere å reservere møblene tidligere.';
 return 'For større arrangementer og messer kan tidligere reservasjon avtales.';
}

export function advanceNotice(start,days=normalConfirmationDays,purpose,today){
 if(!(rentalFollowUp(start,days,today)?.until>0))return '';
 if(purpose==='messe')return 'Til messer, stands og eventer kan vi ofte reservere møbler i god tid. Send oss ønskene dine, så sjekker vi hva som er ledig og tar kontakt før vi reserverer.';
 return 'Du kan gjerne sende en leieforespørsel allerede nå. Tilgjengelighet bekreftes normalt tidligst '+duration(days)+' før leiestart. '+earlyReservationNote(purpose);
}
export function advanceReceipt(days,purpose){
 return 'Vi har mottatt leieforespørselen din. Ved ordinær møbelutleie bekreftes tilgjengelighet normalt tidligst '+duration(days)+' før ønsket leiestart. '+earlyReservationNote(purpose)+' Vi tar kontakt med deg om forespørselen.';
}
