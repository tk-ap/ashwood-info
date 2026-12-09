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
  assert.equal(hash(read('pov.css')), 'e15e53e72995a2888d5571ae0e1e51db68014eb4baaa2bb40696a7c4254c92be', 'the study styles are not part of 3D scene styles');
});
