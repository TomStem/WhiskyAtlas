import { flavourLabel, smokeLabel, type FlavourId, type SmokeLevel } from '../data/distilleries';

export function SmokeMeter({ level }: { level: SmokeLevel }) {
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

export function FlavourTags({ flavours }: { flavours: FlavourId[] }) {
  return (
    <ul className="tags" aria-label="Smaakprofiel">
      {flavours.map((f) => <li key={f}>{flavourLabel(f).replace(/ \(.*\)/, '')}</li>)}
    </ul>
  );
}
