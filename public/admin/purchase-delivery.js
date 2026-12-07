// Purchase records use the editable transport description for both modes.
export function selfPickup(r){
 return /^(?:(?:kunden |jeg )?henter(?: selv)?|egen henting|selvhenting|henting|uthenting|hentes|hent selv)\b/i.test(r.logistics?.trim()||'');
}

export function planLabel(r){
 if(!r.deliveryPlan)return '';
 const split=r.deliveryPlan==='split';
 return selfPickup(r)?(split?'Henting i flere omganger':'Samlet henting'):(split?'Dellevering':'Samlet levering');
}

export function lineTime(r,line){
 const time=line.deliveryTime?.trim();
 if(!time||time===r.deliveryTime?.trim())return '';
 const pickup=selfPickup(r);
 const label=r.deliveryPlan==='together'?(pickup?'Klar for henting':'Klar for levering'):(pickup?'Hentetid':'Leveringstid');
 return label+': '+time;
}
