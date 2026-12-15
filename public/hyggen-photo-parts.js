import {photoProfiles} from './module-photo-profiles.js?v=images20261215joins2';
const inside={obj_b5716d8c41bf470db26490d4a7102759:[80,1105],obj_67015f8839ff40c9b45792d15d7d38e9:[273,973]};
// Crop the recessed inner edges at joins, retaining each outside silhouette.
export function hyggenPhotoParts(parts){
 if(parts.length<2||!parts.every(p=>inside[p.product.id]&&!p.product.builderImage&&photoProfiles[p.product.id].source===p.product.image))return false;
 for(const [index,part] of parts.entries()){
  const profile=photoProfiles[part.product.id],crop=[...profile.crop],mirror=!!profile.leftArm&&part.role==='right',inner=inside[part.product.id];
  if(index>0)crop[mirror?2:0]=inner[mirror?1:0];
  if(index<parts.length-1)crop[mirror?0:2]=inner[mirror?0:1];
  part.width*=(crop[2]-crop[0])/(profile.crop[2]-profile.crop[0]);
  part.photo={...profile,crop,mirror,height:78};
 }
 return true;
}
