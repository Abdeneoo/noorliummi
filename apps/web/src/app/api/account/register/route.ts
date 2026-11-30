import { NextResponse } from 'next/server';
import { normEmail, register, registerPending, sameSite, sessionCookie } from '@/lib/auth';
import { mailEnabled, sendMail } from '@/lib/mail';
import { rateLimitedDb } from '@/lib/db';

export const dynamic = 'force-dynamic';
const SITE = () => (process.env.SITE_URL || 'https://staging.noorliummi.io').replace(/\/$/, '');
const wrap = (body: string) => `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:16px;line-height:1.9;color:#24352F">${body}<p style="color:#80652E">نورٌ لا ينطفئ، وأثرٌ لا ينقطع</p></div>`;
export async function POST(req: Request) {
  if (!sameSite(req)) return NextResponse.json({ error: 'طلب غير صالح.' }, { status: 400 });
  if (await rateLimitedDb(req, 'register', 5, 3600_000)) return NextResponse.json({ error: 'محاولات كثيرة. حاول بعد ساعة.' }, { status: 429 });
  let b: { email?: unknown; password?: unknown } = {}; try { b = await req.json(); } catch { /* empty */ }
  const email = normEmail(b.email);
  if (!email) return NextResponse.json({ error: 'اكتب بريدًا إلكترونيًا صحيحًا.' }, { status: 400 });
  const pw = typeof b.password === 'string' ? b.password : '';
  if (!mailEnabled()) { // no mail on this server: the older direct sign-up
    const r = await register(email, pw);
    if ('error' in r) return NextResponse.json({ error: r.error }, { status: r.status });
    return NextResponse.json({ ok: true }, { headers: { 'set-cookie': sessionCookie(r.session) } });
  }
  const r = await registerPending(email, pw);
  if ('error' in r) return NextResponse.json({ error: r.error }, { status: r.status });
  try {
    if (r.mail === 'verify') {
      const link = `${SITE()}/account/verify#t=${r.token}`; // in the fragment: never sent to a server or kept in logs
      await sendMail(email, 'تفعيل حسابك — نور لأمي',
        `السلام عليكم،\n\nلتفعيل حسابك في نور لأمي افتح هذا الرابط خلال 24 ساعة:\n${link}\n\nإن لم تسجّل أنت فتجاهل هذه الرسالة؛ لن يُنشأ حساب.\n\nنور لأمي — نورٌ لا ينطفئ، وأثرٌ لا ينقطع`,
        wrap(`<p>السلام عليكم،</p><p>لتفعيل حسابك في <strong>نور لأمي</strong> اضغط الزر خلال 24 ساعة:</p><p><a href="${link}" style="display:inline-block;background:#103D32;color:#F8F6F0;padding:12px 22px;border-radius:12px;text-decoration:none">فعّل حسابي</a></p><p style="color:#56655F;font-size:13px">إن لم تسجّل أنت فتجاهل هذه الرسالة؛ لن يُنشأ حساب.</p>`));
    } else if (r.mail === 'exists') {
      await sendMail(email, 'لديك حساب بالفعل — نور لأمي',
        `السلام عليكم،\n\nطُلب إنشاء حساب بهذا البريد في نور لأمي، ولديك حساب بالفعل.\nسجّل الدخول من ${SITE()}/account، أو استخدم «نسيت كلمة المرور».\n\nإن لم تطلب ذلك فلا شيء عليك؛ حسابك لم يتغير.`,
        wrap(`<p>السلام عليكم،</p><p>طُلب إنشاء حساب بهذا البريد في <strong>نور لأمي</strong>، ولديك حساب بالفعل.</p><p><a href="${SITE()}/account">سجّل الدخول</a>، أو استخدم «نسيت كلمة المرور».</p><p style="color:#56655F;font-size:13px">إن لم تطلب ذلك فلا شيء عليك؛ حسابك لم يتغير.</p>`));
    }
  } catch (e) { console.error('signup mail failed', (e as Error).message); return NextResponse.json({ error: 'تعذّر إرسال البريد الآن. حاول لاحقًا.' }, { status: 503 }); }
  // Same answer in every case: the form does not reveal whether an address has an account.
  return NextResponse.json({ ok: true, verify: true });
}
