import { useEffect, useState } from 'react';
import { ClinicMap } from './lib';
import type { Lang } from './lib';
import { DEMO_CENTER, demoPlaces, demoQuickStarts } from './demo/demoData';

/**
 * Standalone demo shell. The reusable component lives in src/lib and takes
 * all clinic data through props; this file only feeds it demo data and the
 * optional Google Maps key from the environment.
 */
const API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';
const MAP_ID = (import.meta.env.VITE_GOOGLE_MAPS_MAP_ID as string | undefined) || undefined;

export default function App() {
  const [locale, setLocale] = useState<Lang>('ar');

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    document.title =
      locale === 'ar'
        ? 'عيادات الجوابر — خريطة العيادة التفاعلية | Al Gawabir Clinics'
        : 'Al Gawabir Clinics — Interactive Clinic Map';
  }, [locale]);

  return (
    <ClinicMap
      places={demoPlaces}
      center={DEMO_CENTER}
      apiKey={API_KEY}
      mapId={MAP_ID}
      locale={locale}
      onLocaleChange={setLocale}
      title={locale === 'ar' ? 'د/ عادل الفار' : 'Dr. Adel El-Far'}
      locationLabel={locale === 'ar' ? 'الجوابر، ميت سلسيل' : 'Al Gawabir, Mit Selsil'}
      quickStarts={demoQuickStarts}
    />
  );
}
