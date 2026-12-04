// Separate the original entrance from Three.js startup. If the page was
// already revealed by the watchdog, a late script must not rewind it.
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('hero-pending')) return;
  const gsap = window.gsap;
  if (!gsap || matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden || window.scrollY > 0) { root.classList.remove('hero-pending'); return; }
  document.querySelectorAll('.hero__stats [data-count]').forEach(el => { el.textContent = '0'; });
  // hero entrance
  gsap.from('.hero__inner > *', { lazy: false, y: 30, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: 0.09, delay: 0.15 });
  gsap.from('.hero__stats .stat', { lazy: false, y: 18, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1, delay: 0.7 });

  // stat count-up
  document.querySelectorAll('[data-count]').forEach((el) => {
    const end = Number(el.dataset.count);
    const obj = { v: 0 };
    gsap.to(obj, {
      v: end, duration: 1.8, ease: 'power2.out', delay: 0.75,
      onUpdate: () => { el.textContent = Math.round(obj.v).toLocaleString('en-US'); },
    });
  });

  root.classList.remove('hero-pending');
})();
