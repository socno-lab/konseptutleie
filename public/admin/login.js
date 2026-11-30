const returnParams=new URLSearchParams(location.search);
const stylingItem=returnParams.get('item');
const destination=returnParams.get('to')==='styling'?'/styling/index.html'+(/^K-[0-9A-F]{16}$/.test(stylingItem)?'?item='+stylingItem:''):'/admin';
const el=id=>document.getElementById(id);let setup=false;
const status=(message,error=false)=>{el('loginStatus').textContent=message;el('loginStatus').className=error?'error':'';};
function passwordStep(){el('codeForm').hidden=true;el('loginForm').hidden=false;el('loginCode').value='';el('loginPassword').value='';el('loginTitle').textContent=setup?'Opprett administrator':'Logg inn';el('loginIntro').textContent=setup?'Dette gjøres én gang. Produktkatalogen er allerede importert.':'Bruk administratorpassordet. Deretter bekrefter du innloggingen med en kode på e-post.';el('setupKeyLabel').hidden=!setup;el('setupKey').required=setup;el('setupHint').hidden=!setup;el('loginPassword').autocomplete=setup?'new-password':'current-password';el('loginSubmit').textContent=setup?'Opprett administrator':'Fortsett';}
let waitTimer;
// Another browser may have requested a code. This tab then has no challenge
// cookie, but can still remember the server's retry deadline across reloads.
const sendDeadlineKey='admin-code-send-after';
function rememberedWait(){
 try{return Math.max(0,Math.ceil((Number(sessionStorage.getItem(sendDeadlineKey))-Date.now())/1000))||0;}catch{return 0;}
}
function rememberSendWait(seconds){
 try{sessionStorage.setItem(sendDeadlineKey,String(Date.now()+seconds*1000));}catch{}
}
function countdown(button,seconds,readyLabel){
 clearInterval(waitTimer);
 const until=Date.now()+seconds*1000;
 function render(){
  const remaining=Math.max(0,Math.ceil((until-Date.now())/1000));
  button.disabled=remaining>0;
  const time=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');
  button.textContent=remaining?readyLabel+' ('+time+')':readyLabel;
  if(!remaining){
   clearInterval(waitTimer);
   if(seconds>0&&button===el('loginSubmit'))status('Du kan fortsette med innloggingen.');
  }
 }
 render();
 if(seconds>0)waitTimer=setInterval(render,500);
}
function codeStep(wait){
 el('loginForm').hidden=true;
 el('codeForm').hidden=false;
 el('loginTitle').textContent='Bekreft innlogging';
 el('loginIntro').textContent='Skriv inn koden fra e-posten vi har sendt til andreas@konseptboligstyling.no.';
 status('');
 countdown(el('restartLogin'),wait,'Be om ny kode');
 el('loginCode').focus();
}
async function post(path,body){
 const r=await fetch('/api/admin/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const data=await r.json();
 if(!r.ok){
  const retryAfter=Number(r.headers.get('Retry-After'))||0;
  if(data.code==='ADMIN_CODE_WAIT')rememberSendWait(retryAfter);
  throw Object.assign(Error(data.error||'Kunne ikke logge inn.'),{retryAfter});
 }
 return data;
}
try{
 const r=await fetch('/api/admin/status',{cache:'no-store'}),data=await r.json();
 if(!r.ok)throw Error(data.error||'Kunne ikke kontakte lagringen.');
 if(data.authenticated)location.replace(destination);
 else if(data.codeRequired)codeStep(data.resendWait);
 else{
  setup=data.setupRequired;
  if(setup&&!data.setupAvailable)throw Error('Legg inn ADMIN_SETUP_KEY (minst 24 tegn) i Hostinger før første oppsett.');
  passwordStep();
  const wait=setup?0:Math.max(data.passwordWait||0,data.resendWait||0,rememberedWait());
  countdown(el('loginSubmit'),wait,el('loginSubmit').textContent);
  status(wait?'Du kan fortsette når nedtellingen er ferdig.':'');
 }
}catch(e){status(e.message,true);}
el('loginForm').addEventListener('submit',async e=>{e.preventDefault();if(el('loginSubmit').disabled)return;el('loginSubmit').disabled=true;let retryAfter=0;status('Kontrollerer og sender kode …');try{
 const data=await post(setup?'setup':'login',{email:el('loginEmail').value,password:el('loginPassword').value,...(setup?{key:el('setupKey').value}:{})});
 el('loginPassword').value='';el('setupKey').value='';
 if(data.loginRequired){setup=false;passwordStep();status('Administrator er opprettet. Logg inn med passord og e-postkode.');return;}
 if(!data.codeRequired)throw Error('Kunne ikke starte e-postbekreftelsen. Last inn siden på nytt.');
 codeStep(data.resendWait);
 }catch(e){
  status(e.message,true);
  retryAfter=e.retryAfter||0;
 }finally{if(retryAfter)countdown(el('loginSubmit'),retryAfter,setup?'Opprett administrator':'Fortsett');else el('loginSubmit').disabled=false;}});
el('codeForm').addEventListener('submit',async e=>{e.preventDefault();el('codeSubmit').disabled=true;status('Kontrollerer koden …');try{await post('login/verify',{code:el('loginCode').value.trim()});el('loginCode').value='';location.replace(destination);}catch(e){status(e.message,true);}finally{el('codeSubmit').disabled=false;}});
el('restartLogin').onclick=()=>{passwordStep();status('Oppgi passordet på nytt for å få en ny kode. Vent minst ett minutt mellom utsendingene.');el('loginPassword').focus();};
el('showLoginPassword').onchange=()=>{el('loginPassword').type=el('showLoginPassword').checked?'text':'password';};
