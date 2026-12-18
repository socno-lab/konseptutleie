import {catalogImageFrameAttributes} from './catalog-image-framing.js?v=images20261215joins2';
import {setDetailPhotoSource} from './product-image-loading.js?v=detailfirst20261106';

// The primary product's bounds only describe that particular photograph.
export function detailFrame(p){
 if(!p?.image||p.moduleSeries||p.wallGroup)return '';
 const frame=catalogImageFrameAttributes(p);
 if(!frame)return '';
 const src=p.image.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 return ' '+frame.replace(/--frame-bottom:(\d+)%/, '--frame-bottom:$1%;--detail-bottom:$1cqh')+' data-frame-source="'+src+'"';
}
export function selectDetailPhoto(img,src){
 const frame=img.parentElement?.dataset.frameSource;
 if(frame)img.toggleAttribute('data-other-photo',src!==frame);
 setDetailPhotoSource(img,src);
}
