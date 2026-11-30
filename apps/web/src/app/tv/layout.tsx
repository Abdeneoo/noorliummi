import type { Metadata, Viewport } from 'next';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/el-messiri/600.css';
import '@fontsource/amiri/700.css';
import './tv.css';
export const metadata: Metadata = { title: 'نور لأمي — شاشة التليفزيون', description: 'واجهة نور لأمي لشاشات التليفزيون: مواقيت الصلاة، الإذاعة، القرّاء، وبث الحرمين بالريموت.', robots: { index: false, follow: false }, manifest: '/manifest.webmanifest' };
export const viewport: Viewport = { themeColor: '#0b1f19', width: 'device-width', initialScale: 1 };
/** Root layout of the TV screen (/tv): no site header, footer or tab bar — everything is reached with the remote's arrows and OK. */
export default function TvLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}
