import './hand.js';
import { GLYPHS } from './engine/ink.js';
import { search } from './engine/search.js';

let active;
self.onmessage = async ({ data: { id, job } }) => {
  active = id;
  if (!job) return;
  Object.assign(GLYPHS, job.han);
  try {
    const pages = await search(
      job,
      () => active === id,
    );
    if (active === id) self.postMessage({ id, pages });
  } catch (error) {
    self.postMessage({ id, error: String(error) });
  }
};
