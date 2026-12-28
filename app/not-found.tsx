import type { Metadata } from 'next';
import { NotFoundPage } from '../src/views/NotFoundPage';

export const metadata: Metadata = { title: 'Niet gevonden' };

export default function NotFound() {
  return <NotFoundPage />;
}
