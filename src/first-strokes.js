// All the hand-drawn codes start with the same three corner squares. We can
// start them as soon as the upper edge of the new sheet is visible. The data
// strokes and exports still wait for a verified layout.
export const penDelay = 165;
export const cornerDuration = 900;

export function startCorners(layer, size, currentInk, started) {
  const ctx = layer.getContext('2d');
  const start = started + penDelay;
  let progress = 0;
  let last = start;
  let layout;
  let resolve;
  const done = new Promise((r) => {
    resolve = r;
  });

  function corner(x, y, t) {
    if (t <= 0) return;
    ctx.beginPath();
    ctx.moveTo(x + 1, y + 0.5);
    ctx.arcTo(x + 6.5, y + 0.5, x + 6.5, y + 6.5, 0.5);
    ctx.arcTo(x + 6.5, y + 6.5, x + 0.5, y + 6.5, 0.5);
    ctx.arcTo(x + 0.5, y + 6.5, x + 0.5, y + 0.5, 0.5);
    ctx.arcTo(x + 0.5, y + 0.5, x + 6.5, y + 0.5, 0.5);
    ctx.setLineDash(t < 0.7 ? [(23.2 * t) / 0.7, 26] : []);
    ctx.stroke();
    if (t > 0.7) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 2, y + 2, 3, Math.min(3, (t - 0.7) * 10));
      ctx.clip();
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x + 2, y + 2, 3, 3, 0.4);
      else ctx.rect(x + 2, y + 2, 3, 3);
      ctx.fill();
      ctx.restore();
    }
  }

  const frame = (now) => {
    if (layer.parentElement?.id !== 'art') return resolve();
    if (now >= start) {
      const dt = Math.min(50, now - last);
      last = now;
      // Keep the pen moving even when a slower device needs a second scan.
      const speed = layout || progress < 0.62 ? 1 : (1 - progress) / 0.38;
      progress = Math.min(1, progress + (dt / cornerDuration) * speed);
      const blend = layout ? Math.min(1, Math.max(0, (now - layout.at) / 120)) : 0;
      const n = size + ((layout?.size ?? size) - size) * blend;
      const unit = layer.width / (n + 8);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, layer.width, layer.height);
      ctx.setTransform(unit, 0, 0, unit, 4 * unit, 4 * unit);
      ctx.strokeStyle = ctx.fillStyle = currentInk();
      ctx.lineWidth = 1;
      ctx.lineCap = 'round';
      corner(0, 0, progress * 3);
      corner(n - 7, 0, progress * 3 - 1);
      corner(0, n - 7, progress * 3 - 2);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (progress >= 1 && layout && (layout.size === size || blend >= 1)) return resolve();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  return {
    layer,
    finish(actualSize) {
      layout = { size: actualSize, at: performance.now() };
      return done;
    },
  };
}
