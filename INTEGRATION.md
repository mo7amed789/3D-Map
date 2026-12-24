# دمج Clinic 3D Map في احجزلي — Integration Guide

هدف هذا الملف: دمج المكوّن في فرونت احجزلي (React + TypeScript + Vite،
عربي RTL/إنجليزي، باك إند ASP.NET Core) دون إعادة كتابة. طريقتان:

## الطريقة أ — نسخ مجلد المكتبة (الأبسط الآن)

1. انسخ `src/lib/` كاملًا إلى `frontend/src/clinic-map/` في احجزلي.
2. ثبّت الاعتماديتين:
   ```bash
   npm install @vis.gl/react-google-maps lucide-react
   ```
3. الأنماط: المكوّن يستخدم كلاسات Tailwind. احجزلي حاليًا CSS يدوي بلا
   Tailwind، فاختر واحدًا:
   - **الأسهل:** استخدم CSS المبني الجاهز من هذا الريبو:
     `bun run build:lib` ثم انسخ `dist-lib/clinic-3d-map.css` إلى
     `frontend/src/clinic-map/clinic-3d-map.css` واستورده مرة واحدة.
     ملحوظة: ملف CSS المبني يتضمن Tailwind preflight؛ جرّبه على صفحة
     الخريطة فقط أو راجع تأثيره على باقي الصفحات قبل تعميمه.
   - أو أضف Tailwind v4 لفرونت احجزلي واجعله يمسح مجلد `clinic-map`.
4. صورة الخلفية اختيارية: مرّر `backgroundImageUrl` من أصول احجزلي، أو
   اتركها فيظهر تدرّج داكن نظيف.

## الطريقة ب — حزمة مبنية

```bash
bun run build:lib   # dist-lib/clinic-3d-map.js + .css + types/
```

ثم في احجزلي كاعتمادية ملف محلية أو من GitHub Packages لاحقًا:

```tsx
import { ClinicMap } from '@mo7amed789/clinic-3d-map';
import '@mo7amed789/clinic-3d-map/style.css';
```

React وReactDOM خارجيان (peer)؛ المضيف يوفّرهما.

## ربط بيانات عيادات احجزلي

حوّل رد API العيادات إلى `ClinicPlace[]`. لا تمرّر بيانات مرضى أو حجوزات؛
المكوّن يحتاج بيانات العيادة العامة فقط.

```tsx
import { useEffect, useState } from 'react';
import { ClinicMap } from './clinic-map';
import type { ClinicPlace } from './clinic-map';

interface EhgezlyClinicDto {
  id: number;
  nameAr: string;
  nameEn?: string;
  specialtyAr?: string;
  address: string;
  city?: string;
  latitude: number | null;
  longitude: number | null;
  rating?: number;
  phone?: string;
  photoUrl?: string;
}

function toPlace(dto: EhgezlyClinicDto): ClinicPlace | null {
  if (dto.latitude == null || dto.longitude == null) return null;
  return {
    id: String(dto.id),
    displayName: dto.nameEn || dto.nameAr,
    localizedName: { ar: dto.nameAr, en: dto.nameEn || dto.nameAr },
    localizedSubtitle: dto.specialtyAr ? { ar: dto.specialtyAr } : undefined,
    formattedAddress: [dto.address, dto.city].filter(Boolean).join('، '),
    location: { lat: dto.latitude, lng: dto.longitude },
    rating: dto.rating,
    phoneNumber: dto.phone,
    photos: dto.photoUrl ? [{ url: dto.photoUrl }] : [],
  };
}

export function ClinicsMapPage({ locale }: { locale: 'ar' | 'en' }) {
  const [places, setPlaces] = useState<ClinicPlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch('/api/public/clinics')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<EhgezlyClinicDto[]>;
      })
      .then((dtos) => {
        if (cancelled) return;
        setPlaces(dtos.map(toPlace).filter((p): p is ClinicPlace => p !== null));
        setError(null);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'load failed');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [retryNonce]);

  return (
    <div style={{ height: 'calc(100dvh - 64px)' }}>
      <ClinicMap
        places={places}
        loading={loading}
        error={error}
        onRetry={() => setRetryNonce((n) => n + 1)}
        apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}
        mapId={import.meta.env.VITE_GOOGLE_MAPS_MAP_ID}
        locale={locale}
        title={locale === 'ar' ? 'احجزلي' : 'Ehgezly'}
        onSelectPlace={(place) => {
          // مثال: افتح صفحة العيادة أو أكمل الحجز
          window.location.hash = `#/clinic/${place.id}`;
        }}
        onError={(err) => console.warn('clinic map', err.code, err.message)}
      />
    </div>
  );
}
```

متطلبات بيانات من الباك إند إن لم توجد: `latitude/longitude` لكل عيادة
(بدونها تُستبعد العيادة من الخريطة)، ويفضّل `photoUrl` عام. لا حاجة لأي
تغيير في صلاحيات API: بيانات عيادات عامة فقط.

## مفتاح Google Maps وقيوده

1. أنشئ مفتاح Browser في Google Cloud Console وفعّل:
   Maps JavaScript API، Places API (New)، Routes API، Street View Static API،
   Maps Static API.
2. قيّد المفتاح بـ HTTP referrers لنطاقاتك فقط
   (`https://your-domain/*` و`http://localhost:5080/*` للتطوير)، وبواجهات
   البرمجة أعلاه فقط. مفتاح المتصفح ظاهر بطبيعته؛ القيود هي الحماية.
3. ضعه في بيئة الفرونت وقت البناء: `VITE_GOOGLE_MAPS_API_KEY`، ولا تكتبه
   في الكود ولا في Git. بدون مفتاح لا تُرسم خريطة ولا مجسّم: تظهر حالة
   فارغة نظيفة تشرح الحاجة للمفتاح، ويعمل البحث والقائمة وبطاقة العيادة
   والمسافة التقديرية الموسومة.

## العيادة فقط / إظهار الكل، والثيم، والدقة

- افتراضيًا دبوس العيادة المختارة/الرئيسية فقط على الخريطة. زر «إظهار
  الكل» في الواجهة يُظهر كل الأماكن؛ للتحكم من احجزلي مرّر
  `showAllPlaces` + `onShowAllPlacesChange`، أو `defaultShowAllPlaces`
  للبدء بالكل. موقع المريض (عند رسم الطريق) يظهر كعلامة منفصلة.
- الثيم الافتراضي `ehgezly` بهوية Ondel: كحلي `#16233a`، بنفسجي
  `#4c3f7d`، لافندر `#e8e4f2`، بطاقات بيضاء، أزرار pill كحلي→بنفسجي،
  خط Cairo مضمّن في `src/lib/assets/fonts/` (انسخه مع المكتبة؛ في
  الحزمة المبنية الخط داخل CSS). التخصيص: `theme.accent` أو متغيرات
  `--clinic-navy/--clinic-violet/--clinic-lavender/--clinic-accent`.
- دقة الإحداثيات مسؤولية بيانات المضيف: مرّر `latitude/longitude`
  الدقيقة لكل عيادة من الباك إند كما هي دون تقريب؛ المكوّن لا يحرّك
  الدبوس، و«إظهار الكل» لا يغيّر موقع أي عيادة (مثبت باختبار). بيانات
  المعاينة: عيادة د/ عادل الفار عند `31.1679992, 31.7977545` من الريبو
  الأصلي ورابط Google Maps للمكان، ويؤيدها مصدر خارجي على بعد ~8م.
4. راقب الحصّة والفوترة؛ المكوّن يعرض شريط تنبيه ويرسل
   `onError({ code: 'quota_exceeded' })` عند بلوغ الحد.

## CSP

إن كان احجزلي يرسل Content-Security-Policy، أضف نطاقات Google Maps:

```
script-src  https://maps.googleapis.com
img-src     https://maps.googleapis.com https://maps.gstatic.com https://*.googleusercontent.com data: blob:
connect-src https://maps.googleapis.com https://places.googleapis.com https://routes.googleapis.com
style-src   https://fonts.googleapis.com 'unsafe-inline'
font-src    https://fonts.gstatic.com
worker-src  blob:
```

راجع القيم على بيئة حقيقية؛ قد تحتاج `frame-src` إن فعّلت تضمينات إضافية.

## الخصوصية

- موقع المريض يُطلب فقط عند ضغط «ارسم الطريق»، ولا يُحفظ ولا يُرسل لأي
  خادم من المكوّن؛ في الوضع الحي يذهب إحداثي البداية إلى Google Routes
  لحساب الطريق فقط. زر المسح يزيله من الواجهة فورًا.
- لا تمرّر للمكوّن أسماء مرضى أو أرقام هواتفهم أو بيانات حجز.

## قائمة تحقق قبل الإطلاق

- [ ] إحداثيات كل عيادة مدخلة ومراجعة على الخريطة الحية بمفتاح مقيّد.
- [ ] اختبار على هاتف حقيقي: تحديد موقع، طريق، Street View، بحث.
- [ ] CSP محدّثة ومختبرة في الإنتاج.
- [ ] حصّة Google وفوترة وتنبيهات مفعّلة.
- [ ] اختيار LICENSE للريبو قبل أي نشر عام.
