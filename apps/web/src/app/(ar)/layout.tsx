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
import '../look-preview.css';
import { SiteHeader, TabBar } from '@/components/SiteChrome';
import Deferred from '@/components/Deferred';
import AudioDock from '@/components/AudioDock';
import TvDock from '@/components/TvDock';
import TvMode from '@/components/TvMode';
import LangHint from '@/components/LangHint';
import LookSwitch from '@/components/LookSwitch';
import { LOOK_HEAD } from '@/lib/look';
import SiteFooter from '@/components/SiteFooter';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || 'https://staging.noorliummi.io'),
  title: { default: 'نور لأمي', template: '%s | نور لأمي' },
  description: 'نور لأمي منصة إسلامية عالمية مجانية، تيسر الوصول إلى القرآن والأذكار والصلاة والعلم النافع، صدقة جارية عن روح والدتي أمل مجدي منير رحمها الله.',
  openGraph: { type: 'website', locale: 'ar_AR', siteName: 'نور لأمي | Noor Li Ummi', images: [{ url: '/brand/og-cover.jpg', type: 'image/jpeg', width: 1200, height: 630, alt: 'شعار نور لأمي' }] },
  manifest: '/manifest.webmanifest', icons: { apple: '/apple-touch-icon.png', icon: [{ url: '/icon.svg', type: 'image/svg+xml' }, { url: '/icon-192.png', sizes: '192x192', type: 'image/png' }] },
  robots: process.env.NOOR_PUBLIC === '1' ? { index: true, follow: true } : { index: false, follow: false }, // public only on the production build (NOOR_PUBLIC=1)
};
export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#F8F6F0' }, { media: '(prefers-color-scheme: dark)', color: '#141C19' }], width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js');try{if(localStorage.getItem('noor.tv')==='1')document.documentElement.setAttribute('data-tv','1')}catch(e){}try{var t=localStorage.getItem('noor.theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}try{var f=Number(localStorage.getItem('noor.fs'));if(f>=0.85&&f<=1.4)document.documentElement.style.fontSize=(f*100)+'%'}catch(e){}try{if(localStorage.getItem('noor.hc')==='1')document.documentElement.setAttribute('data-contrast','high')}catch(e){}(function(){var n=0;function s(m,st){if(n++>4||!navigator.sendBeacon)return;try{navigator.sendBeacon('/api/log',JSON.stringify({m:String(m).slice(0,300),s:String(st||'').slice(0,800),p:location.pathname}))}catch(e){}}addEventListener('error',function(e){s(e.message,e.error&&e.error.stack)});addEventListener('unhandledrejection',function(e){var r=e.reason;s(r&&r.message||r,r&&r.stack)})})();" }} />
        <script dangerouslySetInnerHTML={{ __html: "if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})}" }} />
        <script dangerouslySetInnerHTML={{ __html: LOOK_HEAD }} />
        <a className="skip" href="#main">تخطَّ إلى المحتوى</a>
        <SiteHeader lang="ar" />
        <LangHint />
        <main id="main"><div className="wrap">{children}</div></main>
        <TabBar lang="ar" />
        <SiteFooter lang="ar" />
        <AudioDock />
        <TvDock />
        <TvMode />
        <LookSwitch />
        <Deferred />
      </body>
    </html>
  );
}
