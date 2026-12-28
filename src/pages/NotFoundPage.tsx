import { Link } from 'react-router';
import { useTitle } from '../useTitle';

export function NotFoundPage({ what = 'pagina' }: { what?: 'pagina' | 'distilleerderij' }) {
  useTitle('Niet gevonden');
  return (
    <section className="page narrow notfound">
      <p className="ghost-number" aria-hidden="true">404</p>
      <p className="eyebrow">Fout 404</p>
      <h1>{what === 'distilleerderij' ? 'Deze distilleerderij kennen we niet' : 'Deze pagina bestaat niet'}</h1>
      <p>
        {what === 'distilleerderij'
          ? 'Er staat geen distilleerderij met dit adres in de atlas. Mogelijk is de link verouderd of verkeerd getypt.'
          : 'Het adres dat je opende bestaat niet. Mogelijk is de link verouderd of verkeerd getypt.'}
      </p>
      <p><Link className="button" to="/">Terug naar de kaart</Link></p>
    </section>
  );
}
