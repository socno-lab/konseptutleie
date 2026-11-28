import {addDateDays,osloToday,parseDateOnly} from './rental-dates.js?v=launch20261024';

export const normalConfirmationDays=14;

export function rentalFollowUp(start,leadDays=normalConfirmationDays,today=osloToday()){
 const from=parseDateOnly(today),to=parseDateOnly(start);
 if(from===null||to===null)return null;
 const days=(to-from)/86400000;
 return {days,date:addDateDays(start,-leadDays),until:days-leadDays};
}

const duration=days=>days===1?'1 dag':days+' dager';
export function advanceNotice(start,days=normalConfirmationDays,today){
 if(!(rentalFollowUp(start,days,today)?.until>0))return '';
 return 'Du kan gjerne sende en leieforespørsel allerede nå. Tilgjengelighet bekreftes normalt tidligst '+duration(days)+' før leiestart. For større arrangementer og messer kan tidligere reservasjon avtales.';
}
export function advanceReceipt(days){
 return 'Vi har mottatt leieforespørselen din. Ved ordinær møbelutleie bekreftes tilgjengelighet normalt tidligst '+duration(days)+' før ønsket leiestart. For større arrangementer og messer kan tidligere reservasjon avtales. Vi tar kontakt med deg vedrørende forespørselen.';
}
