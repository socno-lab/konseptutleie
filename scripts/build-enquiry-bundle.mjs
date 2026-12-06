import {writeCartBadge} from '../server/cart-badge-script.mjs';
import {generateEnquiryBundle} from '../server/enquiry-bundle.mjs';
import {buildEnquiryHead} from '../server/enquiry-head.mjs';

await writeCartBadge();
await generateEnquiryBundle();
await buildEnquiryHead(true);
