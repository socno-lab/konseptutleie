// Only raster photos get responsive sources. Keep the original src for zoom and framing.
export function responsiveThumbnails(markup,sizes){
 return markup.replace(/<img\b[^>]*>/g,tag=>{
  if(/\ssrcset=/.test(tag))return tag;
  const src=tag.match(/\ssrc="([^"]+)"/)?.[1];
  const media=/^\/media\/[a-f0-9]{32}$/.test(src);
  const asset=/^\/assets\/([\w.-]+\.(?:jpe?g|png|webp|avif))$/i.exec(src);
  if(!media&&!asset)return tag;
  const variant=width=>media?src+'?thumb='+width:'/cart-image/'+width+'/'+asset[1];
  return tag.replace(/\s*\/?>$/,end=>' srcset="'+variant(320)+' 320w, '+variant(640)+' 640w" sizes="'+sizes+'"'+end);
 });
}

export function enquiryThumbnails(markup,enabled){
 return enabled?responsiveThumbnails(markup,'(max-width:640px) 64px, 94px'):markup;
}
