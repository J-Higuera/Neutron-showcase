/* Canonical portfolio ring/fade; readiness belongs to the actual Showcase host. */
(() => {
  const loader = document.getElementById('site-loader');
  const root = document.getElementById('root');
  const status = document.getElementById('showcase-load-status');
  const cancel = document.getElementById('showcase-load-cancel');
  const failure = document.getElementById('showcase-load-failure');
  if (!loader || !root) return;
  let terminal = false;
  let checking = false;
  let fading = false;
  let fadeTimer;
  let loaded = document.readyState === 'complete';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  loader.setAttribute('aria-hidden', 'true');
  root.inert = true;
  root.setAttribute('aria-busy', 'true');
  document.body.classList.add('showcase-loading');
  const finish = () => {
    document.documentElement.classList.remove('loading');
    document.body.classList.remove('loading', 'showcase-loading');
    root.inert = false;
    root.removeAttribute('aria-busy');
    loader.remove();
    cancel.remove();
    status.remove();
  };
  const fail = () => {
    if (terminal) return;
    terminal = true;
    observer.disconnect();
    clearTimeout(fadeTimer);
    loader.removeEventListener('transitionend', finishSuccess);
    finish();
    root.inert = true;
    failure.hidden = false;
    failure.querySelector('h1').focus({preventScroll:true});
  };
  const finishSuccess = () => {
    if (terminal) return;
    terminal = true;
    clearTimeout(fadeTimer);
    finish();
  };
  cancel.addEventListener('click', fail);
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  const ready = async () => {
    if (terminal || fading || checking || !loaded || !root.querySelector('.hero-title.play') || !root.querySelector('#worlds')) return;
    checking = true;
    if ([...document.querySelectorAll('link[rel=stylesheet]')].some(link => !link.sheet || link.sheet.cssRules.length === 0)) { fail(); return; }
    try {
      await document.fonts.ready;
      await frame(); await frame();
      // Await the existing heading's own entrance, never an artificial dwell timer.
      await Promise.all(root.querySelector('.hero-title').getAnimations({subtree:true}).filter(a => a.effect.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
      await frame();
      if (terminal) return;
      const title = root.querySelector('.hero-title.play');
      if (!title || !root.querySelector('#worlds') || ![...title.children].every(letter => +getComputedStyle(letter).opacity === 1)) { fail(); return; }
      fading = true;
      observer.disconnect();
      loader.classList.add('done');
      cancel.remove();
      // Exact donor 0.5s CSS fade, transition completion and 1200ms safety fallback.
      loader.addEventListener('transitionend', finishSuccess, { once: true });
      if (reduced) finishSuccess();
      else fadeTimer = setTimeout(finishSuccess, 1200);
    } catch { fail(); }
  };
  const observer = new MutationObserver(ready);
  observer.observe(root, {childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  window.addEventListener('load', () => { loaded = true; if ([...document.querySelectorAll('link[rel=stylesheet]')].some(link => !link.sheet || link.sheet.cssRules.length === 0)) fail(); else ready(); }, {once:true});
  window.addEventListener('error', event => {
    if (event.target instanceof HTMLScriptElement || (event.target instanceof HTMLLinkElement && event.target.rel === 'stylesheet') || event.target === window) fail();
  }, true);
  window.addEventListener('unhandledrejection', fail);
  ready();
})();
