import type { Lang } from '../types/clinic';

export interface Dictionary {
  appName: string;
  primaryClinicName: string;
  primaryClinicSpecialty: string;
  primaryClinicBadge: string;
  locationCapsule: string;
  locateMe: string;
  locating: string;
  locationPermissionNote: string;
  locationDeniedTitle: string;
  locationDeniedHint: string;
  clearLocation: string;
  drawRoute: string;
  recalculateRoute: string;
  calculatingRoute: string;
  distance: string;
  duration: string;
  driving: string;
  walking: string;
  stepsTitle: string;
  manualStartPlaceholder: string;
  manualStartLabel: string;
  quickStartsLabel: string;
  quickStartManzala: string;
  quickStartMansoura: string;
  seeThePlace: string;
  openGoogleMaps: string;
  callClinic: string;
  streetViewTab: string;
  photosTab: string;
  satelliteTab: string;
  streetViewUnavailableTitle: string;
  streetViewUnavailableDesc: string;
  streetViewLoading: string;
  photosEmptyTitle: string;
  photosEmptyDesc: string;
  closeView: string;
  dioramaView: string;
  flatView: string;
  layerHybrid: string;
  layerRoadmap: string;
  layerTerrain: string;
  nearbyClinicsTitle: string;
  nearbyClinicsLoading: string;
  nearbyClinicsEmpty: string;
  nearbyClinicsError: string;
  retry: string;
  reviews: string;
  hoursTitle: string;
  coordinatesTitle: string;
  visualGalleryTitle: string;
  visualGallerySubtitle: string;
  youAreHere: string;
  noRouteFound: string;
  routeError: string;
  navOverview: string;
  navRoute: string;
  navClinics: string;
  navVisual: string;
  navLayers: string;
  navInfo: string;
  switchToEn: string;
  switchToAr: string;
  infoDisclaimerTitle: string;
  infoDisclaimerBody: string;
  photoFromMaps: string;
  primaryTargetAddress: string;
  close: string;
  previousPhoto: string;
  nextPhoto: string;
  originPrefix: string;
  clinicPinLabel: string;
  favoriteAdd: string;
  favoriteRemove: string;
  tiltAngleLabel: string;
  dragToExploreHint: string;
  satelliteCaption: string;
  consentRevoke: string;
}

export const COPY: Record<Lang, Dictionary> = {
  ar: {
    appName: 'د/ عادل الفار',
    primaryClinicName: 'مركز طبي د/ عادل الفار للنسا والتوليد',
    primaryClinicSpecialty: 'النساء والتوليد · الجوابر، ميت سلسيل',
    primaryClinicBadge: 'العيادة الرئيسية',
    locationCapsule: 'الجوابر، ميت سلسيل',
    locateMe: 'تحديد موقعي ورسم الطريق',
    locating: 'جاري تحديد موقعك...',
    locationPermissionNote: 'نطلب إذن الوصول إلى موقعك فقط عند الضغط لرسم الطريق على الخريطة. يمكنك إلغاؤه في أي وقت.',
    locationDeniedTitle: 'لم يتم السماح بالوصول إلى الموقع',
    locationDeniedHint: 'اكتب نقطة البداية يدوياً أو اختر منطقة قريبة لرسم الطريق إلى المركز الطبي.',
    clearLocation: 'مسح موقعي',
    drawRoute: 'ارسم الطريق',
    recalculateRoute: 'تحديث المسار',
    calculatingRoute: 'جاري حساب أقصر طريق...',
    distance: 'المسافة',
    duration: 'الوقت المتوقع',
    driving: 'بالسيارة',
    walking: 'مشياً',
    stepsTitle: 'خطوات الوصول',
    manualStartPlaceholder: 'ابحث عن موقعك (مثال: المنزلة، دكرنس)...',
    manualStartLabel: 'نقطة بداية يدوية',
    quickStartsLabel: 'نقاط انطلاق سريعة',
    quickStartManzala: 'وسط المنزلة',
    quickStartMansoura: 'المنصورة',
    seeThePlace: 'عرض شكل المكان',
    openGoogleMaps: 'خرائط جوجل',
    callClinic: 'اتصال بالمركز',
    streetViewTab: 'جولة الشارع',
    photosTab: 'صور المكان',
    satelliteTab: 'قمر صناعي',
    streetViewUnavailableTitle: 'لا تتوفر جولة شوارع مباشرة عند هذه النقطة بالضبط',
    streetViewUnavailableDesc: 'يمكنك معاينة شكل المركز الطبي والشوارع المحيطة عبر صورة القمر الصناعي عالية الدقة أو صور المكان المرفقة.',
    streetViewLoading: 'جاري البحث عن أقرب صورة Street View...',
    photosEmptyTitle: 'لا توجد صور إضافية حالياً',
    photosEmptyDesc: 'شاهد المبنى والشارع المحيط عبر تبويب القمر الصناعي أو افتح الموقع مباشرة في خرائط جوجل.',
    closeView: 'فتح الخريطة المسطحة',
    dioramaView: 'العودة للمجسم',
    flatView: 'خريطة مسطحة',
    layerHybrid: 'قمر صناعي + طرق',
    layerRoadmap: 'خريطة طرق',
    layerTerrain: 'تضاريس',
    nearbyClinicsTitle: 'مراكز طبية قريبة',
    nearbyClinicsLoading: 'جاري جلب المراكز القريبة من الخريطة...',
    nearbyClinicsEmpty: 'لم يتم العثور على عيادات إضافية في هذا النطاق.',
    nearbyClinicsError: 'تعذّر تحميل العيادات القريبة حالياً.',
    retry: 'إعادة المحاولة',
    reviews: 'تقييم',
    hoursTitle: 'مواعيد العمل',
    coordinatesTitle: 'الإحداثيات',
    visualGalleryTitle: 'شكل المكان الحقيقي',
    visualGallerySubtitle: 'جولة الشارع والصور والقمر الصناعي',
    youAreHere: 'موقعك الحالي',
    noRouteFound: 'لم يتم العثور على مسار بين النقطتين.',
    routeError: 'تعذّر حساب الطريق. تأكد من الاتصال أو نقطة البداية.',
    navOverview: 'المجسم',
    navRoute: 'الطريق',
    navClinics: 'عيادات قريبة',
    navVisual: 'شكل المكان',
    navLayers: 'الطبقات',
    navInfo: 'عن المركز',
    switchToEn: 'EN',
    switchToAr: 'ع',
    infoDisclaimerTitle: 'بيانات حقيقية من خرائط جوجل',
    infoDisclaimerBody: 'يتم جلب موقع مركز د/ عادل الفار للنسا والتوليد، والصور، وتغطية Street View، والمسارات مباشرة عبر Google Maps Platform.',
    photoFromMaps: 'صورة من خرائط جوجل',
    primaryTargetAddress: 'الجوابر، مركز ميت سلسيل، محافظة الدقهلية 7852015',
    close: 'إغلاق',
    previousPhoto: 'السابقة',
    nextPhoto: 'التالية',
    originPrefix: 'الانطلاق من:',
    clinicPinLabel: 'عيادات',
    favoriteAdd: 'حفظ المركز',
    favoriteRemove: 'إزالة من المحفوظات',
    tiltAngleLabel: 'زاوية المجسم',
    dragToExploreHint: 'اضغط على «فتح الخريطة المسطحة» للتكبير والسحب بحرية',
    satelliteCaption: 'لقطة قمر صناعي عالية الدقة لموقع المركز الطبي والشوارع المؤدية إليه',
    consentRevoke: 'إزالة الموقع ومسح المسار',
  },
  en: {
    appName: 'Dr. Adel El-Far',
    primaryClinicName: 'Dr. Adel El-Far Medical Center (OB/GYN)',
    primaryClinicSpecialty: 'Obstetrics & Gynecology · Al Gawabir, Mit Selsil',
    primaryClinicBadge: 'Primary clinic',
    locationCapsule: 'Al Gawabir, Mit Selsil',
    locateMe: 'Locate me & route',
    locating: 'Locating...',
    locationPermissionNote: 'Location access is only requested when you tap to draw your route. You can clear it anytime.',
    locationDeniedTitle: 'Location access was declined',
    locationDeniedHint: 'Search for your starting address or pick a nearby city below to draw your route.',
    clearLocation: 'Clear location',
    drawRoute: 'Draw route',
    recalculateRoute: 'Update route',
    calculatingRoute: 'Computing best route...',
    distance: 'Distance',
    duration: 'ETA',
    driving: 'Driving',
    walking: 'Walking',
    stepsTitle: 'Directions',
    manualStartPlaceholder: 'Search starting point (e.g. El Manzala, Dikirnis)...',
    manualStartLabel: 'Manual starting point',
    quickStartsLabel: 'Quick starts',
    quickStartManzala: 'El Manzala center',
    quickStartMansoura: 'Mansoura',
    seeThePlace: 'See the place',
    openGoogleMaps: 'Google Maps',
    callClinic: 'Call center',
    streetViewTab: 'Street View',
    photosTab: 'Photos',
    satelliteTab: 'Satellite',
    streetViewUnavailableTitle: 'No Street View panorama at this exact spot',
    streetViewUnavailableDesc: 'Inspect the building footprint and street access via Satellite aerial or Place photos.',
    streetViewLoading: 'Finding nearest Street View panorama...',
    photosEmptyTitle: 'No additional photos yet',
    photosEmptyDesc: 'Inspect the real building and streets via Satellite aerial or open in Google Maps.',
    closeView: 'Explore flat map',
    dioramaView: 'Back to diorama',
    flatView: 'Flat map',
    layerHybrid: 'Satellite + roads',
    layerRoadmap: 'Roadmap',
    layerTerrain: 'Terrain',
    nearbyClinicsTitle: 'Nearby medical centers',
    nearbyClinicsLoading: 'Loading real medical places nearby...',
    nearbyClinicsEmpty: 'No additional clinics found in this radius.',
    nearbyClinicsError: 'Unable to load nearby clinics.',
    retry: 'Retry',
    reviews: 'reviews',
    hoursTitle: 'Opening hours',
    coordinatesTitle: 'Coordinates',
    visualGalleryTitle: 'Real place view',
    visualGallerySubtitle: 'Street View, photos & satellite',
    youAreHere: 'Your location',
    noRouteFound: 'No route found between these points.',
    routeError: 'Unable to compute route. Check your connection or starting point.',
    navOverview: 'Diorama',
    navRoute: 'Route',
    navClinics: 'Nearby',
    navVisual: 'Place view',
    navLayers: 'Layers',
    navInfo: 'About',
    switchToEn: 'EN',
    switchToAr: 'ع',
    infoDisclaimerTitle: 'Live Google Maps data',
    infoDisclaimerBody: 'The exact location of Dr. Adel El-Far Medical Center, place photos, Street View coverage, and directions are loaded directly from Google Maps Platform.',
    photoFromMaps: 'Google Maps photo',
    primaryTargetAddress: 'Al Gawabir, Mit Selsil, Dakahlia Governorate 7852015',
    close: 'Close',
    previousPhoto: 'Previous',
    nextPhoto: 'Next',
    originPrefix: 'From:',
    clinicPinLabel: 'clinics',
    favoriteAdd: 'Save clinic',
    favoriteRemove: 'Remove saved clinic',
    tiltAngleLabel: 'Diorama angle',
    dragToExploreHint: 'Tap “Explore flat map” to pan and zoom freely',
    satelliteCaption: 'High-resolution satellite view of the medical center and surrounding streets',
    consentRevoke: 'Remove location and clear route',
  },
};
