import { HEAL } from '@/lib/heal';
import type { Metadata, Viewport } from 'next';
import '@fontsource/ibm-plex-sans-arabic/300.css';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/amiri/400.css';
import '@fontsource/amiri/700.css';
import '@fontsource/el-messiri/500.css';
import '@fontsource/el-messiri/600.css';
import '@fontsource/el-messiri/700.css';
import '@fontsource-variable/noto-naskh-arabic';
import '@fontsource-variable/inter';
import '@fontsource/amiri-quran';
import '../tokens.css';
import '../design-system.css';
import '../globals.css';
import { SiteHeader, TabBar } from '@/components/SiteChrome';
import Deferred from '@/components/Deferred';
import SiteFooter from '@/components/SiteFooter';
import AudioDock from '@/components/AudioDock';
import TvDock from '@/components/TvDock';
import { INTL } from '@/lib/intl';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || 'https://staging.noorliummi.io'),
  title: { default: `${INTL.id.site} — ${INTL.id.tagline}`, template: `%s | ${INTL.id.site}` }, description: INTL.id.tagline,
  openGraph: { type: 'website', locale: 'id', siteName: 'Noor Li Ummi | نور لأمي', images: [{ url: '/brand/og-cover.jpg', type: 'image/jpeg', width: 1200, height: 630, alt: 'Noor Li Ummi' }] },
  manifest: '/manifest.webmanifest', icons: { apple: '/apple-touch-icon.png', icon: [{ url: '/icon.svg', type: 'image/svg+xml' }, { url: '/icon-192.png', sizes: '192x192', type: 'image/png' }] },
  robots: process.env.NOOR_PUBLIC === '1' ? { index: true, follow: true } : { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#F8F6F0' }, { media: '(prefers-color-scheme: dark)', color: '#141C19' }], width: 'device-width', initialScale: 1 };
const HEAD = "document.documentElement.classList.add('js');try{var t=localStorage.getItem('noor.theme');if(t!=='auto')document.documentElement.setAttribute('data-theme',t==='dark'?'dark':'light')}catch(e){}try{var f=Number(localStorage.getItem('noor.fs'));if(f>=0.85&&f<=1.4)document.documentElement.style.fontSize=(f*100)+'%'}catch(e){}try{if(localStorage.getItem('noor.hc')==='1')document.documentElement.setAttribute('data-contrast','high')}catch(e){}";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" dir="ltr" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: HEAL }} />
        <script dangerouslySetInnerHTML={{ __html: HEAD }} />
        <script dangerouslySetInnerHTML={{ __html: "if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})}" }} />
        <a className="skip" href="#main">Langsung ke konten</a>
        <SiteHeader lang="id" />
        <main id="main"><div className="wrap">{children}</div></main>
        <TabBar lang="id" />
        <SiteFooter lang="id" />
        <AudioDock lang="en" />
        <TvDock lang="en" />
        <Deferred />
      </body>
    </html>
  );
}
