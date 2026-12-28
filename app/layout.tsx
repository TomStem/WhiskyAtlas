import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Layout } from '../src/components/Layout';
import { basePath } from '../lib/base-path';
import '../src/styles/atlas.css';

const SITE = 'Whisky Atlas Schotland';

export const metadata: Metadata = {
  title: { default: SITE, template: `%s – ${SITE}` },
  description: 'Verken Schotse whiskydistilleerderijen op de kaart en filter op regio, rokerigheid en smaakprofiel.',
  icons: { icon: { url: `${basePath}/favicon.svg`, type: 'image/svg+xml' } },
};

export const viewport: Viewport = { themeColor: '#0e0c09' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="nl">
      <body>
        <Layout>{children}</Layout>
      </body>
    </html>
  );
}
