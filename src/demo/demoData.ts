import type { ClinicPlace, LatLngPoint, QuickStart } from '../lib/types';

/**
 * Demo data for the standalone preview only.
 *
 * The library itself contains no clinic data. In Ehgezly these places come
 * from the clinics API; here the featured clinic is the real Al Gawabir
 * location from the original repo and the neighbours are clearly-labelled
 * demo points so the standalone preview list/search has data to show.
 */

export const DEMO_CENTER: LatLngPoint = { lat: 31.1679992, lng: 31.7977545 };

export const demoPlaces: ClinicPlace[] = [
  {
    id: 'adel-elfar-primary',
    isPrimary: true,
    displayName: 'Dr. Adel El-Far Medical Center (OB/GYN)',
    localizedName: {
      ar: 'مركز طبي د/ عادل الفار للنسا والتوليد',
      en: 'Dr. Adel El-Far Medical Center (OB/GYN)',
    },
    shortName: { ar: 'د/ عادل الفار', en: 'Dr. Adel El-Far' },
    localizedSubtitle: {
      ar: 'النساء والتوليد · الجوابر، ميت سلسيل',
      en: 'Obstetrics & Gynecology · Al Gawabir, Mit Selsil',
    },
    formattedAddress: 'Al Gawabir, Mit Selsil, Dakahlia Governorate 7852015',
    localizedAddress: {
      ar: 'الجوابر، مركز ميت سلسيل، محافظة الدقهلية 7852015',
      en: 'Al Gawabir, Mit Selsil, Dakahlia Governorate 7852015',
    },
    location: DEMO_CENTER,
    googleMapsURI:
      'https://www.google.com/maps/place/%D9%85%D8%B1%D9%83%D8%B2+%D8%B7%D8%A8%D9%8A+%D8%AF%2F%D8%B9%D8%A7%D8%AF%D9%84+%D8%A7%D9%84%D9%81%D8%A7%D8%B1+%D9%84%D9%84%D9%86%D8%B3%D8%A7+%D9%88%D8%A7%D9%84%D8%AA%D9%88%D9%84%D9%8A%D8%AF%E2%80%AD/@31.1680037,31.797145,78m/data=!3m1!1e3!4m9!1m2!29m1!1b1!3m5!1s0x14f9db26416d5a1d:0x761f14d11311d2f7!8m2!3d31.1679992!4d31.7977545!16s%2Fg%2F11cpj8pycl',
    types: ['medical_clinic', 'doctor'],
    photos: [],
    detailsLoaded: true,
  },
  {
    id: 'demo-clinic-north',
    displayName: 'Demo Clinic — North',
    localizedName: { ar: 'عيادة تجريبية — الشمال', en: 'Demo Clinic — North' },
    shortName: { ar: 'تجريبية شمال', en: 'Demo North' },
    localizedSubtitle: { ar: 'نقطة تجريبية للمعاينة', en: 'Preview demo point' },
    formattedAddress: 'Demo address, Mit Selsil',
    localizedAddress: { ar: 'عنوان تجريبي، ميت سلسيل', en: 'Demo address, Mit Selsil' },
    location: { lat: 31.1765, lng: 31.7882 },
    rating: 4.6,
    userRatingCount: 128,
    types: ['medical_clinic'],
    photos: [],
  },
  {
    id: 'demo-clinic-east',
    displayName: 'Demo Clinic — East',
    localizedName: { ar: 'عيادة تجريبية — الشرق', en: 'Demo Clinic — East' },
    shortName: { ar: 'تجريبية شرق', en: 'Demo East' },
    localizedSubtitle: { ar: 'نقطة تجريبية للمعاينة', en: 'Preview demo point' },
    formattedAddress: 'Demo address, El Manzala road',
    localizedAddress: { ar: 'عنوان تجريبي، طريق المنزلة', en: 'Demo address, El Manzala road' },
    location: { lat: 31.1621, lng: 31.8148 },
    rating: 4.4,
    userRatingCount: 86,
    types: ['medical_clinic'],
    photos: [],
  },
  {
    id: 'demo-clinic-south',
    displayName: 'Demo Clinic — South',
    localizedName: { ar: 'عيادة تجريبية — الجنوب', en: 'Demo Clinic — South' },
    shortName: { ar: 'تجريبية جنوب', en: 'Demo South' },
    localizedSubtitle: { ar: 'نقطة تجريبية للمعاينة', en: 'Preview demo point' },
    formattedAddress: 'Demo address, Al Gawabir',
    localizedAddress: { ar: 'عنوان تجريبي، الجوابر', en: 'Demo address, Al Gawabir' },
    location: { lat: 31.1558, lng: 31.7915 },
    rating: 4.8,
    userRatingCount: 203,
    types: ['medical_clinic'],
    photos: [],
  },
  {
    id: 'demo-clinic-west',
    displayName: 'Demo Clinic — West',
    localizedName: { ar: 'عيادة تجريبية — الغرب', en: 'Demo Clinic — West' },
    shortName: { ar: 'تجريبية غرب', en: 'Demo West' },
    localizedSubtitle: { ar: 'نقطة تجريبية للمعاينة', en: 'Preview demo point' },
    formattedAddress: 'Demo address, Mit Selsil',
    localizedAddress: { ar: 'عنوان تجريبي، ميت سلسيل', en: 'Demo address, Mit Selsil' },
    location: { lat: 31.1698, lng: 31.7764 },
    rating: 4.2,
    userRatingCount: 57,
    types: ['medical_clinic'],
    photos: [],
  },
];

export const demoQuickStarts: QuickStart[] = [
  {
    id: 'manzala',
    label: { ar: 'وسط المنزلة', en: 'El Manzala center' },
    location: { lat: 31.1583, lng: 31.9369 },
    query: 'El Manzala, Dakahlia Governorate, Egypt',
  },
  {
    id: 'mansoura',
    label: { ar: 'المنصورة', en: 'Mansoura' },
    location: { lat: 31.0409, lng: 31.3785 },
    query: 'Mansoura, Dakahlia Governorate, Egypt',
  },
];
