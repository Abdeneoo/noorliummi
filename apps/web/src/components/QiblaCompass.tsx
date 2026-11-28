'use client';
import { useEffect, useRef, useState } from 'react';

type Evt = DeviceOrientationEvent & { webkitCompassHeading?: number; webkitCompassAccuracy?: number };

/**
 * Qibla dial. Always shows the bearing from north (works with any compass).
 * With a phone sensor the dial turns live; heading is magnetic (iOS) or the browser's absolute heading (Android).
 */
const M = {
  ar: { calib: 'حرّك الهاتف على شكل رقم 8 مرة أو مرتين لمعايرة البوصلة…', none: 'لم يصل من المتصفح أي اتجاه. على آيفون: افتح الموقع في Safari (كروم وغيره على آيفون لا يتيحون البوصلة للمواقع غالبًا)، ثم اسمح بالوصول إلى «الحركة والاتجاه». ويمكنك دائمًا استخدام الزاوية المكتوبة مع أي بوصلة.', unsupported: 'هذا المتصفح لا يدعم حسّاس الاتجاه. استخدم الزاوية المكتوبة مع أي بوصلة.', denied: 'لم يُسمح بالوصول إلى الحركة والاتجاه. يمكنك السماح من إعدادات المتصفح ثم المحاولة مرة أخرى.', failed: 'تعذّر طلب إذن الاتجاه في هذا المتصفح. على آيفون جرّب Safari.', aria: (d: string) => `اتجاه القبلة ${d} درجة من الشمال`, north: 'ش', deg: 'من الشمال الحقيقي، مع عقارب الساعة.', start: 'تشغيل البوصلة', facing: 'أنت تواجه القبلة تقريبًا.', turn: (right: boolean, d: number) => `استدر نحو ${right ? 'اليمين' : 'اليسار'} ${d}° حتى يصل السهم إلى أعلى الدائرة.`, note: 'بوصلة الهاتف تقريبية وتتأثر بالمعادن والمغناطيس القريب؛ أبعده عن الحديد، وتحقق باتجاه المحراب عند الإمكان.' },
  en: { calib: 'Move your phone in a figure 8 once or twice to calibrate the compass…', none: 'No heading came from the browser. On iPhone, open the site in Safari (Chrome and other iPhone browsers usually do not give websites the compass), then allow “Motion & Orientation”. You can always use the bearing shown with any compass.', unsupported: 'This browser has no orientation sensor. Use the bearing shown with any compass.', denied: 'Motion & orientation access was not allowed. You can allow it in your browser settings and try again.', failed: 'Could not request orientation access in this browser. On iPhone, try Safari.', aria: (d: string) => `Qibla direction ${d} degrees from north`, north: 'N', deg: 'from true north, clockwise.', start: 'Start compass', facing: 'You are facing the qibla.', turn: (right: boolean, d: number) => `Turn ${right ? 'right' : 'left'} ${d}° until the arrow points to the top.`, note: 'Phone compasses are approximate and affected by metal and nearby magnets; keep it away from iron, and check against the mihrab where you can.' },
  tr: { calib: 'Pusulayı ayarlamak için telefonunuzu bir iki kez 8 şeklinde hareket ettirin…', none: 'Tarayıcıdan yön bilgisi gelmedi. iPhone’da siteyi Safari’de açın (Chrome ve diğer iPhone tarayıcıları genellikle pusulayı sitelere vermez), sonra “Hareket ve Yön”e izin verin. Gösterilen açıyı her zaman herhangi bir pusulayla kullanabilirsiniz.', unsupported: 'Bu tarayıcıda yön sensörü yok. Gösterilen açıyı herhangi bir pusulayla kullanın.', denied: 'Hareket ve yön erişimine izin verilmedi. Tarayıcı ayarlarından izin verip tekrar deneyebilirsiniz.', failed: 'Bu tarayıcıda yön erişimi istenemedi. iPhone’da Safari’yi deneyin.', aria: (d: string) => `Kıble yönü kuzeyden ${d} derece`, north: 'K', deg: 'gerçek kuzeyden, saat yönünde.', start: 'Pusulayı başlat', facing: 'Kıbleye dönüksünüz.', turn: (right: boolean, d: number) => `Ok yukarıyı gösterene kadar ${right ? 'sağa' : 'sola'} ${d}° dönün.`, note: 'Telefon pusulaları yaklaşıktır; metal ve mıknatıslardan etkilenir. Demirden uzak tutun ve mümkünse mihrapla karşılaştırın.' },
  id: { calib: 'Gerakkan ponsel membentuk angka 8 sekali atau dua kali untuk kalibrasi kompas…', none: 'Browser tidak memberikan arah. Di iPhone, buka situs di Safari (Chrome dan browser iPhone lain biasanya tidak memberi akses kompas ke situs), lalu izinkan “Gerakan & Orientasi”. Anda selalu bisa memakai sudut yang ditampilkan dengan kompas apa pun.', unsupported: 'Browser ini tidak memiliki sensor orientasi. Gunakan sudut yang ditampilkan dengan kompas apa pun.', denied: 'Akses gerakan & orientasi tidak diizinkan. Anda dapat mengizinkannya di pengaturan browser lalu coba lagi.', failed: 'Akses orientasi tidak dapat diminta di browser ini. Di iPhone, coba Safari.', aria: (d: string) => `Arah kiblat ${d} derajat dari utara`, north: 'U', deg: 'dari utara sejati, searah jarum jam.', start: 'Mulai kompas', facing: 'Anda menghadap kiblat.', turn: (right: boolean, d: number) => `Putar ke ${right ? 'kanan' : 'kiri'} ${d}° sampai panah menunjuk ke atas.`, note: 'Kompas ponsel bersifat perkiraan dan dipengaruhi logam serta magnet di sekitarnya; jauhkan dari besi, dan cocokkan dengan mihrab bila memungkinkan.' },
  ur: { calib: 'کمپاس درست کرنے کے لیے فون کو ایک دو بار 8 کی شکل میں گھمائیں…', none: 'براؤزر سے کوئی سمت نہیں ملی۔ آئی فون پر سائٹ سفاری میں کھولیں (کروم اور دوسرے آئی فون براؤزر عموماً سائٹس کو کمپاس نہیں دیتے)، پھر «حرکت اور سمت» کی اجازت دیں۔ دکھایا گیا زاویہ آپ کسی بھی کمپاس کے ساتھ استعمال کر سکتے ہیں۔', unsupported: 'اس براؤزر میں سمت کا سینسر نہیں۔ دکھایا گیا زاویہ کسی بھی کمپاس کے ساتھ استعمال کریں۔', denied: 'حرکت اور سمت تک رسائی کی اجازت نہیں ملی۔ براؤزر کی ترتیبات سے اجازت دے کر دوبارہ کوشش کریں۔', failed: 'اس براؤزر میں سمت تک رسائی نہیں مانگی جا سکی۔ آئی فون پر سفاری آزمائیں۔', aria: (d: string) => `قبلے کی سمت شمال سے ${d} درجے`, north: 'ش', deg: 'حقیقی شمال سے، گھڑی کی سمت میں۔', start: 'کمپاس شروع کریں', facing: 'آپ کا رخ قبلے کی طرف ہے۔', turn: (right: boolean, d: number) => `${right ? 'دائیں' : 'بائیں'} ${d}° مڑیں یہاں تک کہ تیر اوپر کی طرف ہو۔`, note: 'فون کے کمپاس تقریبی ہوتے ہیں اور دھات و مقناطیس سے متاثر ہوتے ہیں؛ لوہے سے دور رکھیں اور جہاں ممکن ہو محراب سے ملا لیں۔' },
};

export default function QiblaCompass({ qibla, lang = 'ar' }: { qibla: number; lang?: 'ar' | 'en' | 'tr' | 'id' | 'ur' }) {
  const t = M[lang];
  const [heading, setHeading] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  const got = useRef(false);
  const off = useRef<() => void>(() => undefined);
  useEffect(() => () => off.current(), []);

  const start = () => {
    const onEvt = (e: Evt) => {
      let h: number | null = null;
      if (typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0) h = e.webkitCompassHeading; // iOS
      else if (e.absolute && e.alpha != null) h = (360 - e.alpha) % 360; // Android (absolute only; relative alpha is not north)
      if (h != null) { got.current = true; setHeading(h); setMsg(''); }
    };
    const listen = () => {
      window.addEventListener('deviceorientationabsolute', onEvt as EventListener, true);
      window.addEventListener('deviceorientation', onEvt as EventListener, true);
      off.current = () => { window.removeEventListener('deviceorientationabsolute', onEvt as EventListener, true); window.removeEventListener('deviceorientation', onEvt as EventListener, true); };
      setMsg(t.calib);
      setTimeout(() => {
        if (!got.current) setMsg(t.none);
      }, 3500);
    };
    const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<'granted' | 'denied'> } }).DeviceOrientationEvent;
    if (!DOE) { setMsg(t.unsupported); return; }
    if (typeof DOE.requestPermission === 'function') {
      // iOS: must be called directly inside the tap.
      DOE.requestPermission().then((r) => { if (r === 'granted') listen(); else setMsg(t.denied); })
        .catch(() => setMsg(t.failed));
    } else listen();
  };

  const rot = heading == null ? 0 : -heading; // turn the dial so north on screen matches real north
  const rel = heading == null ? null : ((qibla - heading + 540) % 360) - 180;
  const facing = rel != null && Math.abs(rel) < 6;
  return (
    <div className="qibla">
      <svg viewBox="-110 -110 220 220" width="220" height="220" role="img" aria-label={t.aria(qibla.toFixed(1))}>
        <circle r="100" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" />
        <circle r="6" fill="currentColor" />
        <g style={{ transform: `rotate(${rot}deg)`, transition: 'transform .25s linear' }}>
          {Array.from({ length: 36 }, (_, i) => <line key={i} x1="0" y1="-100" x2="0" y2={i % 9 === 0 ? -86 : -93} stroke="currentColor" strokeOpacity=".45" strokeWidth={i % 9 === 0 ? 3 : 1.5} transform={`rotate(${i * 10})`} />)}
          <text y="-70" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--danger)">{t.north}</text>
          <g transform={`rotate(${qibla})`}>
            <line x1="0" y1="0" x2="0" y2="-78" stroke={facing ? 'var(--success)' : 'var(--accent-strong, #103d32)'} strokeWidth="6" strokeLinecap="round" />
            <rect x="-9" y="-98" width="18" height="18" rx="2" fill="#111" stroke="#c6a66b" strokeWidth="2" />
          </g>
        </g>
        {heading != null && <polygon points="0,-108 -7,-96 7,-96" fill="currentColor" />}
      </svg>
      <p><strong>{qibla.toFixed(1)}°</strong> {t.deg}</p>
      {heading == null
        ? <button type="button" className="btn ghost" onClick={start}>{t.start}</button>
        : <p role="status">{facing ? t.facing : t.turn(rel! > 0, Math.abs(Math.round(rel!)))}</p>}
      {msg && <p className="note" role="status">{msg}</p>}
      <p className="note">{t.note}</p>
    </div>
  );
}
