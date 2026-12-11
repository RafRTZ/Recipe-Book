// The pictures on this phone (docs/DECISIONS.md, "Pictures on recipes"). The export writes them to
// data/art/ and the recipe file names them. This file keeps a copy of each one, so a picture opens with
// no signal: it saves the ones the phone does not have yet and drops the ones the book no longer uses.
//
// Showing a saved picture is the service worker's job (sw.js answers data/art/ from this same cache).
// With no service worker the pictures still show, from the network.
// NOT verified on a Mac in Home Screen mode: pictures in airplane mode are on the phone checklist.

/** The name of the pictures' cache. sw.js uses the same name, and only clears caches named "...-shell-...". */
export const artCacheName = (channel) => `rb-${channel}-art`;

/**
 * @param {{ baseUrl: string, channel: string, cacheStorage?: CacheStorage, fetchFn?: typeof fetch }} options
 *   `baseUrl` is the data/ folder, with its closing slash.
 */
export function createArt({ baseUrl, channel, cacheStorage = globalThis.caches, fetchFn = globalThis.fetch }) {
  const name = artCacheName(channel);

  /** The address of a picture, from its path in the recipe file ("art/name-0a1b2c3d.webp"). */
  const urlFor = (src) => new URL(src, baseUrl).href;

  /**
   * Make the phone's copies match the book. Never throws, and nothing waits for it.
   * @param {string[]} paths every picture the book uses, as the recipe file names them
   * @returns {Promise<{ saved: number, removed: number, failed: number }>}
   */
  async function sync(paths) {
    const result = { saved: 0, removed: 0, failed: 0 };
    try {
      if (!cacheStorage) return result;
      const cache = await cacheStorage.open(name);
      const wanted = new Set(paths.map(urlFor));
      for (const request of await cache.keys()) {
        if (wanted.has(request.url)) continue;
        await cache.delete(request);
        result.removed++;
      }
      for (const url of wanted) {
        if (await cache.match(url, { ignoreVary: true })) continue;
        try {
          const response = await fetchFn(url);
          if (!response.ok) throw new Error(String(response.status));
          await cache.put(url, response);
          result.saved++;
        } catch {
          result.failed++; // no connection, or the phone is full: it is tried again next time
        }
      }
    } catch {
      // A phone that refuses to keep files still shows pictures while it has a connection.
    }
    return result;
  }

  return { urlFor, sync, canSave: Boolean(cacheStorage) };
}
