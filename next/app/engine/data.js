// Checks on the recipe file, and the choice between the copy saved on the phone and a fresh download
// (brief section 4: offline, and the schema guard). Reading and saving the file is the platform's job.

import { SUPPORTED_SCHEMA } from './constants.js';

/**
 * 'ok' when this app can use the file, 'newer' when the file's layout is newer than the app understands,
 * 'invalid' when it is not a recipe file at all.
 */
export function checkSchema(data, supported = SUPPORTED_SCHEMA) {
  if (!data || typeof data !== 'object' || !Number.isInteger(data.schema) || data.schema < 1) return 'invalid';
  if (data.schema > supported) return 'newer';
  const complete =
    typeof data.version === 'string' &&
    Array.isArray(data.recipes) &&
    Array.isArray(data.categories) &&
    data.rules !== null &&
    typeof data.rules === 'object';
  return complete ? 'ok' : 'invalid';
}

/**
 * Decide what to do with the saved copy and a fresh download.
 * @param {object | null} saved the copy on the phone, or null
 * @param {object | null} fetched the download, or null when there is no connection
 * @returns {{ use: 'saved' | 'fetched' | 'none', save: boolean, update: boolean, problem: null | 'newer' | 'offline' | 'invalid' }}
 * `use` is the copy to show now. `save` means keep the download for next time. `update` means the
 * download differs from what is on screen, so the reader is offered "New recipes. Refresh".
 * `problem` is why the newest file is not in use: 'newer' is the schema guard.
 */
export function chooseData(saved, fetched, supported = SUPPORTED_SCHEMA) {
  const haveSaved = checkSchema(saved, supported) === 'ok';
  const state = fetched == null ? 'offline' : checkSchema(fetched, supported);
  if (state !== 'ok') {
    // Keep using the saved copy. With a connection and a good file there is nothing to say.
    const problem = state === 'offline' && haveSaved ? null : state;
    return { use: haveSaved ? 'saved' : 'none', save: false, update: false, problem };
  }
  if (!haveSaved) return { use: 'fetched', save: true, update: false, problem: null };
  const changed = saved.version !== fetched.version;
  return { use: 'saved', save: changed, update: changed, problem: null };
}

/** Recipes by id. */
export function indexRecipes(data) {
  return new Map(data.recipes.map((recipe) => [recipe.id, recipe]));
}

/** The ids of other cards that a piece of the file's HTML links to ("#/recipe/<id>"). */
export function linkedRecipeIds(html) {
  return [...String(html).matchAll(/href="#\/recipe\/([^"]+)"/g)].map((match) => match[1]);
}

/** The line the About footer shows for a recipe file. */
export function describeData(data) {
  return `${data.count} recipes, updated ${data.updated}`;
}

// ---- pictures (docs/DECISIONS.md, "Pictures on recipes") ----
// A recipe may carry `image` (the picture at its top) and `pictures` (step pictures, opened by links
// such as "#/picture/2" in its HTML). The app shows a picture only when its entry is exactly what the
// export writes: a WebP under art/, with a size and a description. Anything else is treated as absent.

const PICTURE_SRC = /^art\/[a-z0-9-]+\.webp$/;
const PICTURE_LINK = /^#\/picture\/([1-9][0-9]{0,3})$/;

/** A picture entry as { src, width, height, alt }, or null when it is not one the app will show. */
export function asPicture(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const { src, width, height, alt } = entry;
  if (typeof src !== 'string' || !PICTURE_SRC.test(src)) return null;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) return null;
  if (typeof alt !== 'string') return null;
  return { src, width, height, alt };
}

/** The picture at the top of a recipe, or null. */
export function recipeImage(recipe) {
  return asPicture(recipe ? recipe.image : null);
}

/** A recipe's step pictures, in file order. A damaged entry is null, so the numbers in the links still fit. */
export function recipePictures(recipe) {
  return recipe && Array.isArray(recipe.pictures) ? recipe.pictures.map(asPicture) : [];
}

/** The number in a step picture link ("#/picture/2" gives 2), or null for any other address. */
export function pictureNumber(href) {
  const match = PICTURE_LINK.exec(String(href));
  return match ? Number.parseInt(match[1], 10) : null;
}

/** Every picture file the book uses, as the recipe file names them, each one once. */
export function artPaths(data) {
  const paths = new Set();
  for (const recipe of (data && data.recipes) || []) {
    for (const picture of [recipeImage(recipe), ...recipePictures(recipe)]) {
      if (picture) paths.add(picture.src);
    }
  }
  return [...paths];
}
