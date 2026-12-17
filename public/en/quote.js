import {submitEnquiry} from '/submission-ui.js?v=personvern20261214';

const form = document.querySelector('#eventQuote');
const status = document.querySelector('#status');
const button = form.querySelector('button');
button.disabled = false;

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (button.disabled) return;
  button.disabled = true;
  status.textContent = 'Sending your enquiry…';
  try {
    const result = await submitEnquiry(form, {kind:'rental', basket:{}, customRequest:true, requestType:'proposal', language:'en'});
    if (result.receipt?.acquisition !== 'proposal' || !result.reference) throw Error();
    form.hidden = true;
    status.textContent = 'Thank you. We have received your enquiry. Your reference is ' + result.reference + '.';
    status.focus();
  } catch {
    status.textContent = 'We could not confirm your enquiry. Please check the fields and try again, or email post@konseptuell.no.';
  } finally {
    button.disabled = false;
  }
});
