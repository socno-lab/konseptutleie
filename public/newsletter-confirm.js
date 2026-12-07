const [id,token]=location.hash.slice(1).split('.');
history.replaceState(null,'',location.pathname);
const button=document.querySelector('#confirm'),result=document.querySelector('#result');
button.onclick=async()=>{
 button.disabled=true;
 try{
  const response=await fetch('/api/newsletter-confirm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,token})});
  if(response.status===400){result.textContent='Lenken er ugyldig eller utløpt.';return;}
  if(!response.ok||!(await response.json()).ok)throw Error();
  result.textContent='Takk, samtykket ditt er bekreftet.';button.hidden=true;
 }catch{result.textContent='Kunne ikke bekrefte akkurat nå. Prøv igjen.';button.disabled=false;}
};
