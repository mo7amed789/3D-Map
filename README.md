# Clinic 3D Map — خريطة العيادات ثلاثية الأبعاد

مكوّن React + TypeScript بمستوى enterprise: مجسّم (diorama) خريطة عيادات مع
تحديد موقع المريض ورسم الطريق وصور المكان وStreet View، عربي/إنجليزي RTL.
المكتبة **لا تحتوي أي بيانات عيادة**؛ التطبيق المضيف يمرّر العيادات عبر
props، فتُدمج لاحقًا في احجزلي مباشرة من API العيادات. شرح الدمج الكامل في
[INTEGRATION.md](INTEGRATION.md).

An enterprise React + TypeScript clinic-map component: a 3D diorama stage
with patient geolocation routing, place photos, Street View, and aerial
imagery, Arabic/English with RTL. The library contains **no clinic data** —
the host passes places through props, ready to integrate into Ehgezly.

## الوضعان / Two modes

| الوضع | الشرط | ما يعمل |
|---|---|---|
| **حي Live** | `apiKey` موجود | قمر صناعي Google، بحث أماكن، طريق حقيقي Routes، Street View، صور |
| **بدون مفتاح No-key** | بدون مفتاح | حالة فارغة نظيفة تشرح أن الخريطة تحتاج مفتاح Google Maps؛ البحث والقائمة وبطاقة العيادة والمسافة التقديرية الموسومة تعمل |

لا يوجد مجسّم توضيحي ولا دبابيس مرسومة بدون مفتاح.

**العيادة فقط افتراضيًا:** لا يظهر على الخريطة إلا دبوس العيادة المختارة/
الرئيسية. زر **«إظهار الكل»** يُظهر كل الأماكن، وإيقافه يرجع للعيادة فقط.
يُضبط من المضيف بـ `showAllPlaces` / `defaultShowAllPlaces` /
`onShowAllPlacesChange`.

**الثيم:** الافتراضي هوية احجزلي Ondel — كحلي `#16233a`، بنفسجي `#4c3f7d`،
لافندر `#e8e4f2`، بطاقات بيضاء مدورة، أزرار pill كحلي→بنفسجي، خط Cairo
مضمّن (400/600/700/800، عربي ولاتيني)، بلا تركوازي أو وردي. التخصيص عبر
`theme={{ name: 'ehgezly', accent }}` أو متغيرات CSS `--clinic-navy` /
`--clinic-violet` / `--clinic-lavender` / `--clinic-accent`.

**دقة موقع العيادة الرئيسية (بيانات المعاينة):** الإحداثيات
`31.1679992, 31.7977545` منقولة حرفيًا من الريبو الأصلي
(`src/components/ClinicMapStage.tsx` في commit `e5999d6`، بتعليق «Exact pin
coordinates & link supplied by the user»)، وهي نفسها المشفّرة في رابط
Google Maps للمكان (`!3d31.1679992!4d31.7977545`). إحداثيات مركز عرض
الرابط (`@31.1680037,31.797145`) ليست الدبوس ولم تُستخدم. مصدر خارجي
مستقل (صفحة موقع Instagram للمركز) يضع المكان عند
`31.167978, 31.797834` — على بعد نحو 8 أمتار، أي نفس المبنى عمليًا.
التحقق الحي من Google Places نفسه يحتاج مفتاحًا؛ اختبار وحدة يثبّت
الإحداثيات ويمنع تغييرها عند «إظهار الكل».

## تشغيل المعاينة / Run the demo

```bash
bun install        # أو npm install
bun run dev        # http://127.0.0.1:5174 — يعمل فورًا بدون مفتاح
```

للوضع الحي: انسخ `.env.example` إلى `.env.local` وضع مفتاح Google Maps
المقيّد بنطاقك، ثم أعد التشغيل. لا تضع مفتاحًا حقيقيًا في الكود أبدًا.

## الاستخدام / Usage

```tsx
import { ClinicMap } from './lib'; // أو من الحزمة المبنية
import type { ClinicPlace } from './lib';

const places: ClinicPlace[] = [
  {
    id: 'clinic-1',
    isPrimary: true,
    displayName: 'Example Clinic',
    localizedName: { ar: 'عيادة المثال', en: 'Example Clinic' },
    localizedSubtitle: { ar: 'باطنة · المنصورة', en: 'Internal medicine · Mansoura' },
    formattedAddress: 'Main Street, Mansoura',
    location: { lat: 31.0409, lng: 31.3785 },
    rating: 4.7,
    photos: [],
  },
];

export function ClinicMapPage() {
  return (
    <div style={{ height: '100dvh' }}>
      <ClinicMap
        places={places}
        apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}
        locale="ar"
        onSelectPlace={(place) => console.log('selected', place.id)}
        onRouteChange={(route) => console.log('route', route)}
      />
    </div>
  );
}
```

## Props

| Prop | النوع | الوصف |
|---|---|---|
| `places` | `ClinicPlace[]` | العيادات من المضيف (مطلوب). `clinics` اسم بديل |
| `center` | `LatLngPoint` | مركز الخريطة؛ الافتراضي العيادة المميزة ثم متوسط الأماكن |
| `apiKey` | `string` | مفتاح Google Maps؛ غيابه = حالة فارغة نظيفة بلا خريطة |
| `showAllPlaces` / `defaultShowAllPlaces` | `boolean` | الافتراضي `false`: دبوس العيادة المختارة فقط؛ `true` يُظهر كل الأماكن |
| `onShowAllPlacesChange` | `(showAll) => void` | عند تبديل «إظهار الكل» |
| `mapId` | `string` | معرّف خريطة Google Cloud (اختياري) |
| `region` | `string` | انحياز المنطقة، الافتراضي `EG` |
| `locale` / `defaultLocale` | `'ar' \| 'en'` | لغة مضبوطة أو داخلية |
| `onLocaleChange` | `(locale) => void` | عند تبديل اللغة |
| `dir` | `'rtl' \| 'ltr'` | الافتراضي حسب اللغة |
| `theme` | `{ name?: 'basalt'\|'navy'\|'light', accent?: string }` | لون التمييز والثيم |
| `title` / `locationLabel` | `string` | عنوان الترويسة وكبسولة الموقع |
| `quickStarts` | `QuickStart[]` | نقاط انطلاق سريعة (بإحداثيات تعمل دون مفتاح) |
| `selectedPlaceId` / `defaultSelectedPlaceId` | `string \| null` | اختيار مضبوط أو داخلي |
| `onSelectPlace` | `(place) => void` | عند اختيار عيادة |
| `onRouteChange` | `(route \| null) => void` | ملخص الطريق؛ `isEstimate` بدون مفتاح |
| `onOriginChange` | `(origin \| null) => void` | نقطة بداية المريض |
| `onToggleSave` | `(id, saved) => void` | حفظ/إلغاء حفظ عيادة |
| `onError` | `(error: ClinicMapError) => void` | حصّة، طريق، موقع مرفوض... |
| `loading` / `error` / `onRetry` | — | حالات جلب بيانات المضيف |
| `labels` | `Partial<Dictionary>` | تجاوز نصوص الواجهة |
| `hideHeader` | `boolean` | إخفاء الترويسة العائمة |
| `backgroundImageUrl` | `string` | صورة خلفية المسرح من المضيف |
| `className` | `string` | كلاسات إضافية للجذر |

الأنواع المصدّرة: `ClinicPlace`, `LatLngPoint`, `RouteSummaryInfo`,
`PatientOrigin`, `QuickStart`, `ClinicMapTheme`, `ClinicMapError`, `Dictionary`
وغيرها من `src/lib/index.ts`. دوال مساعدة نقية ومختبرة: `filterClinics`,
`sortClinicsByDistance`, `estimateRoute`, `normalizePlaces`, `visibleMapPlaces`.

## البنية / Structure

```
src/
  lib/                  ← المكتبة القابلة للنسخ/الدمج
    ClinicMap.tsx       ← المكوّن الرئيسي وواجهة props
    components/         ← المسرح الحي، الحالة الفارغة بدون مفتاح، البطاقة، اللوحة، المودال
    assets/fonts/       ← Cairo مضمّن + رخصته
    hooks/              ← بحث الأماكن (debounce + session token)
    geo.ts  i18n.ts  types.ts  clinic-map.css
    geo.test.ts  places.test.ts
  demo/demoData.ts      ← بيانات المعاينة فقط (الجوابر + نقاط تجريبية موسومة)
  App.tsx               ← قشرة المعاينة
scripts/smoke.mjs       ← اختبار متصفح حقيقي لحالة بدون مفتاح + إظهار الكل
```

## الجودة / Quality gates

```bash
bun run check     # typecheck (strict) + eslint + unit tests + demo build
bun run build:lib # مكتبة ESM + CSS + أنواع .d.ts في dist-lib/
bun run smoke     # اختبار متصفح (يحتاج dev server يعمل)
```

- TypeScript strict + `noUncheckedIndexedAccess`، ESLint مع React Hooks.
- 17 اختبار وحدة (geo، فلترة عربية، تقدير طريق، تكافؤ ترجمة، العيادة فقط/إظهار الكل، دقة إحداثيات العيادة).
- إمكانية وصول: أهداف لمس ≥44px، تركيز مرئي، Escape يغلق، aria كامل،
  `prefers-reduced-motion`، تباين نصوص على الداكن.
- أداء: صور lazy، بحث debounce 300ms، تنظيف كامل للمستمعات والخطوط
  والبانوراما، لا إعادة رسم عند إمالة المجسّم.
- أمان: لا مفاتيح في الكود، `.env*` مستبعدة، بيانات المضيف تُنقّى
  (إحداثيات صالحة، إزالة تكرار) قبل العرض.

## حدود صادقة / Honest limits

- الخريطة الحية وStreet View والطريق الحقيقي **غير مختبرة بمفتاح حقيقي**
  في هذه النسخة؛ المختبر فعليًا هو حالة بدون مفتاح كاملة + البناء والأنواع.
- المسافة بدون مفتاح تقدير خط مستقيم بعامل انحراف، ليست طريقًا حقيقيًا.
- CSS المكتبة المبني (~210KB) يضمّن خط Cairo؛ عند النسخ اليدوي انسخ
  `src/lib/assets/fonts/` مع المكتبة.
- لا يوجد ملف LICENSE بعد؛ اختر رخصة قبل النشر العام أو البيع.
