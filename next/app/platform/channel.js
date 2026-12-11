// Which copy of the app is running, and its version.
// The same files are served at /next/ (the test copy) and at the root (the live copy), so the channel is
// read from the URL instead of being baked into the code. That lets promote copy files unchanged.

// Bump this with every change the owner will test on a phone, together with VERSION in next/sw.js.
// The About line shows it.
export const APP_VERSION = '1.0.0-m1.2';

export const CHANNELS = Object.freeze({ NEXT: 'next', LIVE: 'live' });

/** 'next' when the path has a /next/ folder in it, otherwise 'live'. */
export function channelFromPath(pathname) {
  return /(^|\/)next(\/|$)/.test(String(pathname || '')) ? CHANNELS.NEXT : CHANNELS.LIVE;
}

export function currentChannel() {
  return channelFromPath(globalThis.location ? globalThis.location.pathname : '');
}

/**
 * Where the data/ folder is, seen from the page, with its closing slash. Both copies read the one
 * folder at the repo root: the live copy finds it beside itself, the test copy one folder up.
 */
export function dataFolderUrl(channel, pageUrl) {
  const url = new URL(channel === CHANNELS.NEXT ? '../data/' : 'data/', pageUrl);
  url.hash = '';
  url.search = '';
  return url.href;
}

/** Where the recipe file is, seen from the page. */
export function recipeFileUrl(channel, pageUrl) {
  return new URL('recipes.json', dataFolderUrl(channel, pageUrl)).href;
}

/** True when the app was opened from a Home Screen icon. */
export function isHomeScreenApp() {
  const nav = globalThis.navigator;
  if (nav && nav.standalone === true) return true;
  return typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(display-mode: standalone)').matches;
}
