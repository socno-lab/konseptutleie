export function navigationVisibility(html,settings){
 if(!settings?.home?.layout?.hidden?.includes('process'))return html;
 return html.replace('<a href="/#slik">Slik fungerer det</a>','');
}
export function initialSiteData(html,catalog){
 html=navigationVisibility(html,catalog.settings);
 if(/id="initial(?:Rental|Sale|Product|Site)Catalog"/.test(html))return html;
 const data=JSON.stringify(catalog).replace(/</g,'\\u003c');
 return html.replace('</body>',()=>'<script type="application/json" id="initialSiteCatalog">'+data+'</script></body>');
}
