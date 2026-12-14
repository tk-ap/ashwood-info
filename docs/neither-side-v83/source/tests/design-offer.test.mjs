import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const get=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');
test('the gallery design caption links to an explanatory page, not straight to DMs',()=>{
 const gallery=get('index.html'), offer=get('digital-exhibition-design.html');
 assert.match(gallery,/class="exhibition-design-link" href="\/digital-exhibition-design\.html"/);
 for(const needle of ['Who it’s for:', 'Plan the exhibition','Prototype one room','Make it easy to grow','https://ig.me/m/wai.iny','href="/"'])assert.ok(offer.includes(needle),needle);
 assert.match(get('exhibition-walls.css'),/font:italic 400 11\.5px/);
});
