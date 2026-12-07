import {linkedJob} from './completed-rental.js?v=joblink1';

export function progressText(p){
 if(!p)return '';
 if(p.attention)return 'Oppdrag avsluttet · Leiesaken må følges opp';
 if(p.issues)return 'Registrert avvik · Sjekk oppdraget';
 if(p.returned&&p.out)return 'Delvis returnert · '+Number(p.out)+' fortsatt ute';
 if(p.complete)return 'Alt registrert tilbake på lager';
 if(p.returned)return 'Retur registrert · Kontroller resterende varer';
 if(p.total&&p.picked===p.total)return 'Ferdig plukket';
 if(p.picked||p.out)return 'Plukking påbegynt · '+Number(p.picked)+' av '+Number(p.total)+' plukket';
 return 'Plukking ikke påbegynt';
}

export function progressBadge(p){
 const text=progressText(p);
 return text?'<small class="rental-progress'+(p.attention||p.issues?' needs-attention':'')+'">'+text+'</small>':'';
}

export function progressPanel(r){
 const id=linkedJob(r),p=r.jobProgress;
 if(!id||r.kind==='purchase'||!['accepted','confirmed'].includes(r.status))return '';
 const warning=p?.issues?'Kontroller registrerte avvik på oppdraget før du bekrefter retur.':
   p?.attention?'Leiesaken er fortsatt åpen. Kontroller returen og avslutt saken her når alt er avklart.':'';
 return '<div class="rental-job-panel"><div>'+progressBadge(p)+(warning?'<p>'+warning+'</p>':'')+'</div>'+
   '<a class="button button-outline" href="/styling/index.html?job='+id+'">Åpne oppdrag →</a></div>';
}
