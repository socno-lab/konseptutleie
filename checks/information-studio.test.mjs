import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultSettings,validateSiteSettings} from '../public/site-settings.js?v=produktvalg2';
import {originalPeople,aboutMain,temporaryMain,proposalIntro} from '../public/information-view.js';
import {contentChanges} from '../public/admin/content-review.js';
import {mediaUsage} from '../server/images.mjs';
import {navigationVisibility} from '../server/initial-site-data.mjs';
const image='/media/'+'b'.repeat(32);
const validate=about=>validateSiteSettings({...defaultSettings,informationPages:{about}});
test('information controls reject invalid fields, layouts, images and duplicates',()=>{
 for(const about of [{copy:{intro:{heading:'<img>'}}},{copy:{intro:{action:' '}}},{copy:{intro:{image:'https://example.org/test.jpg'}}},{copy:{intro:{image:'/assets/../test.jpg'}}},{copy:{intro:{href:'/admin'}}},{layout:{hidden:['intro']}},{layout:{order:['story']}},{people:[originalPeople[0],originalPeople[0]]},{people:[{...originalPeople[0],role:'<i>'}]}])assert.throws(()=>validate(about));
});
test('editor shows hidden items, public pages omit them and review reports real changes',()=>{
 const people=structuredClone(originalPeople).reverse();
 people[0].visible=false;people[1].name='Nytt navn';
 const about={people,layout:{hidden:['story'],order:['intro','team','contact','story']},copy:{intro:{image,alt:'En "gruppe" & flere',heading:'Nytt & bedre'}}};
 const next=validate(about);
 const html=aboutMain(next.informationPages.about);
 assert.match(html,/Nytt &amp; bedre/);assert.match(html,/En &quot;gruppe&quot; &amp; flere/);
 assert.ok(!html.includes(people[0].name)&&!html.includes('about-story'));
 assert.ok(aboutMain(about,true).includes(people[0].name));
 assert.equal(mediaUsage({url:image},[],next)[0].id,'site-about');
 const review=contentChanges(validateSiteSettings(defaultSettings),next);
 assert.ok(review.some(x=>x.to==='Nytt navn')&&review.some(x=>x.to==='Skjult'));
 assert.ok(review.some(x=>x.images?.[1]===image));
 assert.equal(contentChanges(validateSiteSettings(defaultSettings),validate({people:originalPeople})).length,0);
});
test('proposal and temporary pages use only configured fields',()=>{
 assert.match(proposalIntro({copy:{intro:{heading:'A & B'}}}),/A &amp; B/);
 assert.doesNotMatch(temporaryMain({layout:{hidden:['selection']}},'DUMMY'),/DUMMY/);
 assert.doesNotMatch(navigationVisibility('<a href="/#slik">Slik fungerer det</a>',{home:{layout:{hidden:['process']}}}),/#slik/);
});
