import { useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import worlds from '../worlds.json';
import thumbs from '../thumbs-manifest.json';
import TiltedCard from '../components/reactbits/TiltedCard.jsx';
import StarBorder from '../components/reactbits/StarBorder.jsx';

const paths = {
  'All work': [],
  'Engineering': ['3d-model-viewer', 'chewa-electronics', 'matrix-infrastructure', 'movie-library'],
  'Client experiences': ['kiln-clay-portland', 'frondosa-nursery-shop', 'miga-sourdough-bakery', 'triple-play-studio']
};
// A tab can bring a distant thumbnail straight to the first screen.
const leadCards = new Set([
  ...worlds.slice(0, 2).map(entry => entry.folder),
  ...Object.values(paths).flatMap(ids => ids.slice(0, 2)),
]);

const introductions = Object.entries(paths).map(([path, ids]) => {
  const first = worlds.find(entry => entry.folder === ids[0]);
  return [path, first ? `All eight projects, starting with ${first.name}.`
    : 'Explore all eight projects, or choose which to see first.'];
});

function WorldRow({ entry, index }) {
  const {name,folder,tag,premise,decision,proof}=entry;
  const href=`./${folder}/index.html`;
  return <article className={`world-row${index%2?' flip':''}`} id={folder} data-reveal>
    <a className="world-media" href={href} aria-label={`Open ${name}`}>
      <TiltedCard warmImage={leadCards.has(folder)} imageSrc={`./thumbs/${thumbs[folder]}`} altText={`${name} preview`}
        containerHeight="100%" containerWidth="100%" imageHeight="100%" imageWidth="100%"
        rotateAmplitude={5} scaleOnHover={1.025} showMobileWarning={false} showTooltip={false}/>
    </a>
    <div className="world-info">
      <p className="world-index mono">{tag}</p>
      <h3 className="world-name">{name}</h3>
      <p className="world-premise">{premise}</p>
      <div className="world-actions">
        <StarBorder as="a" href={href} color="#9db8ff" speed="6s" className="world-cta" aria-label={`Preview ${name}`}>
          Preview site <span aria-hidden="true">↗</span>
        </StarBorder>
      </div>
      <details className="build-note">
        <summary>How it works &amp; where it fits</summary>
        <div><p>{decision}</p><p>{proof}</p></div>
      </details>
    </div>
  </article>;
}

export default function Orbits() {
  const initial = new URLSearchParams(location.search).get('first');
  const [path,setPath] = useState(Object.hasOwn(paths,initial) ? initial : 'All work');
  const list = useRef(null);
  function choose(next) {
    if (path === next) return;
    setPath(next);
    // Reorder in place. Sliding a project across seven rows crosses other links
    // and can leave the viewport empty until the projection catches up.
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      list.current.getAnimations?.().forEach(animation => animation.cancel());
      list.current.animate?.([{ opacity: .8, transform: 'translateY(6px)' },
        { opacity: 1, transform: 'none' }], { duration: 240, easing: 'ease-out' });
    }
    const current = new URL(location.href);
    if(next==='All work')current.searchParams.delete('first');
    else current.searchParams.set('first',next);
    current.hash='worlds';
    try { history.replaceState(null,'',current.href); } catch { /* Opaque sandbox: keep the selected ordering in memory. */ }
  }
  const picks=paths[path];
  const sorted=[...picks.map(id=>worlds.find(w=>w.folder===id)), ...worlds.filter(w=>!picks.includes(w.folder))];
  useEffect(()=>{
    const focusHash=()=>{
      const id=location.hash.slice(1);
      if(worlds.some(w=>w.folder===id)||id==='worlds')requestAnimationFrame(()=>{
        document.getElementById(id)?.scrollIntoView({behavior:'instant',block:'start'});
      });
    };
    focusHash();window.addEventListener('hashchange',focusHash);
    return ()=>window.removeEventListener('hashchange',focusHash);
  },[]);
  return <MotionConfig reducedMotion="user">
    <section className="worlds" id="worlds">
      <p className="section-eyebrow mono">SELECTED WORK</p>
      <h2 className="section-title" data-reveal>The collection</h2>
      <div className="routes" role="group" aria-label="Choose what to see first">
        {Object.keys(paths).map(p=><button key={p} aria-pressed={path===p} onClick={()=>choose(p)}>{p}</button>)}
      </div>
      <p className="path-status" aria-live="polite" aria-atomic="true">
        {introductions.map(([key, text]) => (
          <span key={key} aria-hidden={key !== path}>{text}</span>
        ))}
      </p>
      <div className="orbit-list" ref={list}>
        {sorted.map((entry,i)=><WorldRow key={entry.folder} entry={entry} index={i}/>)}
      </div>
    </section>
  </MotionConfig>;
}