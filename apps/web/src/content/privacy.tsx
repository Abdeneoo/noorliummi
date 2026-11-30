/** The privacy text of the site, in one place for both languages, so the Arabic and English pages can never drift apart.
 *  Every feature that keeps anything is one row of FEATURES: what, where, how long, who sees it, how to delete it.
 *  When a feature that stores data is added or changed, add or change its row here in BOTH languages (test/privacy.test.ts
 *  fails if one language is missing). */
type L = 'ar' | 'en';
type T = Record<L, string>;
export const UPDATED: T = { ar: '30 نوفمبر 2026', en: '30 November 2026' };
const ISSUES = 'https://github.com/Abdeneoo/noorliummi/issues';

export const SHORT: T[] = [
  { ar: 'لا إعلانات، ولا أدوات تتبّع، ولا خدمة إحصاءات خارجية. الحساب اختياري ولا يلزم لأي ميزة من مزايا القراءة والاستماع.', en: 'No ads, no tracking tools and no outside analytics service. An account is optional and is not needed to read or listen to anything.' },
  { ar: 'موقعك ومواقيتك وإعداداتك وتقدّم حفظك تبقى على جهازك. لا يصل الخادم منها شيء إلا ما تختاره أنت صراحة (مثل مزامنة الحفظ مع حسابك).', en: 'Your location, prayer settings and memorisation progress stay on your device. Nothing reaches our server unless you choose it yourself (for example syncing memorisation to your account).' },
  { ar: 'لا نبيع شيئًا ولا نشارك بيانات مع أي جهة.', en: 'We sell nothing and share no data with anyone.' },
];

export interface Feature { name: T; what: T; where: 'device' | 'server' | 'both'; keep: T; who: T; del: T }
export const FEATURES: Feature[] = [
  { name: { ar: 'الإعدادات والمواقيت والقبلة', en: 'Settings, prayer times and qibla' }, where: 'device',
    what: { ar: 'المدينة أو إحداثيات موقعك إن سمحت بها، طريقة الحساب، إعدادات الأذان، المظهر وحجم الخط، اللغة.', en: 'Your city or your coordinates if you allowed them, calculation method, adhan settings, theme and font size, language.' },
    keep: { ar: 'حتى تمسحها أنت', en: 'Until you clear it' }, who: { ar: 'أنت فقط', en: 'Only you' }, del: { ar: 'امسح بيانات الموقع من متصفحك، أو من «بياناتي» في صفحة الأدوات.', en: 'Clear this site’s data in your browser, or use “My data” on the tools page.' } },
  { name: { ar: 'الحفظ والمراجعة، الأذكار والمسبحة، الوِرد', en: 'Memorisation, adhkar counters, daily wird' }, where: 'device',
    what: { ar: 'خطتك ومواعيد المراجعة والعدّادات وآخر موضع قراءة.', en: 'Your plan, review dates, counters and last reading position.' },
    keep: { ar: 'حتى تمسحها أنت', en: 'Until you clear it' }, who: { ar: 'أنت فقط', en: 'Only you' }, del: { ar: 'من «بياناتي» (تصدير، استيراد، حذف).', en: 'From “My data” (export, import, delete).' } },
  { name: { ar: 'الحساب (اختياري)', en: 'Account (optional)' }, where: 'server',
    what: { ar: 'بريدك الإلكتروني، وبصمة مشفّرة لكلمة المرور (scrypt) لا تُسترجع منها الكلمة، وبصمة جلسة الدخول. نرسل إلى بريدك رابط التفعيل ورابط تعيين كلمة المرور عند طلبك فقط.', en: 'Your email address, a scrypt hash of your password (the password cannot be recovered from it) and a hash of your sign-in session. We email you only the confirmation link and, when you ask, a password-reset link.' },
    keep: { ar: 'حتى تحذف الحساب. الجلسة 60 يومًا. تسجيل لم يُفعَّل يُحذف بعد 7 أيام.', en: 'Until you delete the account. A session lasts 60 days. An unconfirmed sign-up is deleted after 7 days.' }, who: { ar: 'أنت، وإدارة الموقع ترى البريد فقط.', en: 'You; the site’s admin can see the email address only.' }, del: { ar: '«احذف حسابي» في صفحة الحساب، و«الخروج من كل الأجهزة الأخرى».', en: '“Delete my account” on the account page, and “Sign out of all other devices”.' } },
  { name: { ar: 'مزامنة الحفظ مع الحساب (اختياري)', en: 'Memorisation sync (optional)' }, where: 'both',
    what: { ar: 'نسخة من خطة الحفظ ومواعيد المراجعة.', en: 'A copy of your memorisation plan and review dates.' },
    keep: { ar: 'ما دامت المزامنة مفعّلة', en: 'While sync is on' }, who: { ar: 'أنت فقط', en: 'Only you' }, del: { ar: 'إيقاف المزامنة يحذف النسخة من الخادم فورًا.', en: 'Turning sync off deletes the server copy at once.' } },
  { name: { ar: 'الحلقات', en: 'Study circles' }, where: 'server',
    what: { ar: 'الاسم الذي كتبته عند الانضمام وملخص تقدّمك.', en: 'The name you typed when joining and a summary of your progress.' },
    keep: { ar: 'حتى تغادر الحلقة', en: 'Until you leave the circle' }, who: { ar: 'مشرف الحلقة (دون بريدك)', en: 'The circle’s supervisor (never your email)' }, del: { ar: 'غادر الحلقة من صفحتها.', en: 'Leave the circle from its page.' } },
  { name: { ar: 'تسجيلات التسميع (اختياري)', en: 'Recitation recordings (optional)' }, where: 'server',
    what: { ar: 'تسجيل صوتي لتلاوتك ترسله أنت لمشرف حلقتك بعد موافقة صريحة. بلا رابط عام، ولا يُرسل لجهة خارجية، ولا يُستخدم لتدريب نماذج الذكاء الاصطناعي. من هم دون 18 يسجّلون بعلم وليّ الأمر.', en: 'An audio recording of your recitation that you send to your circle’s supervisor after explicit consent. No public link, never sent to anyone else, never used to train AI models. Under-18s record with a guardian’s knowledge.' },
    keep: { ar: '30 يومًا ثم يُحذف تلقائيًا', en: '30 days, then deleted automatically' }, who: { ar: 'أنت ومشرف الحلقة', en: 'You and the supervisor' }, del: { ar: 'احذفه في أي وقت؛ ويُحذف بمغادرة الحلقة أو حذف الحساب.', en: 'Delete it at any time; it also goes when you leave the circle or delete your account.' } },
  { name: { ar: 'ركن الأسرة والأطفال', en: 'Family and children' }, where: 'server',
    what: { ar: 'اسم أو لقب يكتبه وليّ الأمر للطفل، وفئته العمرية، وما سُمح له به، ومهامه اليومية وما أنجزه، ودقائق الاستخدام في اليوم، وبصمة مشفّرة لرمز الخروج. لا بريد ولا صورة ولا موقع للطفل.', en: 'A first name or nickname the parent types for the child, an age band, what the child may open, daily tasks and what was done, minutes of use per day, and a hash of the exit PIN. No email, photo or location of the child.' },
    keep: { ar: 'حتى يحذف وليّ الأمر ملف الطفل أو حسابه', en: 'Until the parent deletes the child’s profile or their own account' }, who: { ar: 'وليّ الأمر فقط', en: 'The parent only' }, del: { ar: 'من صفحة الأسرة، أو بحذف الحساب.', en: 'From the family page, or by deleting the account.' } },
  { name: { ar: 'صفحات الأثر', en: 'Athar (memorial) pages' }, where: 'server',
    what: { ar: 'الاسم والإهداء والدعاء الذي تكتبه، وما تختاره من سور وأذكار، وتاريخ الإنشاء، وبصمة مشفّرة لرمز التعديل (لا الرمز نفسه؛ الرمز يبقى على جهازك وفي رابط التعديل الخاص). الصفحة لا تظهر في محركات البحث. ولا تظهر في «دليل صفحات الأثر» إلا إذا اخترت أنت ذلك عند الإنشاء، وتستطيع إلغاءه.', en: 'The name, dedication and prayer you write, the surahs and adhkar you choose, the creation date and a hash of the edit code (not the code itself; the code stays on your device and in your private edit link). Pages are hidden from search engines. A page appears in the public “athar directory” only if you tick that option when creating it, and you can untick it later.' },
    keep: { ar: 'حتى تحذف الصفحة', en: 'Until you delete the page' }, who: { ar: 'كل من معه الرابط؛ والجميع إن اخترت الدليل.', en: 'Anyone with the link; everyone if you chose the directory.' }, del: { ar: 'زر الحذف في الصفحة (برمز التعديل أو بحسابك). يُمسح نصها فورًا.', en: 'The delete button on the page (with the edit code or your account). Its text is erased at once.' } },
  { name: { ar: 'الختمات الجماعية وصفحات الذكر والإهداء', en: 'Group khatmas, dhikr and gift pages' }, where: 'server',
    what: { ar: 'الاسم المُهدى إليه الذي كتبه المنشئ، والاسم الاختياري لمن حجز جزءًا، وأعداد المرات. لا تُربط بهوية الزائر.', en: 'The name the creator dedicated it to, the optional name of whoever reserved a part, and counts. Not linked to a visitor’s identity.' },
    keep: { ar: 'حتى يحذفها منشئها', en: 'Until the creator deletes it' }, who: { ar: 'كل من معه الرابط', en: 'Anyone with the link' }, del: { ar: 'من الصفحة نفسها.', en: 'From the page itself.' } },
  { name: { ar: 'البلاغات والتطوع للمراجعة', en: 'Reports and volunteer forms' }, where: 'server',
    what: { ar: 'نص البلاغ وتاريخه. وفي نموذج التطوع: ما تكتبه أنت من اسم ووسيلة تواصل.', en: 'The text and date of a report. On the volunteer form: the name and contact you choose to write.' },
    keep: { ar: 'حتى تُعالج', en: 'Until handled' }, who: { ar: 'إدارة الموقع', en: 'The site’s admin' }, del: { ar: 'اطلب الحذف من صفحة البلاغات.', en: 'Ask for deletion through the report page.' } },
  { name: { ar: 'عدّ فتح الأقسام', en: 'Section open counts' }, where: 'server',
    what: { ar: 'عدد مرات فتح كل قسم في اليوم (مثل: القرآن، الأذكار)، وعدد مستمعي كل إذاعة. أرقام إجمالية فقط: لا عنوان IP ولا ملف تتبّع ولا معرّف للزائر.', en: 'How many times each section was opened per day (Quran, adhkar…), and listener counts per radio station. Totals only: no IP address, no tracking cookie, no visitor identifier.' },
    keep: { ar: 'دائمًا (أرقام مجمّعة)', en: 'Kept (aggregated numbers)' }, who: { ar: 'إدارة الموقع، وتقرير الشفافية', en: 'The site’s admin and the transparency report' }, del: { ar: 'لا شيء يخصّك فيها ليُحذف.', en: 'Nothing in it is about you.' } },
  { name: { ar: 'الحماية من الإساءة', en: 'Abuse protection' }, where: 'server',
    what: { ar: 'عدد المحاولات على المسارات الحساسة (الدخول، التسجيل، إنشاء الصفحات) مع بصمة مشفّرة لعنوان الشبكة تتغيّر كل يوم ولا يُسترجع منها العنوان، ومحاولات الدخول الخاطئة لكل بريد. باقي المسارات تُعدّ في ذاكرة الخادم مؤقتًا فقط.', en: 'Attempt counts on sensitive routes (sign-in, sign-up, creating pages) with a keyed fingerprint of the network address that changes daily and cannot be turned back into the address, and wrong sign-in attempts per email. Other routes are counted briefly in server memory only.' },
    keep: { ar: 'يوم واحد', en: 'One day' }, who: { ar: 'لا أحد (آلي)', en: 'Nobody (automatic)' }, del: { ar: 'تُحذف تلقائيًا.', en: 'Deleted automatically.' } },
  { name: { ar: 'سجل الأخطاء التقني', en: 'Technical error log' }, where: 'server',
    what: { ar: 'نص الخطأ ومسار الصفحة فقط، دون عنوان IP أو نوع المتصفح.', en: 'The error text and the page path only, with no IP address or browser details.' },
    keep: { ar: 'حتى 2 ميغابايت ثم يُستبدل', en: 'Up to 2 MB, then overwritten' }, who: { ar: 'إدارة الموقع', en: 'The site’s admin' }, del: { ar: 'لا شيء يخصّك فيه.', en: 'Nothing in it is about you.' } },
  { name: { ar: 'النسخ الاحتياطية', en: 'Backups' }, where: 'server',
    what: { ar: 'نسخة يومية من قاعدة البيانات على خادمنا، وقد تُرفع نسخة مشفّرة منها إلى تخزين خاص بصاحب الموقع؛ تُشفَّر قبل الرفع فلا يستطيع مزوّد التخزين قراءتها.', en: 'A daily copy of the database on our server; an encrypted copy may also be uploaded to storage owned by the site’s owner. It is encrypted before upload, so the storage provider cannot read it.' },
    keep: { ar: '14 يومًا، ونسخة أسبوعية حتى 8 أسابيع (والخارجية حتى 60 يومًا)', en: '14 days, plus a weekly copy for up to 8 weeks (off-site copies up to 60 days)' }, who: { ar: 'صاحب الموقع', en: 'The site’s owner' }, del: { ar: 'نص صفحة محذوفة قد يبقى في نسخة احتياطية حتى انتهاء مدتها.', en: 'Text of a deleted page may remain in a backup until that backup expires.' } },
];

export const THIRD: { name: T; text: T }[] = [
  { name: { ar: 'التلاوات والدروس والإذاعة', en: 'Recitations, lessons and radio' }, text: { ar: 'الصوت يُبث مباشرة من خوادم ناشريه المذكورين في صفحة المصادر (مثل MP3Quran ودار الإسلام IslamHouse وIslamic Network)، فيصلهم عنوان IP الخاص بك عند التشغيل كما في أي موقع تزوره. الخطوط وأصوات الأذان وتسجيلات الأذكار مستضافة على خادمنا.', en: 'Audio is streamed directly from the servers of its publishers, listed on the sources page (for example MP3Quran, IslamHouse and Islamic Network), which receive your IP address when you play it, as with any website. Fonts, adhan audio and adhkar recordings are hosted on our own server.' } },
  { name: { ar: 'بث الحرمين والسلاسل المرئية', en: 'Haramain live and video series' }, text: { ar: 'لا يُحمَّل مشغّل يوتيوب إلا بعد ضغطك زر التشغيل؛ عندها يتصل متصفحك بخدمة يوتيوب (Google) بوضع الخصوصية المحسّن.', en: 'The YouTube player loads only after you press play; your browser then connects to YouTube (Google) in privacy-enhanced mode.' } },
  { name: { ar: 'المساجد القريبة', en: 'Nearby mosques' }, text: { ar: 'عند ضغطك زر البحث فقط، يُرسل موقعك مقرّبًا إلى نحو كيلومتر إلى خدمة Overpass العامة للبحث في خرائط OpenStreetMap. لا يُرسل إلى خادمنا ولا يُحفظ عندنا.', en: 'Only when you tap search, your location rounded to about 1 km is sent to the public Overpass service to search OpenStreetMap. It is not sent to or stored on our server.' } },
  { name: { ar: 'التسميع بالصوت في صفحة الحفظ', en: 'Voice check on the memorisation page' }, text: { ar: 'اختياري، ويستخدم خدمة تحويل الكلام إلى نص الخاصة بمتصفحك أو جهازك، وقد يرسل المتصفح صوتك إلى مزوّد تلك الخدمة (مثل Google أو Apple). موقعنا لا يستقبل هذا الصوت ولا يحفظه، ويُطلب إذنك قبل أول استخدام.', en: 'Optional. It uses your browser’s or device’s own speech-to-text service, and the browser may send your voice to that provider (such as Google or Apple). Our site neither receives nor stores that audio, and your permission is asked first.' } },
  { name: { ar: 'سعر الذهب في حاسبة الزكاة', en: 'Gold price in the zakat calculator' }, text: { ar: 'يجلب خادمنا السعر من خدمة أسعار عامة؛ لا يُرسل إليها شيء عنك.', en: 'Our server fetches the price from a public price service; nothing about you is sent to it.' } },
];

export const COOKIES: T[] = [
  { ar: 'noor_lang وnoor_pick: اللغة التي اخترتها (سنة). ضروريان لعرض الموقع بلغتك.', en: 'noor_lang and noor_pick: the language you chose (one year). Needed to show the site in your language.' },
  { ar: 'noor_s: جلسة الدخول إن سجّلت دخولك (60 يومًا).', en: 'noor_s: your sign-in session, if you sign in (60 days).' },
  { ar: 'noor_kid: وضع الطفل على هذا الجهاز إن فعّله وليّ الأمر.', en: 'noor_kid: child mode on this device, if a parent turned it on.' },
  { ar: 'لا توجد ملفات تعريف للإعلانات أو التتبّع.', en: 'There are no advertising or tracking cookies.' },
];

export const CONTENT: T[] = [
  { ar: 'النصوص الدينية منقولة من مصادرها كما هي، مع ذكر كل مصدر وترخيصه في صفحة المصادر. ما لم يُراجَع بعد معلَّم بأنه نسخة تجريبية.', en: 'Religious texts are reproduced from their sources unchanged; every source and licence is listed on the sources page. Content not yet reviewed is marked as a trial version.' },
  { ar: 'لا نكتب نصوصًا دينية ولا فتاوى، ولا نولّدها بالذكاء الاصطناعي.', en: 'We do not write religious texts or fatwas, and do not generate them with AI.' },
  { ar: 'مواقيت الصلاة محسوبة فلكيًا وقد تختلف دقائق عن الجدول الرسمي في بلدك، فاعتمد تقويم بلدك عند الاختلاف.', en: 'Prayer times are astronomical calculations and may differ by a few minutes from your local official timetable; follow your local timetable where they differ.' },
  { ar: 'نصوص صفحات الأثر يكتبها منشئوها، ويُمنع فيها الروابط وكل ما يسيء. نراجع البلاغات ونحذف ما يخالف.', en: 'Athar pages are written by their creators. Links and offensive content are not allowed; we review reports and remove violations.' },
  { ar: 'كود الموقع مفتوح بترخيص AGPL-3.0، والمحتوى بتراخيص مصادره. اسم «نور لأمي» وشعاره ونص الإهداء غير مشمولة بالترخيص.', en: 'The site’s code is open source under AGPL-3.0; content is under its sources’ licences. The name “Noor Li Ummi”, its logo and the dedication text are not covered by that licence.' },
];

const UI = {
  ar: { h1: 'الخصوصية وشروط الاستخدام', upd: 'آخر تحديث', short: 'باختصار', table: 'ما الذي يُحفظ، وأين، وإلى متى', cols: ['الميزة', 'ما يُحفظ', 'أين', 'المدة', 'من يراه', 'الحذف'], where: { device: 'جهازك فقط', server: 'خادمنا', both: 'جهازك وخادمنا' }, third: 'جهات أخرى', cookies: 'ملفات تعريف الارتباط', content: 'المحتوى والمسؤولية', contact: 'التواصل', contactText: 'لأي ملاحظة على نص أو مصدر أو خصوصية، أو للتبليغ عن ثغرة أمنية:', report: 'صفحة البلاغات', or: 'أو', gh: 'صفحة الملاحظات على GitHub', ghNote: '(عامة، فلا تكتب فيها بيانات شخصية).', loc: 'الموقع الجغرافي يُطلب بإذن من متصفحك، ويُستعمل لحساب المواقيت والقبلة على جهازك، ولا يُرسل إلى خادمنا.' },
  en: { h1: 'Privacy and terms of use', upd: 'Last updated', short: 'In short', table: 'What is kept, where, and for how long', cols: ['Feature', 'What is kept', 'Where', 'How long', 'Who can see it', 'Deleting it'], where: { device: 'Your device only', server: 'Our server', both: 'Your device and our server' }, third: 'Third parties', cookies: 'Cookies', content: 'Content and responsibility', contact: 'Contact', contactText: 'For any note on a text, a source or privacy, or to report a security problem:', report: 'the report page', or: 'or', gh: 'our public issue tracker on GitHub', ghNote: '(public, so please do not post personal information there).', loc: 'Location is requested through your browser’s permission prompt and is used to calculate prayer times and the qibla on your device. It is never sent to our server.' },
} as const;

export default function PrivacyPage({ lang }: { lang: L }) {
  const u = UI[lang];
  return (
    <article style={{ maxWidth: 920, margin: '24px auto', lineHeight: lang === 'ar' ? 2 : 1.9 }}>
      <h1>{u.h1}</h1>
      <p className="meta"><span>{u.upd}: {UPDATED[lang]}</span></p>
      <h2>{u.short}</h2>
      <ul>{SHORT.map((s, i) => <li key={i}>{s[lang]}</li>)}</ul>
      <p>{u.loc}</p>
      <h2>{u.table}</h2>
      <div className="table-wrap" style={{ overflowX: 'auto' }}>
        <table className="privacy-table">
          <thead><tr>{u.cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>{FEATURES.map((f, i) => (
            <tr key={i}><th scope="row">{f.name[lang]}</th><td>{f.what[lang]}</td><td>{u.where[f.where]}</td><td>{f.keep[lang]}</td><td>{f.who[lang]}</td><td>{f.del[lang]}</td></tr>))}</tbody>
        </table>
      </div>
      <h2>{u.cookies}</h2>
      <ul>{COOKIES.map((s, i) => <li key={i}>{s[lang]}</li>)}</ul>
      <h2>{u.third}</h2>
      {THIRD.map((t, i) => <p key={i}><strong>{t.name[lang]}:</strong> {t.text[lang]}</p>)}
      <h2>{u.content}</h2>
      <ul>{CONTENT.map((s, i) => <li key={i}>{s[lang]}</li>)}</ul>
      <h2>{u.contact}</h2>
      <p>{u.contactText} <a href="/report">{u.report}</a> {u.or} <a href={ISSUES} rel="noopener">{u.gh}</a> {u.ghNote}</p>
    </article>
  );
}
