'use strict';

(function () {
  const ui = CastleUI.create(CastleWar);
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000) || 0;
    last = now;
    ui.frame(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
