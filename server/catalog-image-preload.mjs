// Use only the first rendered card so filters, sorting and empty results match the page.
export function preloadFirstCardImage(html,card){
 const photo=card?.match(/<img\b[^>]*>/)?.[0];
 const candidates=photo?.match(/\ssrcset="([^"]+)"/)?.[1];
 const sizes=photo?.match(/\ssizes="([^"]+)"/)?.[1];
 if(!candidates||!sizes)return html;
 const preload='<link rel="preload" as="image" fetchpriority="high" imagesrcset="'+candidates+'" imagesizes="'+sizes+'">';
 return html.replace(/<meta name="viewport"[^>]*>/,viewport=>viewport+preload);
}
