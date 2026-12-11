// The recipe file: the schema guard and the saved-copy rules (brief section 4), and checks that today's
// export is the shape the app expects (brief section 5). A failure in the second half means the export
// changed: tell the owner, and never edit data/ to make it pass (brief rules 3 and 4).

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { SUPPORTED_SCHEMA } from '../next/app/engine/constants.js';
import {
  artPaths,
  asPicture,
  checkSchema,
  chooseData,
  describeData,
  indexRecipes,
  linkedRecipeIds,
  pictureNumber,
  recipeImage,
  recipePictures,
} from '../next/app/engine/data.js';

const data = JSON.parse(readFileSync(new URL('../data/recipes.json', import.meta.url), 'utf8'));
const file = (over = {}) => ({ schema: 1, version: 'aaaaaaaaaaaa', updated: '2026-11-23', count: 0, categories: [], rules: {}, recipes: [], ...over });

test('schema guard: this app understands schema 1', () => {
  assert.equal(SUPPORTED_SCHEMA, 1);
  assert.equal(checkSchema(data), 'ok');
  assert.equal(checkSchema(file()), 'ok');
});

test('schema guard: a newer file is recognised as newer, whatever else it holds', () => {
  assert.equal(checkSchema(file({ schema: 2 })), 'newer');
  assert.equal(checkSchema({ schema: 7 }), 'newer');
  assert.equal(checkSchema(file({ schema: 2 }), 2), 'ok', 'a later app that understands schema 2 accepts it');
});

test('schema guard: anything that is not a recipe file is invalid', () => {
  for (const bad of [null, undefined, 'text', 42, [], {}, { schema: '1' }, { schema: 0 }, { schema: 1.5 }, file({ recipes: null }), file({ rules: null }), file({ version: 5 })]) {
    assert.equal(checkSchema(bad), 'invalid');
  }
});

test('first open with a connection: use the download and save it', () => {
  assert.deepEqual(chooseData(null, file()), { use: 'fetched', save: true, update: false, problem: null });
});

test('first open with no connection: nothing to show, and the reason is offline', () => {
  assert.deepEqual(chooseData(null, null), { use: 'none', save: false, update: false, problem: 'offline' });
});

test('no connection later: the saved copy opens with no complaint', () => {
  assert.deepEqual(chooseData(file(), null), { use: 'saved', save: false, update: false, problem: null });
});

test('same version: keep the saved copy and save nothing', () => {
  assert.deepEqual(chooseData(file(), file()), { use: 'saved', save: false, update: false, problem: null });
});

test('new version: the saved copy stays on screen, the download is kept, and an update is offered', () => {
  assert.deepEqual(chooseData(file(), file({ version: 'bbbbbbbbbbbb' })), { use: 'saved', save: true, update: true, problem: null });
});

test('schema guard: a newer file never replaces the saved copy', () => {
  assert.deepEqual(chooseData(file(), file({ schema: 2, version: 'bbbbbbbbbbbb' })), { use: 'saved', save: false, update: false, problem: 'newer' });
});

test('schema guard: a newer file and nothing saved: nothing to show, and the reason is newer', () => {
  assert.deepEqual(chooseData(null, file({ schema: 2 })), { use: 'none', save: false, update: false, problem: 'newer' });
});

test('a damaged download never replaces the saved copy', () => {
  assert.deepEqual(chooseData(file(), { nonsense: true }), { use: 'saved', save: false, update: false, problem: 'invalid' });
  assert.deepEqual(chooseData(null, { nonsense: true }), { use: 'none', save: false, update: false, problem: 'invalid' });
});

test('a damaged saved copy is treated as no saved copy', () => {
  assert.deepEqual(chooseData({ nonsense: true }, file()), { use: 'fetched', save: true, update: false, problem: null });
  assert.deepEqual(chooseData(file({ schema: 2 }), null), { use: 'none', save: false, update: false, problem: 'offline' });
});

test('linkedRecipeIds finds links to other cards', () => {
  assert.deepEqual(linkedRecipeIds('<p>See <a href="#/recipe/granola">Granola</a> and <a href="https://example.com" target="_blank" rel="noopener">this</a>.</p>'), ['granola']);
  assert.deepEqual(linkedRecipeIds(''), []);
});

test('the About line', () => {
  assert.equal(describeData({ count: 48, updated: '2026-11-23' }), '48 recipes, updated 2026-11-23');
});

// ---- pictures: what the app accepts (docs/DECISIONS.md, "Pictures on recipes") ----

const picture = (over = {}) => ({ src: 'art/barrel-bark-0a1b2c3d.webp', width: 800, height: 1200, alt: 'A drink in a glass.', ...over });

test('pictures: an entry the export writes is accepted, and only its four fields are kept', () => {
  assert.deepEqual(asPicture(picture()), picture());
  assert.deepEqual(asPicture(picture({ extra: 'x', onload: 'y' })), picture());
  assert.deepEqual(asPicture(picture({ alt: '' })), picture({ alt: '' }), 'an empty description still shows the picture');
});

test('pictures: a file that is not a WebP under art/ is never shown', () => {
  const bad = [
    'art/../recipes.json',
    'art/../../index.html',
    '../art/a.webp',
    '/art/a.webp',
    'art/sub/a.webp',
    'art/a.jpg',
    'art/a.webp?x=1',
    'art/a.webp#x',
    'art/A.webp',
    'art/a b.webp',
    'art/.webp',
    'https://example.test/art/a.webp',
    '//example.test/art/a.webp',
    'javascript:alert(1)',
    'data:image/webp;base64,AAAA',
    '',
    7,
    null,
  ];
  for (const src of bad) assert.equal(asPicture(picture({ src })), null, String(src));
});

test('pictures: an entry with a wrong size or no description is treated as absent', () => {
  for (const over of [{ width: 0 }, { height: -1 }, { width: 800.5 }, { width: '800' }, { height: null }, { alt: 5 }, { alt: null }]) {
    assert.equal(asPicture(picture(over)), null, JSON.stringify(over));
  }
  for (const entry of [null, undefined, 'art/a.webp', 7, [], [picture()]]) assert.equal(asPicture(entry), null);
});

test('pictures: the top picture and the step pictures of a recipe', () => {
  assert.equal(recipeImage({}), null);
  assert.equal(recipeImage(null), null);
  assert.deepEqual(recipeImage({ image: picture() }), picture());
  assert.equal(recipeImage({ image: picture({ src: 'art/a.png' }) }), null);
  assert.deepEqual(recipePictures({}), []);
  assert.deepEqual(recipePictures({ pictures: 'art/a.webp' }), []);
  const second = picture({ src: 'art/loaf-2-11223344.webp' });
  // A damaged entry keeps its place, so "#/picture/3" still opens the third picture.
  assert.deepEqual(recipePictures({ pictures: [picture(), { src: 'nope' }, second] }), [picture(), null, second]);
});

test('pictures: a step picture link gives its number, and nothing else does', () => {
  assert.equal(pictureNumber('#/picture/1'), 1);
  assert.equal(pictureNumber('#/picture/12'), 12);
  for (const href of ['#/picture/0', '#/picture/01', '#/picture/', '#/picture/1/2', '#/picture/-1', '#/picture/1.5', '#/picture/12345', '#/picture/x', '#/recipe/granola', 'https://example.test/#/picture/1', '', null, undefined]) {
    assert.equal(pictureNumber(href), null, String(href));
  }
});

test('pictures: every file the book uses is listed once, for keeping on the phone', () => {
  const second = picture({ src: 'art/loaf-2-11223344.webp' });
  const book = { recipes: [{ image: picture(), pictures: [second, picture(), { src: 'nope' }] }, { pictures: [second] }, {}] };
  assert.deepEqual(artPaths(book), [picture().src, second.src]);
  assert.deepEqual(artPaths({ recipes: [] }), []);
  assert.deepEqual(artPaths(null), []);
  assert.deepEqual(artPaths({}), []);
});

// ---- today's export ----

const htmlParts = (recipe) => [recipe.steps_html, recipe.notes_html, ...recipe.sections.map((section) => section.html)];

test('export: top-level fields', () => {
  assert.equal(data.schema, 1);
  assert.match(data.version, /^[0-9a-f]{12}$/);
  assert.match(data.updated, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(data.count, data.recipes.length);
  assert.equal(new Set(data.categories).size, data.categories.length);
  assert.ok(Number.isInteger(data.rules.default_servings) && data.rules.default_servings >= 1);
  for (const key of ['to_base', 'family', 'step']) assert.equal(typeof data.rules[key], 'object');
  assert.ok(Array.isArray(data.rules.whole_units) && data.rules.whole_units.includes(null));
});

test('export: every recipe has the fields the screens read, with the right types', () => {
  const ids = new Set();
  for (const recipe of data.recipes) {
    assert.match(recipe.id, /^[a-z0-9-]+$/, recipe.id);
    assert.ok(!ids.has(recipe.id), `duplicate id ${recipe.id}`);
    ids.add(recipe.id);
    for (const key of ['title', 'category', 'serves_basis', 'yield', 'time', 'source', 'source_url', 'status', 'description', 'steps_html', 'notes_html']) {
      assert.equal(typeof recipe[key], 'string', `${recipe.id}.${key}`);
    }
    assert.ok(recipe.title.length > 0);
    assert.ok(data.categories.includes(recipe.category), `${recipe.id}: category "${recipe.category}" is not in the list`);
    assert.ok(Number.isInteger(recipe.serves) && recipe.serves >= 1, `${recipe.id}.serves`);
    assert.ok(['stated', 'estimated'].includes(recipe.serves_basis), `${recipe.id}.serves_basis`);
    assert.ok(['complete', 'partial', 'needs-check'].includes(recipe.status), `${recipe.id}.status`);
    assert.ok(Array.isArray(recipe.tags) && recipe.tags.every((tag) => typeof tag === 'string'));
    assert.ok(Array.isArray(recipe.sections));
    for (const section of recipe.sections) {
      assert.equal(typeof section.title, 'string');
      assert.equal(typeof section.html, 'string');
    }
    assert.ok(recipe.source_url === '' || /^https?:\/\//.test(recipe.source_url), `${recipe.id}.source_url`);
  }
});

test('export: every ingredient entry is a heading, a plain line, or a scalable line', () => {
  for (const recipe of data.recipes) {
    for (const line of recipe.ingredients) {
      if ('heading' in line) {
        assert.deepEqual(Object.keys(line), ['heading'], recipe.id);
        continue;
      }
      assert.equal(typeof line.text, 'string');
      if (!('qty' in line)) {
        assert.deepEqual(Object.keys(line), ['text'], `${recipe.id}: "${line.text}"`);
        continue;
      }
      for (const pair of [line.qty, ...('qty_low' in line ? [line.qty_low] : [])]) {
        assert.ok(Array.isArray(pair) && pair.length === 2 && pair.every(Number.isInteger) && pair[0] > 0 && pair[1] > 0, `${recipe.id}: "${line.text}"`);
      }
      assert.ok(line.unit === null || typeof line.unit === 'string');
      for (const key of ['unit_text', 'item', 'item_scaled', 'size', 'key', 'shop_item']) assert.equal(typeof line[key], 'string', `${recipe.id}: "${line.text}" ${key}`);
      assert.ok(line.key.length > 0 && line.shop_item.length > 0);
    }
  }
});

test('export: every link to another card opens a card that exists (brief 6.5)', () => {
  const byId = indexRecipes(data);
  let links = 0;
  for (const recipe of data.recipes) {
    for (const html of htmlParts(recipe)) {
      for (const id of linkedRecipeIds(html)) {
        assert.ok(byId.has(id), `${recipe.id} links to "${id}", which is not in the book`);
        links++;
      }
    }
  }
  assert.ok(links >= 1);
});

test('export: the HTML fields hold only plain formatting, and web links open outside the app', () => {
  const allowed = new Set(['a', 'li', 'ol', 'p', 'strong', 'ul', 'em', 'br', 'h3', 'h4']);
  for (const recipe of data.recipes) {
    for (const html of htmlParts(recipe)) {
      for (const match of html.matchAll(/<\/?([a-zA-Z0-9]+)([^>]*)>/g)) {
        assert.ok(allowed.has(match[1]), `${recipe.id}: <${match[1]}> is not an expected tag`);
        assert.doesNotMatch(match[2], /\bon\w+\s*=|javascript:|style\s*=/i, `${recipe.id}: ${match[0]}`);
      }
      assert.doesNotMatch(html, /<script|<iframe|<img|<object|<embed|<form/i, recipe.id);
      for (const match of html.matchAll(/<a\s([^>]*)>/g)) {
        const href = (match[1].match(/href="([^"]*)"/) || [])[1] || '';
        if (href.startsWith('#/recipe/')) continue;
        if (/^#\/picture\/[1-9]\d*$/.test(href)) continue; // a step picture, checked below
        assert.match(href, /^https?:\/\//, `${recipe.id}: link "${href}"`);
        assert.match(match[1], /target="_blank"/, `${recipe.id}: a web link must open outside the app`);
        assert.match(match[1], /rel="[^"]*noopener/, `${recipe.id}: a web link needs rel="noopener"`);
      }
    }
  }
});

test('export: the steps of every recipe hold at least one numbered step', () => {
  for (const recipe of data.recipes) assert.match(recipe.steps_html, /<ol[ >][\s\S]*<li>/, recipe.id);
});

test('export: nothing private slipped through (brief rule 5)', () => {
  const raw = readFileSync(new URL('../data/recipes.json', import.meta.url), 'utf8');
  assert.doesNotMatch(raw, /\/Users\/|[A-Za-z]:\\\\|_Reference|\.pdf\b|\.heic\b|\.jpe?g\b|\.png\b/i);
  assert.doesNotMatch(raw, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, 'no email addresses');
});

// ---- pictures (docs/DECISIONS.md, 2026-12-11) ----
// A recipe may carry `image` (the top picture) and `pictures` (step pictures, opened by links such as
// "#/picture/2" in its HTML). The files are written by the export into data/art/ and nowhere else.

const ART = new URL('../data/art/', import.meta.url);
const ART_NAME = /^[a-z0-9-]+-[0-9a-f]{8}\.webp$/;
const MAX_SIDE = 1200;
const MAX_BYTES = 300 * 1024;
const stepPictures = (recipe) => recipe.pictures || [];
const allPictures = (recipe) => [...(recipe.image ? [recipe.image] : []), ...stepPictures(recipe)];
const pictureLinks = (recipe) => htmlParts(recipe).flatMap((html) => [...html.matchAll(/href="#\/picture\/([^"]*)"/g)].map((match) => match[1]));

/** What a WebP file says about itself: its size in pixels and the names of its blocks. Null if it is not one. */
function webpInfo(bytes) {
  if (bytes.length < 30 || bytes.toString('latin1', 0, 4) !== 'RIFF' || bytes.toString('latin1', 8, 12) !== 'WEBP') return null;
  const chunks = [];
  for (let at = 12; at + 8 <= bytes.length; ) {
    const size = bytes.readUInt32LE(at + 4);
    chunks.push(bytes.toString('latin1', at, at + 4));
    at += 8 + size + (size % 2);
  }
  let width = 0;
  let height = 0;
  if (chunks[0] === 'VP8 ') {
    width = bytes.readUInt16LE(26) & 0x3fff;
    height = bytes.readUInt16LE(28) & 0x3fff;
  } else if (chunks[0] === 'VP8L') {
    const bits = bytes.readUInt32LE(21);
    width = (bits & 0x3fff) + 1;
    height = ((bits >>> 14) & 0x3fff) + 1;
  } else if (chunks[0] === 'VP8X') {
    width = bytes.readUIntLE(24, 3) + 1;
    height = bytes.readUIntLE(27, 3) + 1;
  }
  return { width, height, chunks };
}

test('the WebP reader used below reads the three kinds of file', () => {
  const riff = (...chunks) => {
    const body = Buffer.concat(chunks);
    const head = Buffer.alloc(12);
    head.write('RIFF', 0, 'latin1');
    head.writeUInt32LE(body.length + 4, 4);
    head.write('WEBP', 8, 'latin1');
    return Buffer.concat([head, body]);
  };
  const chunk = (name, payload) => {
    const head = Buffer.alloc(8);
    head.write(name, 0, 'latin1');
    head.writeUInt32LE(payload.length, 4);
    return Buffer.concat([head, payload, Buffer.alloc(payload.length % 2)]);
  };
  const lossy = Buffer.alloc(12);
  lossy.writeUInt16LE(800, 6);
  lossy.writeUInt16LE(1200, 8);
  assert.deepEqual(webpInfo(riff(chunk('VP8 ', lossy))), { width: 800, height: 1200, chunks: ['VP8 '] });
  const lossless = Buffer.alloc(12);
  lossless.writeUInt32LE((800 - 1) | ((1200 - 1) << 14), 1);
  assert.deepEqual(webpInfo(riff(chunk('VP8L', lossless))), { width: 800, height: 1200, chunks: ['VP8L'] });
  const extended = Buffer.alloc(10);
  extended.writeUIntLE(800 - 1, 4, 3);
  extended.writeUIntLE(1200 - 1, 7, 3);
  assert.deepEqual(webpInfo(riff(chunk('VP8X', extended), chunk('VP8 ', lossy), chunk('EXIF', Buffer.from('abc')))), {
    width: 800,
    height: 1200,
    chunks: ['VP8X', 'VP8 ', 'EXIF'],
  });
  assert.equal(webpInfo(Buffer.from('not a picture, only some text that is long enough')), null);
});

test('export: every picture entry has the agreed shape', () => {
  for (const recipe of data.recipes) {
    if ('image' in recipe) assert.ok(recipe.image && typeof recipe.image === 'object' && !Array.isArray(recipe.image), `${recipe.id}.image`);
    if ('pictures' in recipe) assert.ok(Array.isArray(recipe.pictures) && recipe.pictures.length > 0, `${recipe.id}.pictures is left out when there are none`);
    for (const picture of allPictures(recipe)) {
      assert.deepEqual(Object.keys(picture).sort(), ['alt', 'height', 'src', 'width'], recipe.id);
      assert.match(picture.src, /^art\/[a-z0-9-]+-[0-9a-f]{8}\.webp$/, `${recipe.id}: "${picture.src}"`);
      for (const side of [picture.width, picture.height]) assert.ok(Number.isInteger(side) && side >= 1 && side <= MAX_SIDE, `${recipe.id}: ${picture.src} is ${picture.width} by ${picture.height}`);
      assert.ok(typeof picture.alt === 'string' && picture.alt.trim().length > 0, `${recipe.id}: ${picture.src} needs a description`);
    }
  }
});

test('export: the app accepts every picture the export wrote, and would keep exactly the files in data/art/', () => {
  for (const recipe of data.recipes) {
    if ('image' in recipe) assert.deepEqual(recipeImage(recipe), recipe.image, `${recipe.id}.image`);
    assert.deepEqual(recipePictures(recipe), stepPictures(recipe), `${recipe.id}.pictures`);
    for (const number of pictureLinks(recipe)) assert.equal(pictureNumber(`#/picture/${number}`), Number(number), recipe.id);
  }
  const onDisk = existsSync(ART) ? readdirSync(ART).filter((name) => name !== '.DS_Store').map((name) => `art/${name}`) : [];
  assert.deepEqual(artPaths(data).sort(), onDisk.sort());
});

test('export: every step picture link opens a picture, and every step picture has a link', () => {
  for (const recipe of data.recipes) {
    const count = stepPictures(recipe).length;
    const linked = new Set();
    for (const number of pictureLinks(recipe)) {
      assert.match(number, /^[1-9]\d*$/, `${recipe.id}: picture link "${number}"`);
      assert.ok(Number(number) <= count, `${recipe.id} links to picture ${number}, and has ${count}`);
      linked.add(Number(number));
    }
    for (let number = 1; number <= count; number++) assert.ok(linked.has(number), `${recipe.id}: picture ${number} is never linked`);
  }
});

test('export: every picture file is a small WebP of the stated size, with nothing hidden inside', () => {
  for (const recipe of data.recipes) {
    for (const picture of allPictures(recipe)) {
      const file = new URL(picture.src.slice('art/'.length), ART);
      assert.ok(existsSync(file), `${recipe.id}: ${picture.src} is not in data/`);
      const bytes = readFileSync(file);
      const info = webpInfo(bytes);
      assert.ok(info && info.width > 0, `${picture.src} is not a WebP picture`);
      assert.deepEqual([info.width, info.height], [picture.width, picture.height], `${picture.src}: the file's size is not the stated size`);
      assert.ok(bytes.length <= MAX_BYTES, `${picture.src} is ${bytes.length} bytes`);
      // Hidden data: a phone stores where a photo was taken in an EXIF block. The export strips it.
      for (const hidden of ['EXIF', 'XMP ']) assert.ok(!info.chunks.includes(hidden), `${picture.src} carries ${hidden.trim()} data`);
      assert.ok(!info.chunks.includes('ANIM'), `${picture.src} is animated`);
    }
  }
});

test('export: data/ holds the two files and the pictures the book uses, and nothing else', () => {
  const visible = (names) => names.filter((name) => name !== '.DS_Store').sort();
  const top = visible(readdirSync(new URL('../data/', import.meta.url)));
  assert.deepEqual(top.filter((name) => name !== 'art'), ['parity.json', 'recipes.json']);
  const users = new Map(); // file name -> ids of the recipes that use it
  for (const recipe of data.recipes) {
    for (const picture of allPictures(recipe)) {
      const name = picture.src.slice('art/'.length);
      users.set(name, (users.get(name) || new Set()).add(recipe.id));
    }
  }
  const onDisk = existsSync(ART) ? visible(readdirSync(ART)) : [];
  for (const name of onDisk) {
    assert.match(name, ART_NAME, `data/art/${name}`);
    assert.ok(users.has(name), `data/art/${name} is not used by any recipe`);
  }
  for (const [name, ids] of users) assert.equal(ids.size, 1, `data/art/${name} is used by more than one recipe: ${[...ids].join(', ')}`);
  assert.deepEqual(onDisk, [...users.keys()].sort());
});
