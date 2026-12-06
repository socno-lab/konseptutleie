// A rental-cart enquiry may contain rental items, purchase packages, or both.
export function syncEnquiryTerms(form,{rental,purchase}){
 const note=form.querySelector('#rentalTermsLabel');if(note)note.hidden=!rental;
 const field=form.querySelector('[name="termsAccepted"]');if(!field)return;
 const label=field.closest('label');label.hidden=!purchase;
 if(purchase)label.style.removeProperty('display');else label.style.setProperty('display','none','important');
 field.disabled=!purchase;field.required=!!purchase;
}
export function acceptedEnquiryTerms(fields){
 return typeof fields.termsAccepted==='string'?fields.termsAccepted:'';
}
