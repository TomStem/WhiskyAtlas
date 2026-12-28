'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { DISTILLERIES, regionLabel } from '../data/distilleries';
import { EMPTY_FILTERS, filterDistilleries, filtersToParams, hasActiveFilters, parseFilters, type Filters } from '../filters';
import { FilterPanel } from '../components/FilterPanel';
import { MapView } from '../components/MapView';
import { FlavourTags, SmokeMeter } from '../components/Tags';
import { DetailLink } from './BackLink';

/** Side columns beside the map on wide screens; bottom sheets below this width. */
const WIDE = '(min-width: 1100px)';
const matches = () => (typeof window.matchMedia === 'function' ? window.matchMedia(WIDE).matches : true);

function useWide() {
  const [wide, setWide] = useState(matches);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(WIDE);
    const onChange = () => setWide(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return wide;
}

type Panel = 'filters' | 'list';

export function HomePage() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const wide = useWide();
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const filtersToggle = useRef<HTMLButtonElement>(null);
  const listToggle = useRef<HTMLButtonElement>(null);
  const previewRef = useRef<HTMLElement>(null);
  const focusPreview = useRef(false);
  // Wide: both columns start open. Narrow: everything starts closed so the map comes first.
  const [open, setOpen] = useState<Record<Panel, boolean>>(() => ({ filters: matches(), list: matches() }));

  useEffect(() => {
    if (selectedSlug && focusPreview.current) {
      previewRef.current?.focus();
      focusPreview.current = false;
    }
  }, [selectedSlug, open]);

  // Moving from a wide to a narrow screen must not leave two sheets stacked on the map.
  useEffect(() => {
    if (!wide) setOpen((o) => (o.filters && o.list ? { filters: true, list: false } : o));
  }, [wide]);

  const filters = parseFilters(new URLSearchParams(params.toString()));
  const results = filterDistilleries(DISTILLERIES, filters);
  const selected = results.find((d) => d.slug === selectedSlug) ?? null;
  const regionMembers = filters.region ? DISTILLERIES.filter((d) => d.region === filters.region) : [];
  const activeCount = (filters.region ? 1 : 0) + (filters.smoke ? 1 : 0) + filters.flavours.length;

  const setFilters = (next: Filters) => {
    const qs = filtersToParams(next).toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const count = results.length;
  const sheetOpen = !wide && (open.filters || open.list);

  const toggle = (panel: Panel) =>
    setOpen((o) => (wide ? { ...o, [panel]: !o[panel] } : { filters: false, list: false, [panel]: !o[panel] }));
  const closeSheets = () => {
    const activeToggle = open.filters ? filtersToggle : listToggle;
    setOpen({ filters: false, list: false });
    activeToggle.current?.focus();
  };

  const closeSelection = () => {
    if (previewRef.current?.contains(document.activeElement)) listToggle.current?.focus();
    setSelectedSlug(null);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    if (sheetOpen) closeSheets();
    else if (selected) closeSelection();
  };

  const statusText =
    count === 0
      ? 'Geen distilleerderijen gevonden'
      : `${count} van ${DISTILLERIES.length} distilleerderijen ${hasActiveFilters(filters) ? 'passen bij je filters' : 'in de atlas'}`;

  const closeButton = (label: string) => (
    <button type="button" className="icon-button" onClick={closeSheets} aria-label={label}>
      <span aria-hidden="true">×</span>
    </button>
  );

  return (
    <div
      className={`stage${(open.filters || selected) && wide ? ' left-open' : ''}${open.list && wide ? ' right-open' : ''}${sheetOpen ? ' sheet-open' : ''}`}
      onKeyDown={onKeyDown}
    >
      <section className="title-card">
        <p className="eyebrow">Whisky Atlas · Schotland</p>
        <h1>Dram voor dram door Schotland</h1>
        <p className="lede">
          {DISTILLERIES.length} distilleerderijen op één kaart. Kies een punt of verfijn op regio, rook en smaak.
        </p>
      </section>

      <MapView
        all={DISTILLERIES}
        active={results}
        selected={selected?.slug}
        onSelect={setSelectedSlug}
        fitTo={regionMembers}
      />

      <div className="col-left">
        {selected && (
          <article ref={previewRef} tabIndex={-1} className="preview" aria-label={`Geselecteerd: ${selected.name}`}>
            <button
              type="button" className="icon-button" onClick={closeSelection}
              aria-label={`Selectie ${selected.name} sluiten`}
            >
              <span aria-hidden="true">×</span>
            </button>
            <p className="eyebrow">
              <span className={`swatch region-${selected.region}`} aria-hidden="true" />
              {regionLabel(selected.region)} · {selected.place}
            </p>
            <h2>{selected.name}</h2>
            <SmokeMeter level={selected.smoke} />
            <FlavourTags flavours={selected.flavours} />
            <p className="preview-whiskies">
              <strong>Whisky's:</strong> {selected.whiskies.map((w) => w.name).join(', ')}
            </p>
            <DetailLink className="button" slug={selected.slug} search={params.toString() ? `?${params}` : ''}>
              Bekijk {selected.name}
            </DetailLink>
          </article>
        )}

        <div id="panel-filters" className="panel panel-filters" hidden={!open.filters}>
          <div className="panel-head">
            <h2>Verfijn de kaart</h2>
            {!wide && closeButton('Filters sluiten')}
          </div>
          <FilterPanel filters={filters} onChange={setFilters} onReset={() => setFilters(EMPTY_FILTERS)} />
        </div>
      </div>

      {count === 0 && (
        <div className="empty">
          <p>Geen enkele distilleerderij combineert deze keuzes. Probeer een filter te verruimen.</p>
          <button type="button" className="button" onClick={() => setFilters(EMPTY_FILTERS)}>
            Alle filters wissen
          </button>
        </div>
      )}

      <div className="dock">
        <p role="status" className="count">{statusText}</p>
        <div className="dock-buttons">
          <button
            ref={filtersToggle} type="button" className="toggle" aria-expanded={open.filters} aria-controls="panel-filters"
            onClick={() => toggle('filters')}
          >
            <span>Filters</span>
            {' '}
            {activeCount > 0 && <span className="badge">{activeCount}{' '}<span className="sr-only">actief</span></span>}
          </button>
          <button
            ref={listToggle} type="button" className="toggle" aria-expanded={open.list} aria-controls="panel-list"
            onClick={() => toggle('list')}
          >
            <span>Lijst</span>{' '}<span className="badge">{count}</span>
          </button>
        </div>
      </div>

      <section id="panel-list" className="panel panel-list" hidden={!open.list} aria-labelledby="results-title">
        <div className="panel-head">
          <h2 id="results-title">Distilleerderijen</h2>
          {!wide && closeButton('Lijst sluiten')}
        </div>
        {count === 0 ? (
          <p className="hint">Geen resultaten bij deze filters.</p>
        ) : (
          <ul className="cards">
            {results.map((d) => (
              <li key={d.slug} className={`card region-${d.region}${selected?.slug === d.slug ? ' is-selected' : ''}`}>
                <h3>
                  <DetailLink slug={d.slug} search={params.toString() ? `?${params}` : ''}>{d.name}</DetailLink>
                </h3>
                <p className="meta">
                  <span className={`swatch region-${d.region}`} aria-hidden="true" />
                  {regionLabel(d.region)} · {d.place}
                </p>
                <SmokeMeter level={d.smoke} />
                <FlavourTags flavours={d.flavours} />
                <button
                  type="button" className="link-button" aria-pressed={selected?.slug === d.slug}
                  aria-label={`Toon ${d.name} op de kaart`}
                  onClick={() => {
                    if (!wide) focusPreview.current = true;
                    setSelectedSlug(d.slug);
                    if (!wide) setOpen({ filters: false, list: false });
                  }}
                >
                  Toon op kaart
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
