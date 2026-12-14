import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8');
const hash = text => createHash('sha256').update(text).digest('hex');

test('the approved gallery scene stays unchanged when the study room is edited', () => {
  const world = read('index.html').split('<div class="world" id="world">')[1].split('<button id="free-mode"')[0];
  const layout = read('gallery.js').split('const sketches =')[1].split('function sketchImage')[0];
  assert.equal(hash(world), '8285d3472f96650f6b9197c38c75399506ab0e6f89d61faa26260a39c60fc112', 'world geometry and furniture match the approved layout');
  assert.equal(hash(layout), '4b7cd29e76bb63b513a8d45f70ba513ca385e530f23f1fd0b289daaf978c9f67', 'table positions and the walking route match the approved layout');
  assert.equal(hash(read('pov.css')), '8ed4f719fd1e5b3305e0aa591ab1aacfbc8ea047b0aab5b34fe28ebd5fc34130', 'the study styles are not part of 3D scene styles');
});

test('the title wall has plain shading with no horizontal siding pattern', () => {
  const facade = read('pov.css').match(/^\.facade\{([^}]+)\}/m)?.[1];
  assert.ok(facade);
  assert.match(facade, /background:linear-gradient\(#8c8e8c,#777978\)/);
  assert.doesNotMatch(facade, /repeating-linear-gradient/);
});

test('the exhibition note is centered on the east wall and stays in the viewing room', () => {
  const copy = 'The works are physical. Neither Side is a separate digital artwork, built to share them when seeing them in person isn’t an option.';
  const template = read('index.html').split('<template id="exhibition-wall-content">')[1].split('</template>')[0];
  assert.match(template, /<\/div>\n  <p class="exhibition-wall-note">The works are physical\. <cite>Neither Side<\/cite> is a separate digital artwork and exhibit, built using AI to showcase the work when seeing them in person isn’t an option\./);
  assert.match(template, /href="\/digital-exhibition-design\.html"[^>]*>Need help creating your own Digital Exhibition Design ↗︎<\/a>/);
  assert.match(read('exhibition-walls.css'), /#world \.exhibition-wall-note\{[^}]*font:italic /);
  assert.match(read('exhibition-walls.css'), /#world \.exhibition-design-link\{[^}]*font:inherit[^}]*pointer-events:auto/);
  assert.ok(read('viewing-room.html').includes('<p class="note">' + copy + '</p>'));
  assert.match(read('exhibition-walls.css'), /#world \.exhibition-wall-note\{[^}]*top:-170px[^}]*translate3d\(926px,-50%,0\) rotateY\(-90deg\)[^}]*text-align:center/);
});
