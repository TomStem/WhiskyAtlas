import { FLAVOURS, REGIONS, SMOKE_LEVELS, type FlavourId, type RegionId, type SmokeLevel } from '../data/distilleries';
import { hasActiveFilters, type Filters } from '../filters';

interface Props {
  filters: Filters;
  onChange: (next: Filters) => void;
  onReset: () => void;
}

export function FilterPanel({ filters, onChange, onReset }: Props) {
  const toggleFlavour = (id: FlavourId) =>
    onChange({
      ...filters,
      flavours: filters.flavours.includes(id) ? filters.flavours.filter((f) => f !== id) : [...filters.flavours, id],
    });

  return (
    <form className="filters" aria-label="Filters" onSubmit={(e) => e.preventDefault()}>
      <fieldset>
        <legend>Regio</legend>
        <div className="chips">
          <label className="chip">
            <input type="radio" name="regio" checked={!filters.region} onChange={() => onChange({ ...filters, region: null })} />
            <span>Alle regio's</span>
          </label>
          {REGIONS.map((r) => (
            <label className="chip" key={r.id}>
              <input
                type="radio" name="regio" checked={filters.region === r.id}
                onChange={() => onChange({ ...filters, region: r.id as RegionId })}
              />
              <span><i className={`swatch region-${r.id}`} aria-hidden="true" />{r.label}</span>
            </label>
          ))}
        </div>
        {filters.region && <p className="hint">{REGIONS.find((r) => r.id === filters.region)!.blurb}</p>}
      </fieldset>

      <fieldset>
        <legend>Rokerigheid</legend>
        <div className="chips">
          <label className="chip">
            <input type="radio" name="rook" checked={!filters.smoke} onChange={() => onChange({ ...filters, smoke: null })} />
            <span>Alles</span>
          </label>
          {SMOKE_LEVELS.map((s) => (
            <label className="chip" key={s.id} title={s.hint}>
              <input
                type="radio" name="rook" checked={filters.smoke === s.id}
                onChange={() => onChange({ ...filters, smoke: s.id as SmokeLevel })}
              />
              <span>{s.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Smaakprofiel</legend>
        <div className="chips">
          {FLAVOURS.map((f) => (
            <label className="chip" key={f.id}>
              <input type="checkbox" checked={filters.flavours.includes(f.id)} onChange={() => toggleFlavour(f.id)} />
              <span>{f.label}</span>
            </label>
          ))}
        </div>
        <p className="hint">Meerdere smaken: je ziet distilleerderijen met minstens één van de gekozen smaken.</p>
      </fieldset>

      <button type="button" className="button secondary" onClick={onReset} disabled={!hasActiveFilters(filters)}>
        Filters wissen
      </button>
    </form>
  );
}
