export function validContactPhone(value){
 if(!/^\+?[0-9 ()\u00a0.-]+$/.test(value))return false;
 const digits=value.replace(/[^0-9]/g,'');
 return digits.length>=7&&digits.length<=15;
}
