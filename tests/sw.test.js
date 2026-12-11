// The service worker (brief section 4): each copy keeps its own files and leaves the other copy, the
// recipe file, and everything else alone. The real next/sw.js is run here against stand-ins for the
// browser's caches and network.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { artCacheName } from '../next/app/platform/art.js';
import { dataCacheName } from '../next/app/platform/recipefile.js';

const source = readFileSync(new URL('../next/sw.js', import.meta.url), 'utf8');
const LIVE = 'https://example.test/Recipe-Book/';
const NEXT = 'https://example.test/Recipe-Book/next/';

/** Run sw.js as if it were served from `folder`. `fails` lists URLs the pretend network refuses. */
function load(folder, { fails = [] } = {}) {
  const listeners = {};
  const stores = new Map();
  const fetched = [];
  const state = { claimed: false, skipped: false };
  const caches = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return {
        put: async (url, response) => void store.set(url, response),
        match: async (url) => store.get(url),
      };
    },
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
  };
  const context = vm.createContext({
    self: {
      location: { href: `${folder}sw.js` },
      addEventListener: (type, handler) => void (listeners[type] = handler),
      clients: { claim: async () => void (state.claimed = true) },
      skipWaiting: () => void (state.skipped = true),
    },
    caches,
    URL,
    Request: class {
      constructor(url, init = {}) {
        this.url = url;
        this.cache = init.cache;
        this.method = 'GET';
      }
    },
    fetch: async (request) => {
      const url = typeof request === 'string' ? request : request.url;
      fetched.push({ url, cache: request.cache });
      const reply = (ok, status) => ({ ok, status, from: 'network', url, clone: () => ({ ok, status, from: 'network', url, copy: true }) });
      return fails.includes(url) ? reply(false, 404) : reply(true, 200);
    },
  });
  vm.runInContext(source, context);
  const run = async (type, event = {}) => {
    let waited = null;
    listeners[type]({ ...event, waitUntil: (promise) => void (waited = promise) });
    await waited;
  };
  const request = (url, method = 'GET') => {
    let answer = null;
    listeners.fetch({ request: { url, method }, respondWith: (promise) => void (answer = promise) });
    return answer;
  };
  return { context, listeners, stores, fetched, state, run, request, shell: vm.runInContext('SHELL', context), cache: vm.runInContext('CACHE', context) };
}

test('each copy names its cache after its own channel and version', () => {
  assert.match(load(NEXT).cache, /^rb-next-shell-\d/);
  assert.match(load(LIVE).cache, /^rb-live-shell-\d/);
});

test('the test copy serves only its own files', () => {
  const { context } = load(NEXT);
  assert.equal(context.route(NEXT), 'shell');
  assert.equal(context.route(`${NEXT}index.html`), 'shell');
  assert.equal(context.route(`${NEXT}app/main.js`), 'shell');
  assert.equal(context.route(`${NEXT}app/ui/styles.css?x=1`), 'shell');
  assert.equal(context.route(`${NEXT}assets/icon-180.png`), 'shell');
  assert.equal(context.route(`${LIVE}data/recipes.json`), 'network', 'the recipe file belongs to the page');
  assert.equal(context.route(LIVE), 'network', 'the live copy');
  assert.equal(context.route(`${LIVE}app/main.js`), 'network', 'the live copy');
  assert.equal(context.route(`${NEXT}sw.js`), 'network');
  assert.equal(context.route(`${NEXT}no-such-file.js`), 'network');
  assert.equal(context.route('https://elsewhere.test/Recipe-Book/next/app/main.js'), 'network', 'another site');
});

test('the live copy serves only its own files, and never the test copy\'s, though next/ is inside its folder', () => {
  const { context } = load(LIVE);
  assert.equal(context.route(LIVE), 'shell');
  assert.equal(context.route(`${LIVE}index.html`), 'shell');
  assert.equal(context.route(`${LIVE}app/main.js`), 'shell');
  assert.equal(context.route(NEXT), 'network', 'the test copy');
  assert.equal(context.route(`${NEXT}index.html`), 'network', 'the test copy');
  assert.equal(context.route(`${NEXT}app/main.js`), 'network', 'the test copy');
  assert.equal(context.route(`${LIVE}data/recipes.json`), 'network', 'the recipe file belongs to the page');
  assert.equal(context.route(`${LIVE}data/parity.json`), 'network');
  assert.equal(context.route(`${LIVE}docs/TESTING.md`), 'network');
  assert.equal(context.route(`${LIVE}sw.js`), 'network');
});

test('install saves every file of the app, fetched fresh', async () => {
  const worker = load(NEXT);
  await worker.run('install');
  const saved = worker.stores.get(worker.cache);
  assert.equal(saved.size, worker.shell.length);
  assert.ok(saved.has(NEXT), 'the folder itself, which is how the app is opened');
  assert.ok(saved.has(`${NEXT}app/main.js`));
  for (const entry of worker.fetched) {
    assert.ok(entry.url.startsWith(NEXT), entry.url);
    assert.equal(entry.cache, 'reload', 'install must not take a stale file from the browser\'s own cache');
  }
});

test('install is all or nothing: one missing file fails it, so the old version keeps serving', async () => {
  const worker = load(NEXT, { fails: [`${NEXT}app/ui/styles.css`] });
  await assert.rejects(worker.run('install'), /styles\.css: 404/);
});

test('activate clears this copy\'s older versions only', async () => {
  const worker = load(NEXT);
  for (const name of ['rb-next-shell-0.9', 'rb-live-shell-0.9', dataCacheName('next'), dataCacheName('live'), 'someone-elses-cache']) {
    await worker.context.caches.open(name);
  }
  await worker.run('install');
  await worker.run('activate');
  assert.deepEqual([...worker.stores.keys()].sort(), ['rb-live-shell-0.9', dataCacheName('live'), dataCacheName('next'), worker.cache, 'someone-elses-cache'].sort());
  assert.ok(worker.state.claimed);
});

test('the saved recipe file is never in a cache the service worker clears', () => {
  for (const channel of ['next', 'live']) assert.doesNotMatch(dataCacheName(channel), /-shell-/);
});

test('a request for one of the app\'s files is answered from the phone, with no network', async () => {
  const worker = load(NEXT);
  await worker.run('install');
  worker.fetched.length = 0;
  const page = await worker.request(NEXT);
  assert.equal(page.url, NEXT);
  const script = await worker.request(`${NEXT}app/main.js`);
  assert.equal(script.url, `${NEXT}app/main.js`);
  assert.equal(worker.fetched.length, 0);
});

test('everything else is left to the network: the recipe file, the other copy, and anything that is not a GET', async () => {
  const worker = load(LIVE);
  await worker.run('install');
  assert.equal(worker.request(`${LIVE}data/recipes.json`), null);
  assert.equal(worker.request(NEXT), null);
  assert.equal(worker.request(`${NEXT}app/main.js`), null);
  assert.equal(worker.request(`${LIVE}app/main.js`, 'POST'), null);
  assert.notEqual(worker.request(`${LIVE}app/main.js`), null);
});

test('a waiting version takes over only when the page asks', async () => {
  const worker = load(NEXT);
  worker.listeners.message({ data: { type: 'something-else' } });
  worker.listeners.message({ data: null });
  assert.equal(worker.state.skipped, false);
  worker.listeners.message({ data: { type: 'activate' } });
  assert.equal(worker.state.skipped, true);
});

// ---- the recipes' pictures (docs/DECISIONS.md, "Pictures on recipes") ----

const GLASS = 'https://example.test/Recipe-Book/data/art/barrel-bark-0a1b2c3d.webp';

test('each copy keeps its pictures in the cache the page fills', () => {
  assert.equal(vm.runInContext('ART_CACHE', load(NEXT).context), artCacheName('next'));
  assert.equal(vm.runInContext('ART_CACHE', load(LIVE).context), artCacheName('live'));
});

test('both copies answer for the pictures in the one data/art/ folder, and for nothing else in data/', () => {
  for (const folder of [NEXT, LIVE]) {
    const { context } = load(folder);
    assert.equal(context.route(GLASS), 'art', folder);
    assert.equal(context.route(`${GLASS}?x=1`), 'art', folder);
    assert.equal(context.route(`${LIVE}data/art/`), 'network', 'the folder itself');
    assert.equal(context.route(`${LIVE}data/art/photo.jpg`), 'network', 'only WebP files');
    assert.equal(context.route(`${LIVE}data/art/sub/a.webp`), 'network', 'no folders inside');
    assert.equal(context.route(`${LIVE}data/art/../recipes.json`), 'network', 'the recipe file belongs to the page');
    assert.equal(context.route(`${LIVE}data/recipes.json`), 'network');
    assert.equal(context.route(`${LIVE}data/parity.json`), 'network');
    assert.equal(context.route(`${NEXT}data/art/a.webp`), 'network', 'there is no data folder inside next/');
    assert.equal(context.route('https://elsewhere.test/Recipe-Book/data/art/barrel-bark-0a1b2c3d.webp'), 'network', 'another site');
  }
});

test('a picture is fetched once, kept, and then answered from the phone with no network', async () => {
  const worker = load(NEXT);
  await worker.run('install');
  worker.fetched.length = 0;
  const first = await worker.request(GLASS);
  assert.equal(first.from, 'network');
  assert.deepEqual(worker.fetched.map((entry) => entry.url), [GLASS]);
  assert.deepEqual([...worker.stores.get(artCacheName('next')).keys()], [GLASS]);
  worker.fetched.length = 0;
  const second = await worker.request(`${GLASS}?x=1`);
  assert.equal(second.copy, true, 'the kept copy');
  assert.equal(worker.fetched.length, 0);
  assert.ok(!worker.stores.get(worker.cache).has(GLASS), 'pictures are not mixed in with the app files');
});

test('a picture the page saved ahead of time is answered from the phone', async () => {
  const worker = load(LIVE);
  const cache = await worker.context.caches.open(artCacheName('live'));
  await cache.put(GLASS, { from: 'the page' });
  const answer = await worker.request(GLASS);
  assert.equal(answer.from, 'the page');
  assert.equal(worker.fetched.length, 0);
});

test('a picture that is not there is not kept, and anything that is not a GET is left alone', async () => {
  const worker = load(NEXT, { fails: [GLASS] });
  const answer = await worker.request(GLASS);
  assert.equal(answer.status, 404);
  assert.equal(worker.stores.get(artCacheName('next')).size, 0);
  assert.equal(worker.request(GLASS, 'POST'), null);
});

test('activate keeps the saved pictures of both copies', async () => {
  const worker = load(NEXT);
  for (const name of [artCacheName('next'), artCacheName('live'), 'rb-next-shell-0.9']) await worker.context.caches.open(name);
  await worker.run('install');
  await worker.run('activate');
  assert.deepEqual([...worker.stores.keys()].sort(), [artCacheName('live'), artCacheName('next'), worker.cache].sort());
  for (const channel of ['next', 'live']) assert.doesNotMatch(artCacheName(channel), /-shell-/);
});
