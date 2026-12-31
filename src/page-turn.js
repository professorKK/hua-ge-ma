// Doodle QR's slideOff transition (MIT, Arman Khan), adapted for our image
// preview and reversible history. The sheet on top always moves out.
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let active;

export function cancelTurn() {
  if (!active) return;
  const { animation, layer } = active;
  active = null;
  animation.cancel();
  layer.remove();
}

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) cancelTurn();
});

export function turnPage(direction) {
  cancelTurn();
  if (!direction || reducedMotion.matches) return;
  // The original slides the complete artwork off, even during playback.
  // An unverified draft only has its drawing canvas to show.
  const img = document.querySelector('#art > img');
  const image = img?.naturalWidth ? img : document.querySelector('#art > canvas');
  if (!image?.animate) return;

  const side = direction < 0 ? 1 : -1;
  const layer = document.createElement('div');
  layer.className = 'page-turn';
  layer.dataset.direction = direction < 0 ? 'previous' : 'next';
  layer.setAttribute('aria-hidden', 'true');
  layer.append(image);
  document.getElementById('sheet').after(layer);
  const animation = layer.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: `translate(${side * 22}%, 5%) rotate(${side * 7}deg)`, opacity: 0 },
    ],
    { duration: 320, easing: 'cubic-bezier(.4, 0, .8, .6)' },
  );
  active = { layer, animation };
  animation.onfinish = () => {
    if (active?.layer === layer) cancelTurn();
  };
  return { started: performance.now() };
}
