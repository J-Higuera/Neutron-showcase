const AGENTS = [
  {
    id: '01',
    name: 'Direction',
    role: 'A clear point of view',
    text: 'A distinct visual language gives each world its own atmosphere and purpose.',
  },
  {
    id: '02',
    name: 'Craft',
    role: 'Form meets function',
    text: 'Structure, typography, imagery, and motion work together as one experience.',
  },
  {
    id: '03',
    name: 'Refinement',
    role: 'Details that hold together',
    text: 'Responsive layouts and considered interactions bring the details into focus.',
  },
];

export default function System() {
  return (
    <section className="system" id="system">
      <p className="section-eyebrow mono">— THE SYSTEM</p>
      <h2 className="section-title" data-reveal>
        ONE DENSE CORE
      </h2>
      <p className="system-lead">
        Site Showcase brings together eight web experiences. Every world
        offers a different point of view — united here by attention to
        direction, craft, and refinement.
      </p>

      <div className="agent-chain">
        {AGENTS.map(agent => (
          <article className="agent-card" key={agent.id}>
            <span className="agent-id mono">{agent.id}</span>
            <h3 className="agent-name">{agent.name}</h3>
            <p className="agent-role mono">{agent.role}</p>
            <p className="agent-text">{agent.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
