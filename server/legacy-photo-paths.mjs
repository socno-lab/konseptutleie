import names from './legacy-photo-filenames.json' with {type:'json'};

// The original keys remain stable for the CMS, saved offers and crop profiles.
// Only known local files may be served under their descriptive public paths.
export function namedPhotoPath(source){
 const name=names[source];
 return name?source.slice(0,source.lastIndexOf('/')+1)+name:source;
}
const aliases=new Map(Object.keys(names).map(src=>[namedPhotoPath(src),src]));
export const originalPhotoPath=path=>aliases.get(path)??path;
export const photoDownloadName=src=>names[src];
