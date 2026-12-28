import { flavourLabel, smokeLabel, type Distillery } from '../data/distilleries';

export function SmokeMeter({ level }: { level: Distillery['smoke'] }) {
  const n = level === 'licht' ? 1 : level === 'matig' ? 2 : 3;
  return (
    <span className="smoke">
      <span className="smoke-dots" aria-hidden="true">
        {[1, 2, 3].map((i) => <span key={i} className={i <= n ? 'on' : ''} />)}
      </span>
      <span>Rook: {smokeLabel(level).toLowerCase()}</span>
    </span>
  );
}

export function FlavourTags({ flavours }: { flavours: Distillery['flavours'] }) {
  return (
    <ul className="tags" aria-label="Smaakprofiel">
      {flavours.map((f) => <li key={f}>{flavourLabel(f).replace(/ \(.*\)/, '')}</li>)}
    </ul>
  );
}
