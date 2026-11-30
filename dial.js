// Chronograph run: the hand times the old load (358 ms), flies back,
// then times the new one (167 ms) in real milliseconds. Without JS, or with
// reduced motion, the dial simply shows its final reading.
(() => {
  const host = document.querySelector('[data-dial]');
  const dial = host && host.querySelector('.dial');
  if (!dial || !dial.animate) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const hand = dial.querySelector('.d-hand-new');
  const ghost = dial.querySelector('.d-hand-old');
  const arcOld = dial.querySelector('.d-arc-old');
  const arcNew = dial.querySelector('.d-arc-new');
  const readOld = dial.querySelector('.d-read-old');
  const fades = [...dial.querySelectorAll('.d-fade')].filter((n) => n !== ghost && n !== readOld);
  const OLD = 358, NEW = 167, deg = (ms) => (ms / 400) * 360;

  const set = (el, prop, value) => { el.style[prop] = value; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const run = (el, frames, opts) => el.animate(frames, { fill: 'forwards', ...opts }).finished;

  // Arm: hands at zero, arcs empty, readings hidden.
  dial.classList.add('is-armed');
  set(hand, 'transform', 'rotate(0deg)');
  set(arcOld, 'strokeDasharray', '0 400');
  set(arcNew, 'strokeDasharray', '0 400');

  async function play() {
    await wait(350);
    // Lap 1: the old load time, timed in real milliseconds.
    await Promise.all([
      run(hand, [{ transform: 'rotate(0deg)' }, { transform: `rotate(${deg(OLD)}deg)` }], { duration: OLD, easing: 'linear' }),
      run(arcOld, [{ strokeDasharray: '0 400' }, { strokeDasharray: `${OLD} ${400 - OLD}` }], { duration: OLD, easing: 'linear' }),
    ]);
    ghost.style.opacity = '1';
    readOld.style.opacity = '1';
    await wait(260);
    // Flyback to zero.
    await run(hand, [{ transform: `rotate(${deg(OLD)}deg)` }, { transform: 'rotate(0deg)' }], { duration: 240, easing: 'cubic-bezier(.23,1,.32,1)' });
    await wait(120);
    // Lap 2: the new load time.
    await Promise.all([
      run(hand, [{ transform: 'rotate(0deg)' }, { transform: `rotate(${deg(NEW)}deg)` }], { duration: NEW, easing: 'linear' }),
      run(arcNew, [{ strokeDasharray: '0 400' }, { strokeDasharray: `${NEW} ${400 - NEW}` }], { duration: NEW, easing: 'linear' }),
    ]);
    // Hand stops dead with a tiny mechanical recoil.
    run(hand, [
      { transform: `rotate(${deg(NEW)}deg)` },
      { transform: `rotate(${deg(NEW) + 1.2}deg)` },
      { transform: `rotate(${deg(NEW)}deg)` },
    ], { duration: 140, easing: 'ease-out' });
    fades.forEach((n) => { n.style.opacity = '1'; });
    await wait(400);
    // Hand back to the stylesheet's final state.
    [hand, arcOld, arcNew].forEach((n) => { n.getAnimations().forEach((a) => a.cancel()); n.removeAttribute('style'); });
    [ghost, readOld, ...fades].forEach((n) => n.removeAttribute('style'));
    dial.classList.remove('is-armed');
  }

  // Run once, when the dial is actually on screen.
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); play(); }
  }, { threshold: 0.45 });
  io.observe(dial);
})();
