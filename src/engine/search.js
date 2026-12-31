// Looks for a good page for as long as it is given. Runs in workers, or in the page if they are unavailable.
const { breathe } = require('./common.js');
const { sizesFor } = require('./words.js');
const { begin, improve, finish } = require('./doodle-page.js');
const { search: searchIcons } = require('./icon-page.js');

const DRAFTING = 0.3; // share of the time spent on first drafts; the rest goes into improving the best one
const HEAT = 9; // how much worse a page may get for a while, in points
const DUDS = 40; // layouts that may fail before a message counts as impossible

const randomSeed = () => Math.floor(Math.random() * 2 ** 32);

async function search(job, wanted, seed = randomSeed) {
  return (job.look === 'icons' ? searchIcons : searchDoodles)(job, wanted, seed);
}

async function searchDoodles({ text, message, ms, version }, wanted, seed) {
  const sizes = version ? [version] : sizesFor(text, message);
  if (!sizes.length) return [];
  const start = performance.now();
  const spent = () => (performance.now() - start) / ms;
  let pause = start;
  const rest = async () => {
    if (performance.now() - pause > 40) {
      await breathe();
      pause = performance.now();
    }
  };

  let draft = null;
  let duds = 0;
  for (
    let turn = Math.floor(Math.random() * sizes.length);
    wanted() && (spent() < DRAFTING || !draft) && duds < DUDS;
    turn++
  ) {
    const next = begin({ text, message, version: sizes[turn % sizes.length], seed: seed() });
    if (!next) duds++;
    else if (!draft || next.best.score < draft.best.score) draft = next;
    await rest();
  }
  while (draft && wanted() && spent() < 1) {
    improve(draft, spent() < 0.85 ? HEAT * (0.85 - spent()) : 0);
    await rest();
  }
  return draft && wanted() ? [finish(draft)] : [];
}

module.exports = { search };
