// One picture, full screen (docs/DECISIONS.md, "Pictures on recipes"). It opens over the recipe, so the
// recipe underneath keeps its place, its ticked steps, and cook mode.

import { h } from './dom.js';

const NOT_HERE = 'This picture is not on the phone yet. Open the app once with a connection and it will be kept for next time.';

/**
 * Open a picture over the page.
 * @param {{ url: string, width: number, height: number, alt: string }} picture
 * @param {{ returnTo?: HTMLElement | null }} [options] `returnTo` gets the focus back on closing.
 * @returns {() => void} closes it. Safe to call twice.
 */
export function openViewer(picture, { returnTo = null } = {}) {
  const closeButton = h('button', { type: 'button', class: 'btn viewer-close', text: 'Close' });
  const img = h('img', { class: 'viewer-img', src: picture.url, alt: picture.alt, width: picture.width, height: picture.height });
  // The description is read out once, from the picture itself. The line under it is for the eye.
  const caption = h('p', { class: 'viewer-caption', 'aria-hidden': 'true', text: picture.alt });
  const stage = h('div', { class: 'viewer-stage' }, img);
  const dialog = h('dialog', { class: 'viewer', 'aria-label': 'Picture' }, h('div', { class: 'viewer-bar' }, closeButton), stage, caption);

  img.addEventListener('error', () => {
    stage.replaceChildren(h('p', { class: 'lead', text: NOT_HERE }));
    caption.removeAttribute('aria-hidden');
  });

  let open = true;
  function close() {
    if (!open) return;
    open = false;
    if (dialog.open && typeof dialog.close === 'function') dialog.close();
    dialog.remove();
    document.body.classList.remove('viewing');
    if (returnTo && document.contains(returnTo)) returnTo.focus();
  }

  closeButton.addEventListener('click', close);
  dialog.addEventListener('close', close); // the Escape key, on a keyboard

  document.body.append(dialog);
  document.body.classList.add('viewing');
  // showModal keeps the page underneath out of reach. Where it is missing, the panel still covers the page.
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
  closeButton.focus();
  return close;
}
