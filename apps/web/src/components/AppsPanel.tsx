'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

/** Noorliummi Island, the Windows tool (github.com/Abdeneoo/noorliummi-island): its latest release. */
const WIN_URL = 'https://github.com/Abdeneoo/noorliummi-island/releases/latest';
type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<unknown> };
type Lang = 'ar' | 'en' | 'tr' | 'id' | 'ur';
const T = {
  ar: { win: 'أداة ويندوز', winD: 'أوقات الصلاة والأذان والأذكار والدروس في جزيرة أعلى الشاشة. مجانية ومفتوحة المصدر.', winGet: 'تنزيل لويندوز', h: 'نور لأمي معك في كل مكان', p: 'ثبّته على موبايلك أو كمبيوترك كتطبيق، يفتح بلمسة، وتعمل نصوصه دون إنترنت بعد تنزيلها؛ التلاوات تحتاج اتصالًا إلا ما حفظته على جهازك.',
    phone: 'على الموبايل', phoneD: 'أيقونة على الشاشة الرئيسية، وتنبيه الأذان.', pc: 'على الكمبيوتر', pcD: 'نافذة مستقلة مثل أي برنامج.', ext: 'إضافة كروم', extD: 'المواقيت والأذان وتذكير الورد في المتصفح.',
    install: 'ثبّت الآن', installed: 'مثبّت على هذا الجهاز', how: 'طريقة التثبيت', details: 'التفاصيل',
    ios: 'على آيفون: افتح الموقع في سفاري، ثم زر المشاركة ⎋، ثم «إضافة إلى الشاشة الرئيسية».', android: 'على أندرويد: من قائمة كروم ⋮ اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».', desk: 'على الكمبيوتر: في كروم أو إيدج اضغط أيقونة التثبيت في شريط العنوان.' },
  en: { win: 'Windows tool', winD: 'Prayer times, adhan, adhkar and lessons in an island at the top of the screen. Free and open source.', winGet: 'Download for Windows', h: 'Noor Li Ummi, wherever you are', p: 'Install it on your phone or computer like an app. Opens with one tap; its texts work offline once downloaded, and audio needs a connection except what you saved on your device.',
    phone: 'On your phone', phoneD: 'An icon on your home screen, with adhan alerts.', pc: 'On your computer', pcD: 'Its own window, like any program.', ext: 'Chrome extension', extD: 'Prayer times, adhan and reminders in your browser.',
    install: 'Install now', installed: 'Installed on this device', how: 'How to install', details: 'Details',
    ios: 'iPhone: open the site in Safari, tap Share ⎋, then “Add to Home Screen”.', android: 'Android: in Chrome’s ⋮ menu choose “Install app” or “Add to Home screen”.', desk: 'Computer: in Chrome or Edge click the install icon in the address bar.' },
  tr: { win: 'Windows aracı', winD: 'Ekranın üstünde bir adada namaz vakitleri, ezan, zikirler ve dersler. Ücretsiz ve açık kaynak.', winGet: 'Windows için indir', h: 'Noor Li Ummi her yerde yanınızda', p: 'Telefonunuza veya bilgisayarınıza uygulama gibi kurun. Tek dokunuşla açılır, internetsiz çalışır.',
    phone: 'Telefonda', phoneD: 'Ana ekranda bir simge ve ezan bildirimleri.', pc: 'Bilgisayarda', pcD: 'Her program gibi kendi penceresinde.', ext: 'Chrome uzantısı', extD: 'Tarayıcınızda namaz vakitleri, ezan ve hatırlatmalar.',
    install: 'Şimdi kur', installed: 'Bu cihazda kurulu', how: 'Nasıl kurulur', details: 'Ayrıntılar',
    ios: 'iPhone: siteyi Safari’de açın, Paylaş ⎋ düğmesine, ardından “Ana Ekrana Ekle”ye dokunun.', android: 'Android: Chrome’un ⋮ menüsünden “Uygulamayı yükle” veya “Ana ekrana ekle”yi seçin.', desk: 'Bilgisayar: Chrome veya Edge’de adres çubuğundaki yükleme simgesine tıklayın.' },
  id: { win: 'Alat Windows', winD: 'Jadwal salat, azan, zikir, dan kajian di pulau kecil di atas layar. Gratis dan sumber terbuka.', winGet: 'Unduh untuk Windows', h: 'Noor Li Ummi menemani Anda di mana saja', p: 'Pasang di ponsel atau komputer seperti aplikasi. Terbuka dengan sekali ketuk dan berfungsi tanpa internet.',
    phone: 'Di ponsel', phoneD: 'Ikon di layar utama, dengan notifikasi azan.', pc: 'Di komputer', pcD: 'Jendela sendiri, seperti program lainnya.', ext: 'Ekstensi Chrome', extD: 'Jadwal salat, azan, dan pengingat di browser Anda.',
    install: 'Pasang sekarang', installed: 'Sudah terpasang di perangkat ini', how: 'Cara memasang', details: 'Detail',
    ios: 'iPhone: buka situs di Safari, ketuk Bagikan ⎋, lalu “Tambahkan ke Layar Utama”.', android: 'Android: di menu ⋮ Chrome pilih “Instal aplikasi” atau “Tambahkan ke layar utama”.', desk: 'Komputer: di Chrome atau Edge klik ikon instal di bilah alamat.' },
  ur: { win: 'ونڈوز ٹول', winD: 'اسکرین کے اوپر ایک جزیرے میں نماز کے اوقات، اذان، اذکار اور دروس۔ مفت اور اوپن سورس۔', winGet: 'ونڈوز کے لیے ڈاؤن لوڈ کریں', h: 'نور لأمي ہر جگہ آپ کے ساتھ', p: 'اسے اپنے موبائل یا کمپیوٹر پر ایپ کی طرح انسٹال کریں۔ ایک ٹچ سے کھلتی ہے اور انٹرنیٹ کے بغیر چلتی ہے۔',
    phone: 'موبائل پر', phoneD: 'ہوم اسکرین پر آئیکن، اذان کی اطلاع کے ساتھ۔', pc: 'کمپیوٹر پر', pcD: 'کسی بھی پروگرام کی طرح الگ ونڈو۔', ext: 'کروم ایکسٹینشن', extD: 'براؤزر میں نماز کے اوقات، اذان اور یاد دہانیاں۔',
    install: 'ابھی انسٹال کریں', installed: 'اس ڈیوائس پر انسٹال ہے', how: 'انسٹال کرنے کا طریقہ', details: 'تفصیل',
    ios: 'آئی فون: سائٹ سفاری میں کھولیں، شیئر ⎋ دبائیں، پھر «ہوم اسکرین میں شامل کریں»۔', android: 'اینڈرائیڈ: کروم کے ⋮ مینو سے «ایپ انسٹال کریں» یا «ہوم اسکرین میں شامل کریں» منتخب کریں۔', desk: 'کمپیوٹر: کروم یا ایج میں ایڈریس بار کے انسٹال آئیکن پر کلک کریں۔' },
};

function Art() {
  return (
    <svg className="ap-art" viewBox="0 0 320 200" aria-hidden="true">
      <defs><radialGradient id="ap-g" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#F6E3B4" stopOpacity=".55" /><stop offset="1" stopColor="#F6E3B4" stopOpacity="0" /></radialGradient></defs>
      <circle className="ap-glow" cx="160" cy="100" r="95" fill="url(#ap-g)" />
      <g className="ap-laptop"><rect x="70" y="52" width="150" height="94" rx="8" /><rect x="80" y="62" width="130" height="74" rx="3" className="ap-screen" /><path d="M52 154h186l-10 10H62Z" />
        <path className="ap-line" d="M96 80h70M96 94h98M96 108h56" /></g>
      <g className="ap-phone"><rect x="214" y="70" width="58" height="104" rx="10" /><rect x="220" y="80" width="46" height="80" rx="3" className="ap-screen" />
        <path className="ap-arch" d="M236 140v-16c0-6 3.5-10 7-12 3.5 2 7 6 7 12v16" /><circle className="ap-dot" cx="243" cy="124" r="2.6" /></g>
      <g className="ap-ext"><path d="M34 70h14a6 6 0 1 1 12 0h14v14a6 6 0 1 1 0 12v14H34V96a6 6 0 1 0 0-12Z" /></g>
    </svg>
  );
}

export default function AppsPanel({ lang = 'ar' }: { lang?: Lang }) {
  const t = T[lang]; const bip = useRef<BIP | null>(null);
  const [can, setCan] = useState(false); const [inst, setInst] = useState(false); const [how, setHow] = useState(false);
  useEffect(() => {
    if (window.matchMedia?.('(display-mode: standalone)').matches) setInst(true);
    const on = (e: Event) => { e.preventDefault(); bip.current = e as BIP; setCan(true); };
    const done = () => { setInst(true); setCan(false); };
    window.addEventListener('beforeinstallprompt', on); window.addEventListener('appinstalled', done);
    return () => { window.removeEventListener('beforeinstallprompt', on); window.removeEventListener('appinstalled', done); };
  }, []);
  const install = async () => { if (!bip.current) { setHow(true); return; } await bip.current.prompt(); await bip.current.userChoice; bip.current = null; setCan(false); };
  const Btn = () => inst ? <span className="ap-ok">✓ {t.installed}</span> : <button type="button" className="btn small" onClick={install}>{can ? t.install : t.how}</button>;
  return (
    <section className="ap reveal" id="apps" aria-labelledby="ap-h">
      <div className="ap-head"><Art /><div><h2 id="ap-h">{t.h}</h2><p>{t.p}</p></div></div>
      <ul className="ap-cards">
        <li><span className="ap-ic"><Icon name="phone" /></span><strong>{t.phone}</strong><small>{t.phoneD}</small><Btn /></li>
        <li><span className="ap-ic"><Icon name="laptop" /></span><strong>{t.pc}</strong><small>{t.pcD}</small><Btn /></li>
        <li><span className="ap-ic"><Icon name="laptop" /></span><strong>{t.win}</strong><small>{t.winD}</small><a className="btn small" href={WIN_URL} target="_blank" rel="noopener noreferrer">{t.winGet}</a></li>
        <li><span className="ap-ic"><Icon name="puzzle" /></span><strong>{t.ext}</strong><small>{t.extD}</small><Link className="btn small ghost" href="/extension">{t.details}</Link></li>
      </ul>
      {how && <div className="ap-how" role="note"><p>{t.ios}</p><p>{t.android}</p><p>{t.desk}</p></div>}
    </section>
  );
}
