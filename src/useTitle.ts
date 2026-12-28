import { useEffect } from 'react';

const SITE = 'Whisky Atlas Schotland';

export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} – ${SITE}` : SITE;
  }, [title]);
}
