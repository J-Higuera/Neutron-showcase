import { useEffect, useState } from 'react';
import PulsarHero from '../components/PulsarHero.jsx';
import DecryptedText from '../components/reactbits/DecryptedText.jsx';
import StarBorder from '../components/reactbits/StarBorder.jsx';
import Magnet from '../components/reactbits/Magnet.jsx';

export default function Hero() {
  // The title animation starts only after two painted frames — if it starts
  // during the initial mount storm, dropped frames make the letters appear to
  // freeze and then pop in at once.
  const [play, setPlay] = useState(false);
  const arrival = document.documentElement.classList.contains('portfolio-entry');
  useEffect(() => {
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setPlay(true);
        // The gallery has committed and the pulsar (or CSS fallback) had a paint.
        const overlay = document.getElementById('portfolio-arrival');
        if (overlay) {
          // The first layout requested the hero fonts. Don't swap its lettering mid-fade.
          document.fonts.ready.then(() => requestAnimationFrame(() => {
            overlay.dispatchEvent(new Event('showcase-painted'));
          }));
        }
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, []);

  const scrollToWorlds = () => {
    document.getElementById('worlds')?.scrollIntoView({ behavior: 'auto' });
  };

  return (
    <header className="hero" id="hero">
      <PulsarHero />

      <div className="hero-frame mono">
        <div className="signature"><strong>Juan Higuera</strong><span>Web Designer &amp; Developer</span></div>
        <a className="discuss" href="https://juanh-portfolio.netlify.app/#contact" rel="noreferrer">Discuss a project <span aria-hidden="true">↗</span></a>
      </div>

      <div className="hero-center">
        <p className="hero-kicker mono">
          {arrival || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'EIGHT DISTINCT WEB EXPERIENCES' : <DecryptedText
            text="EIGHT DISTINCT WEB EXPERIENCES"
            animateOn="view"
            sequential
            speed={28}
            characters="SITESHOWCASE0123456789·"
          />}
        </p>
        <h1 className={`hero-title${play ? ' play' : ''}`} aria-label="Site Showcase">
          {['SITE', 'SHOWCASE'].map((word, w) => (
            <div className="hero-title-line" key={word}>
            {word.split('').map((ch, i) => (
            <span key={i} style={{ animationDelay: `${0.35 + (w * 4 + i) * 0.05}s` }}>
              {ch}
            </span>
            ))}
            </div>
          ))}
        </h1>
        <p className="hero-sub">
          From an interactive 3D workbench to a ceramics studio. Explore the projects and see how I built them.
        </p>
        <div className="hero-actions">
          <Magnet disabled={matchMedia('(prefers-reduced-motion: reduce)').matches} padding={60} magnetStrength={9}>
            <StarBorder
              as="button"
              color="#9db8ff"
              speed="5s"
              className="hero-cta"
              onClick={scrollToWorlds}
            >
              Explore the work ↓
            </StarBorder>
          </Magnet>
        </div>
      </div>

      <div className="hero-foot mono">
        <span>SELECTED WORK</span>
        <span className="hero-scrollcue">
          SCROLL
          <i />
        </span>
        <span>PSR J2035+22</span>
      </div>
    </header>
  );
}