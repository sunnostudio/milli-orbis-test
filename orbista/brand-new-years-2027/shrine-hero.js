(() => {
  const hero = document.querySelector('.shrine-hero');
  if (!hero) return;

  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!finePointer.matches || reduceMotion.matches) return;

  let frame = 0;
  let targetX = 0;
  let targetY = 0;

  const apply = () => {
    frame = 0;
    hero.style.setProperty('--hero-px', `${targetX.toFixed(2)}px`);
    hero.style.setProperty('--hero-py', `${targetY.toFixed(2)}px`);
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(apply);
  };

  hero.addEventListener('pointermove', (event) => {
    const rect = hero.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    targetX = x * -12;
    targetY = y * -9;
    schedule();
  }, { passive: true });

  hero.addEventListener('pointerleave', () => {
    targetX = 0;
    targetY = 0;
    schedule();
  }, { passive: true });
})();
