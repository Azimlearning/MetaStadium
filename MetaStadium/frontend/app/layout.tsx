import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import Link from 'next/link';
import { LogoMark } from '@/components/LogoMark';
import { Onboarding } from '@/components/Onboarding';
import { venues } from '@/lib/venues';
import './globals.css';

const display = localFont({ src: './fonts/space-grotesk-latin-wght-normal.woff2', variable: '--font-display', weight: '300 700' });
const body = localFont({ src: './fonts/inter-latin-wght-normal.woff2', variable: '--font-body', weight: '100 900' });
const mono = localFont({ src: './fonts/jetbrains-mono-latin-wght-normal.woff2', variable: '--font-mono', weight: '100 800' });

export const metadata: Metadata = {
  metadataBase: new URL('https://metastadium.vercel.app'),
  title: { default: 'MetaStadium: see the view from a seat before you buy', template: '%s | MetaStadium' },
  description: 'Pick a block and row at TM Stadium Nasional (Bukit Jalil), Unifi Arena or Stadium Perak and see the view, the sightline and the sun.',
  openGraph: { siteName: 'MetaStadium', type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#0B0D10' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <head><link rel="stylesheet" href="/onboarding/ob-tour.css" /></head>
      <body className="flex min-h-screen flex-col">
        <a href="#main" className="btn btn-primary sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50">Skip to content</a>
        <header className="border-b border-border">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-4 sm:px-6">
            <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-display text-lg font-bold tracking-tight"><LogoMark />MetaStadium</Link>
            <nav aria-label="Main" className="flex flex-wrap gap-x-4 text-sm">
              {venues.map((v) => (
                <Link key={v.id} href={`/venues/${v.id}`} className="hidden min-h-11 items-center text-text-dim hover:text-accent md:inline-flex">{v.name}</Link>
              ))}
              <Link href="/#plan" className="inline-flex min-h-11 items-center text-text-dim hover:text-accent">Your plan</Link>
            </nav>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
        <footer className="border-t border-border">
          <p className="mx-auto max-w-6xl px-4 pb-20 pt-6 text-sm text-text-dim sm:px-6">
            Independent, and not affiliated with any venue, club or ticket seller. Stand shapes are partly estimated.
            Building outlines from{' '}
            <a className="text-link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>.
          </p>
        </footer>
        <Onboarding />
      </body>
    </html>
  );
}
