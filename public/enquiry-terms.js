export function syncEnquiryTerms(form,{rental,purchase}){
 for(const [selector,visible] of [['#rentalTermsLabel',rental],['#purchaseTermsLabel',purchase]]){
  const note=form.querySelector(selector);if(note)note.hidden=!visible;
 }
}
// A request never records contractual acceptance.
export function acceptedEnquiryTerms(){return '';}
