'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import Image from 'next/image';
import { regionLabel, type Distillery } from '../data/distilleries';
import { FlavourTags, SmokeMeter } from './Tags';

interface Props {
  distillery: Distillery;
  onClose: () => void;
  children: ReactNode;
}

interface CommonsImage {
  thumburl?: string;
  descriptionurl?: string;
  extmetadata?: Record<string, { value?: string }>;
}

interface CommonsPage {
  title: string;
  imageinfo?: CommonsImage[];
}

interface CommonsResponse {
  query?: { pages?: Record<string, CommonsPage> };
}

interface Photo {
  src: string;
  source: string;
  credit: string;
  license: string;
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function plainText(value?: string) {
  if (!value) return '';
  return new DOMParser().parseFromString(value, 'text/html').body.textContent?.trim() ?? '';
}

async function findPhoto(distillery: Distillery, signal: AbortSignal): Promise<Photo | null> {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: `intitle:"${distillery.name}" distillery`,
    gsrnamespace: '6',
    gsrlimit: '5',
    prop: 'imageinfo',
    iiprop: 'url|extmetadata',
    iiurlwidth: '1200',
    format: 'json',
    origin: '*',
  });
  const response = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, { signal });
  if (!response.ok) throw new Error(`Wikimedia Commons returned ${response.status}`);
  const data = (await response.json()) as CommonsResponse;
  const pages = Object.values(data.query?.pages ?? {});

  for (const page of pages) {
    const info = page.imageinfo?.[0];
    const metadata = info?.extmetadata;
    const artist = plainText(metadata?.Artist?.value || metadata?.Credit?.value);
    const license = plainText(metadata?.LicenseShortName?.value);
    const title = page.title.toLocaleLowerCase();
    const name = distillery.name.replace(/^the /i, '').toLocaleLowerCase();
    if (title.includes(name) && title.includes('distillery') && info?.thumburl && info.descriptionurl && artist && license) {
      return { src: info.thumburl, source: info.descriptionurl, credit: artist, license };
    }
  }
  return null;
}

export function DistilleryDialog({ distillery: d, onClose, children }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [photoStatus, setPhotoStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');

  useEffect(() => {
    const controller = new AbortController();
    setPhoto(null);
    setPhotoStatus('loading');
    findPhoto(d, controller.signal).then((result) => {
      setPhoto(result);
      setPhotoStatus(result ? 'ready' : 'missing');
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      console.error('Could not load the distillery photo from Wikimedia Commons.', error);
      setPhotoStatus('error');
    });
    closeRef.current?.focus();
    return () => controller.abort();
  }, [d]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="dialog-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        ref={dialogRef}
        className={`dialog region-${d.region}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        aria-describedby="dialog-summary"
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        <button
          ref={closeRef}
          type="button"
          className="icon-button dialog-close"
          onClick={onClose}
          aria-label={`${d.name} sluiten`}
        >
          <span aria-hidden="true">×</span>
        </button>
        <figure className="dialog-figure">
          {photo && photoStatus === 'ready' && (
            <Image
              className="dialog-art"
              src={photo.src}
              alt={`${d.name} distilleerderij`}
              width={1200}
              height={600}
              sizes="(min-width: 640px) 520px, 100vw"
              referrerPolicy="no-referrer"
              onError={() => setPhotoStatus('error')}
            />
          )}
          {photoStatus === 'loading' && <div className="dialog-art photo-placeholder" aria-hidden="true" />}
          {photoStatus === 'missing' && (
            <div className="dialog-art photo-placeholder" role="img" aria-label={`Geen foto gevonden van ${d.name}`} />
          )}
          {photoStatus === 'error' && <p className="photo-message" role="status">De foto kon niet worden geladen.</p>}
          {photo && photoStatus === 'ready' && (
            <figcaption>
              Foto: {photo.credit} · {photo.license} ·{' '}
              <a href={photo.source} target="_blank" rel="noopener noreferrer">bron</a>
              {' · '}
              <span>Wikimedia Commons</span>
            </figcaption>
          )}
          {photoStatus === 'missing' && (
            <figcaption>Geen foto met controleerbare bron en licentie gevonden.</figcaption>
          )}
        </figure>
        <div className="dialog-body">
          <p className="eyebrow">
            <span className={`swatch region-${d.region}`} aria-hidden="true" />
            {regionLabel(d.region)} · {d.place}
          </p>
          <h2 id="dialog-title">{d.name}</h2>
          <p id="dialog-summary" className="dialog-summary">
            {d.summary ?? 'Locatie op de kaart. Smaakprofiel en whiskyselecties zijn nog niet toegevoegd.'}
          </p>
          {d.founded && <p className="dialog-founded"><strong>Opgericht:</strong> {d.founded}</p>}
          {d.smoke && <SmokeMeter level={d.smoke} />}
          {d.flavours && <FlavourTags flavours={d.flavours} />}
          {d.whiskies && d.whiskies.length > 0 && (
            <p className="dialog-whiskies"><strong>Whisky's:</strong> {d.whiskies.map((w) => w.name).join(', ')}</p>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
