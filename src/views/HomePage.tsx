'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { DISTILLERIES, regionLabel } from '../data/distilleries';
import { EMPTY_FILTERS, filterDistilleries, filtersToParams, hasActiveFilters, hasSearch, parseFilters, sortByName, type Filters } from '../filters';
import { FilterPanel } from '../components/FilterPanel';
import { MapView } from '../components/MapView';
import { DistilleryDialog } from '../components/DistilleryDialog';
import { FlavourTags, SmokeMeter } from '../components/Tags';
import { DetailLink } from './BackLink';

/** Side columns beside the map on wide screens; bottom sheets below this width. */
const WIDE = '(min-width: 1100px)';

function useWide() {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(WIDE);
    const onChange = () => setWide(mql.matches);
    onChange();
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
  // Zoomed to from the list without opening the detail dialog.
  const [focusedSlug, setFocusedSlug] = useState<string | null>(null);
  const filtersToggle = useRef<HTMLButtonElement>(null);
  const listToggle = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | SVGElement | null>(null);
  // Wide: both columns start open. Narrow: everything starts closed so the map comes first.
  const [open, setOpen] = useState<Record<Panel, boolean>>({ filters: true, list: true });

  // Moving from a wide to a narrow screen must not leave two sheets stacked on the map.
  useEffect(() => {
    if (!wide) setOpen((o) => (o.filters && o.list ? { filters: false, list: false } : o));
  }, [wide]);

  const urlFilters = parseFilters(new URLSearchParams(params.toString()));
  // The input is the source of truth while typing; the URL follows so links and "terug" keep the search.
  const [query, setQuery] = useState(urlFilters.query ?? '');
  useEffect(() => {
    const syncSearch = () => setQuery(parseFilters(new URLSearchParams(window.location.search)).query ?? '');
    window.addEventListener('popstate', syncSearch);
    return () => window.removeEventListener('popstate', syncSearch);
  }, []);
  const filters: Filters = { ...urlFilters, query };
  const results = sortByName(filterDistilleries(DISTILLERIES, filters));
  const searching = hasSearch(filters);
  const filtered = hasActiveFilters(filters);
  const selected = results.find((d) => d.slug === selectedSlug) ?? null;
  const mapTarget = selected ?? results.find((d) => d.slug === focusedSlug) ?? null;
  const regionMembers = filters.region ? DISTILLERIES.filter((d) => d.region === filters.region) : [];
  const activeCount = (filters.region ? 1 : 0) + (filters.smoke ? 1 : 0) + filters.flavours.length;

  const setFilters = (next: Filters) => {
    const qs = filtersToParams({ ...next, query: next.query ?? query }).toString();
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

  const select = (slug: string) => {
    const activeElement = document.activeElement;
    opener.current = activeElement instanceof HTMLElement || activeElement instanceof SVGElement ? activeElement : null;
    setSelectedSlug(slug);
    setFocusedSlug(null);
  };
  const showOnMap = (slug: string) => {
    setSelectedSlug(null);
    setFocusedSlug(slug);
    if (!wide) {
      setOpen({ filters: false, list: false });
      listToggle.current?.focus();
    }
  };
  const closeSelection = () => {
    const target = opener.current;
    (target?.isConnected && !target.closest('[hidden]') ? target : listToggle.current)?.focus();
    // Keep the map on this marker (not re-clustered) so focus can return to it.
    setFocusedSlug(selectedSlug);
    setSelectedSlug(null);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && sheetOpen) closeSheets();
  };

  const statusText =
    count === 0
      ? 'Geen distilleerderijen gevonden'
      : `${count} van ${DISTILLERIES.length} distilleerderijen ${
          searching || filtered
            ? `passen bij je ${searching && filtered ? 'zoekopdracht en filters' : searching ? 'zoekopdracht' : 'filters'}`
            : 'in de atlas'
        }`;
  const clearSearch = () => {
    setQuery('');
    setFilters({ ...filters, query: '' });
  };

  const closeButton = (label: string) => (
    <button type="button" className="icon-button" onClick={closeSheets} aria-label={label}>
      <span aria-hidden="true">×</span>
    </button>
  );

  return (
    <div
      className={`stage${open.filters && wide ? ' left-open' : ''}${open.list && wide ? ' right-open' : ''}${sheetOpen ? ' sheet-open' : ''}`}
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
        selected={mapTarget?.slug}
        onSelect={select}
        fitTo={mapTarget ? [mapTarget] : regionMembers}
        minWidth={mapTarget ? 85 : undefined}
        onClearTarget={() => {
          setSelectedSlug(null);
          setFocusedSlug(null);
        }}
      />

      <div className="col-left">
        <div id="panel-filters" className="panel panel-filters" hidden={!open.filters}>
          <div className="panel-head">
            <h2>Verfijn de kaart</h2>
            {!wide && closeButton('Filters sluiten')}
          </div>
          <FilterPanel filters={filters} onChange={setFilters} onReset={() => setFilters({ ...EMPTY_FILTERS, query })} />
        </div>
      </div>

      {count === 0 && (
        <div className="empty">
          <p>
            {searching && filtered
              ? `Geen enkele distilleerderij met “${query.trim()}” in de naam past bij je filters.`
              : searching
                ? `Geen enkele distilleerderij met “${query.trim()}” in de naam.`
                : 'Geen enkele distilleerderij combineert deze keuzes. Probeer een filter te verruimen.'}
          </p>
          {searching && (
            <button type="button" className="button" onClick={clearSearch}>Zoekopdracht wissen</button>
          )}
          {filtered && (
            <button type="button" className="button" onClick={() => setFilters({ ...EMPTY_FILTERS, query })}>
              Alle filters wissen
            </button>
          )}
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
          <a
            className="source-link"
            href="https://www.scotch-whisky.org.uk/discover-scotch/distillery-map/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Bron: SWA
          </a>
          {!wide && closeButton('Lijst sluiten')}
        </div>
        <div className="list-search" role="search">
          <label htmlFor="list-search-input">Zoek op naam</label>
          <input
            id="list-search-input" type="search" value={query} autoComplete="off" maxLength={60}
            placeholder="Bijv. Glen" aria-describedby="list-search-hint"
            onChange={(e) => {
              setQuery(e.target.value);
              setFilters({ ...filters, query: e.target.value });
            }}
          />
          <p id="list-search-hint" className="hint">Filtert de lijst en de kaart, samen met de filters.</p>
        </div>
        {count === 0 ? (
          <p className="hint">
            {searching && filtered ? 'Geen resultaten bij deze zoekopdracht en filters.' : searching ? 'Geen resultaten bij deze zoekopdracht.' : 'Geen resultaten bij deze filters.'}
          </p>
        ) : (
          <ul className="cards">
            {results.map((d) => (
              <li key={d.slug} className={`card region-${d.region}${mapTarget?.slug === d.slug ? ' is-selected' : ''}`}>
                <h3>
                  <DetailLink slug={d.slug} search={params.toString() ? `?${params}` : ''}>{d.name}</DetailLink>
                </h3>
                <p className="meta">
                  <span className={`swatch region-${d.region}`} aria-hidden="true" />
                  {regionLabel(d.region)} · {d.place}
                </p>
                {d.smoke && <SmokeMeter level={d.smoke} />}
                {d.flavours && <FlavourTags flavours={d.flavours} />}
                <button
                  type="button" className="link-button" aria-pressed={mapTarget?.slug === d.slug}
                  aria-label={`Toon ${d.name} op de kaart`}
                  onClick={() => showOnMap(d.slug)}
                >
                  Toon op kaart
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      {selected && (
        <DistilleryDialog distillery={selected} onClose={closeSelection}>
          <DetailLink className="button" slug={selected.slug} search={params.toString() ? `?${params}` : ''}>
            Bekijk {selected.name}
          </DetailLink>
        </DistilleryDialog>
      )}
    </div>
  );
}
