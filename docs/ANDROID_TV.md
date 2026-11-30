# نور لأمي على Android TV / Google TV — ملف تسليم لشات الأندرويد

الهدف: نفس تطبيق الأندرويد الحالي يظهر في قائمة تطبيقات التليفزيون ويفتح واجهة مخصوصة للريموت. لا تطبيق ثانٍ ولا واجهة أصلية جديدة: الواجهة صفحة ويب جاهزة على الموقع.

## الجاهز في الموقع (لا تحتاج تغييره)
- `https://noorliummi.io/tv`: شاشة واحدة للريموت. فوق: الساعة والصلاة القادمة والعدّ التنازلي ومواقيت اليوم. تحت: صفوف بطاقات كبيرة (شاشة المواقيت، بث الحرمين، أذكار الصباح والمساء، محطات الإذاعة، القرّاء — المصحف كاملًا من أي سورة). شريط «يعمل الآن» أسفل الشاشة (تشغيل/إيقاف، السورة السابقة/التالية، إنهاء).
- التنقل: `ArrowUp/Down/Left/Right` تنقل التركيز لأقرب بطاقة، `Enter` يشغّل، `Escape` أو `Backspace` أو `BrowserBack` يغلق اللوحة المفتوحة (اختيار المدينة، قائمة السور).
- أول فتح: تُعرض قائمة المدن لاختيار مدينة المواقيت (تُحفظ على الجهاز في `localStorage`: `noor.prayer.v1`).
- «وضع التليفزيون»: الصفحة تضع `localStorage['noor.tv']='1'`؛ بعدها أي صفحة من الموقع تُفتح من الشاشة (`/display`، `/live`، `/sakina`) تخفي الهيدر والفوتر وشريط التبويب، وتعمل بالأسهم، وفيها زر «⟵ شاشة التليفزيون».
- الصفحة لا تطلب الموقع الجغرافي ولا أي إذن.

## المطلوب في تطبيق الأندرويد
1. **البيان (AndroidManifest.xml):**
   ```xml
   <uses-feature android:name="android.software.leanback" android:required="false" />
   <uses-feature android:name="android.hardware.touchscreen" android:required="false" />
   <application android:banner="@drawable/tv_banner" ...>
     <activity android:name=".MainActivity" ...>
       <intent-filter>
         <action android:name="android.intent.action.MAIN" />
         <category android:name="android.intent.category.LEANBACK_LAUNCHER" />
       </intent-filter>
       <!-- أبقِ فلتر LAUNCHER الحالي للهواتف كما هو -->
     </activity>
   </application>
   ```
2. **البانر:** صورة `320×180` بكسل (`res/drawable-xhdpi/tv_banner.png`) من شعار الهوية المعتمد، دون نص صغير.
3. **اكتشاف التليفزيون وفتح `/tv`:**
   ```kotlin
   val isTv = (getSystemService(UI_MODE_SERVICE) as UiModeManager).currentModeType == Configuration.UI_MODE_TYPE_TELEVISION
   webView.loadUrl(if (isTv) "https://noorliummi.io/tv" else startUrl)
   ```
4. **الريموت داخل WebView:** اجعل الـWebView يأخذ التركيز (`webView.requestFocus()`؛ `isFocusable = true`؛ `isFocusableInTouchMode = true`). لا تعترض أحداث الأسهم و`DPAD_CENTER`؛ دعها تصل للصفحة (تصل كـ`Arrow*` و`Enter`).
5. **زر الرجوع:** على التليفزيون أرسل للصفحة `Escape` أولًا؛ إن لم تُغلق لوحة (لا يوجد عنصر `.tv-panel`) فنفّذ `webView.goBack()` إن أمكن، وإلا اخرج من التطبيق.
   ```kotlin
   webView.evaluateJavascript("(function(){var p=document.querySelector('.tv-panel');if(p){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));return true}return false})()") { handled ->
     if (handled != "true") { if (webView.canGoBack()) webView.goBack() else finish() }
   }
   ```
6. **الصوت:** `settings.mediaPlaybackRequiresUserGesture = false`؛ وأبقِ خدمة الوسائط الحالية (MediaSession) لتعمل أزرار التشغيل/الإيقاف في الريموت. أبقِ الشاشة مضيئة أثناء التشغيل (`FLAG_KEEP_SCREEN_ON`) على التليفزيون فقط.
7. **ما لا يُفعَّل على التليفزيون:** طلب الموقع الجغرافي، الإشعارات، تسجيل التسميع، أي نموذج كتابة.

## حدود معروفة (صادقة)
- لم تُجرَّب الصفحة على جهاز Google TV حقيقي بعد؛ جُرّبت في متصفح بمقاس 1920×1080 وبمفاتيح الأسهم و`Enter` فقط.
- الأذان التلقائي على التليفزيون غير مضمون: يعمل والتطبيق ظاهر على الشاشة فقط، ما لم تُضف خدمة أمامية له في التطبيق.
- بث الحرمين مشغّل يوتيوب داخل الصفحة؛ يحتاج موافقة «أوافق وشغّل البث» بالريموت في أول مرة.
- لنشر التطبيق في قسم التليفزيون بمتجر Google Play: مراجعة خاصة تشترط البانر والتنقل الكامل بالريموت دون لمس.
- تليفزيونات سامسونج (Tizen) وLG (webOS) ليست أندرويد: تُفتح `/tv` من متصفح التليفزيون.

## اختبار القبول على Google TV
- التطبيق يظهر في صف التطبيقات ببانر واضح، ويفتح `/tv` مباشرة.
- بالأسهم فقط: اختيار المدينة، تشغيل محطة، اختيار قارئ ثم سورة، السورة التالية، إيقاف، فتح شاشة المواقيت والرجوع منها.
- الصوت يستمر عند التنقل بين البطاقات، وزر التشغيل/الإيقاف في الريموت يعمل.
- لا يظهر أي طلب إذن.
