import fs from 'node:fs';
import assert from 'node:assert/strict';
const load=f=>JSON.parse(fs.readFileSync(new URL(`src/${f}.json`, import.meta.url), 'utf8'));
const worlds=load('worlds'),thumbs=load('thumbs-manifest');
assert.equal(worlds.length,8);
assert.deepEqual(worlds.map(w=>w.folder).sort(),Object.keys(thumbs).sort());
for (const w of worlds) {
  assert(/^[a-z0-9-]+$/.test(w.folder));
  assert(!('start' in w), 'Preview must open at the top');
  assert(w.proof && w.decision && w.name && w.premise);
  assert(fs.existsSync(new URL(`../${w.folder}/index.html`, import.meta.url)), `Missing ${w.folder} site`);
  const name=thumbs[w.folder];
  assert(name.startsWith(`${w.folder}.`) && !name.includes('/'));
  assert(fs.statSync(new URL(`public/thumbs/${name}`, import.meta.url)).size>10000);
}
console.log('Eight unique destinations with project notes and images.');