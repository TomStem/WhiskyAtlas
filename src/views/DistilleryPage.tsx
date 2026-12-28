import { DISTILLERIES, flavourLabel, getDistillery, REGIONS } from '../data/distilleries';
import { MapView } from '../components/MapView';
import { FlavourTags, SmokeMeter } from '../components/Tags';
import { BackLink, DetailLink } from './BackLink';
import { NotFoundPage } from './NotFoundPage';

export function DistilleryPage({ slug }: { slug: string }) {
  const d = getDistillery(slug);

  if (!d) return <NotFoundPage what="distilleerderij" />;

  const region = REGIONS.find((r) => r.id === d.region)!;
  const siblings = DISTILLERIES.filter((x) => x.region === d.region && x.slug !== d.slug);
  const ns = d.lat >= 0 ? 'N' : 'Z', ew = d.lon >= 0 ? 'O' : 'W';

  return (
    <div className={`page detail region-${d.region}`}>
      <nav aria-label="Kruimelpad">
        <BackLink />
      </nav>
      <header className="detail-head">
        <p className="eyebrow">
          <span className={`swatch region-${d.region}`} aria-hidden="true" />
          {region.label}
        </p>
        <h1>{d.name}</h1>
        <p className="lede">{d.summary ?? 'Distilleerderij op de kaart van Schotland.'}</p>
      </header>

      <div className="detail-grid">
        <div className="detail-main">
          <section aria-labelledby="feiten">
            <h2 id="feiten">Feiten</h2>
            <dl className="facts">
              <div><dt>Regio</dt><dd>{region.label}</dd></div>
              <div><dt>Plaats</dt><dd>{d.place}</dd></div>
              {d.founded && <div><dt>Opgericht</dt><dd>{d.founded} (algemeen vermeld jaar)</dd></div>}
              <div>
                <dt>Locatie</dt>
                <dd>ca. {Math.abs(d.lat).toFixed(2)}° {ns}, {Math.abs(d.lon).toFixed(2)}° {ew}</dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="smaak">
            <h2 id="smaak">Smaakprofiel</h2>
            {d.smoke && d.flavours ? (
              <>
                <SmokeMeter level={d.smoke} />
                <FlavourTags flavours={d.flavours} />
                <p className="hint">
                  Typische huisstijl: {d.flavours.map((f) => flavourLabel(f).replace(/ \(.*\)/, '').toLowerCase()).join(', ')}.
                  Individuele uitvoeringen kunnen afwijken.
                </p>
              </>
            ) : <p className="hint">Nog geen smaakprofiel beschikbaar.</p>}
          </section>

          <section aria-labelledby="whiskys">
            <h2 id="whiskys">Whisky's</h2>
            {d.whiskies && d.whiskies.length > 0 ? (
              <ul className="whiskies">
                {d.whiskies.map((w) => (
                  <li key={w.name}><strong>{w.name}</strong><span>{w.note}</span></li>
                ))}
              </ul>
            ) : <p className="hint">Nog geen whiskyselecties beschikbaar.</p>}
          </section>
        </div>

        <aside className="detail-map" aria-label="Locatie">
          <MapView
            all={DISTILLERIES} active={[d]} selected={d.slug} fitTo={[d]} minWidth={150}
          />
        </aside>
      </div>

      {siblings.length > 0 && (
        <section aria-labelledby="meer">
          <h2 id="meer">Meer uit {region.label}</h2>
          <ul className="siblings">
            {siblings.map((s) => (
              <li key={s.slug}><DetailLink slug={s.slug}>{s.name}</DetailLink></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
