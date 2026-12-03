import roster from '../generated-showcase-roster.json';
import thumbsManifest from '../thumbs-manifest.json';
import TiltedCard from '../components/reactbits/TiltedCard.jsx';
import StarBorder from '../components/reactbits/StarBorder.jsx';
import Magnet from '../components/reactbits/Magnet.jsx';

const ORBIT_ORDER = [
  'Systems & tools',
  'Art & culture',
  'Gallery',
  'Game worlds',
  'Food & craft',
  'Commerce',
  'Workbench',
];

// Roster names carry the deployed page title, which uses either "Name | Descriptor"
// or "Name — Descriptor". The card shows the NAME; the descriptor moves to the
// subname line. Titles are raw HTML text, so decode &amp; before displaying it in React.
const decodeEntities = s => s.replace(/&amp;/g, '&');
const shortName = entry => decodeEntities(entry.name.split(/\s*[|—]\s*/)[0].trim());
const subName = entry =>
  decodeEntities(entry.name.split(/\s*[|—]\s*/).slice(1).join(' ').trim());
// Hashed filename from the manifest — a fresh URL per regeneration, so no
// CDN or browser cache can ever pin an old card. Plain name is the fallback.
const thumb = entry => `thumbs/${thumbsManifest[entry.folder] ?? `${entry.folder}.jpg`}`;

function WorldRow({ entry, index, flip }) {
  return (
    <article className={`world-row${flip ? ' flip' : ''}`} data-reveal>
      <div className="world-media">
        <TiltedCard
          imageSrc={thumb(entry)}
          altText={entry.name}
          containerHeight="100%"
          containerWidth="100%"
          imageHeight="100%"
          imageWidth="100%"
          rotateAmplitude={9}
          scaleOnHover={1.06}
          showMobileWarning={false}
          showTooltip={false}
          displayOverlayContent
          overlayContent={
            <span className="world-chip mono">
              W.{String(index).padStart(2, '0')} · {entry.motif.toUpperCase()}
            </span>
          }
        />
      </div>
      <div className="world-info">
        <p className="world-index mono">W.{String(index).padStart(2, '0')}</p>
        <h3 className="world-name">{shortName(entry)}</h3>
        {subName(entry) && <p className="world-subname">{subName(entry)}</p>}
        <p className="world-premise">{entry.premise}</p>
        <p className="world-mood">{entry.mood}</p>
        <div className="world-tags mono">
          <span>{entry.shape.toUpperCase()}</span>
          <span>{entry.state.toUpperCase()}</span>
        </div>
        <Magnet padding={40} magnetStrength={12}>
          <StarBorder
            as="a"
            href={entry.href}
            target="_blank"
            rel="noreferrer"
            color="#9db8ff"
            speed="6s"
            className="world-cta"
          >
            ENTER WORLD ↗
          </StarBorder>
        </Magnet>
      </div>
    </article>
  );
}

const worlds = ORBIT_ORDER.flatMap(category =>
  roster.entries.filter(entry => entry.category === category)
    .map((entry, i) => ({ entry, flip: i % 2 === 1 }))
);

export default function Orbits() {
  return (
    <section className="worlds" id="worlds">
      <p className="section-eyebrow mono">— THE COLLECTION</p>
      <h2 className="section-title" data-reveal>
        SEVEN WORLDS
      </h2>
      <p className="worlds-lead">
        Explore seven independent websites. Choose a project below to visit it.
      </p>

      <div className="orbit-list">
        {worlds.map(({ entry, flip }, i) => (
          <WorldRow key={entry.slug} entry={entry} index={i + 1} flip={flip} />
        ))}
      </div>
    </section>
  );
}
