import type { Lang } from './types';

export interface Dictionary {
  appName: string;
  featuredClinicName: string;
  featuredClinicSubtitle: string;
  featuredClinicBadge: string;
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
  quickStartNear: string;
  quickStartFar: string;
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
  featuredClinicAddress: string;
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
  noKeyBadge: string;
  noKeyNotice: string;
  mapUnavailableTitle: string;
  mapUnavailableDesc: string;
  browseClinics: string;
  showAllPlaces: string;
  showSelectedOnly: string;
  estimatedRoute: string;
  emptyTitle: string;
  emptyDesc: string;
  loadingPlaces: string;
  placesError: string;
  searchClinicsPlaceholder: string;
  searchClinicsLabel: string;
  noSearchResults: string;
  quotaExceeded: string;
  mapTools: string;
  closePanel: string;
  originSearchNoKeyNote: string;
  openNow: string;
  closedNow: string;
  errorTitle: string;
  errorDesc: string;
  reload: string;
  clinicCount: string;
}

export const COPY: Record<Lang, Dictionary> = {
  ar: {
    appName: 'خريطة العيادات',
    featuredClinicName: 'العيادة المميزة',
    featuredClinicSubtitle: 'عيادة مميزة',
    featuredClinicBadge: 'العيادة الرئيسية',
    locationCapsule: 'كل العيادات',
    locateMe: 'تحديد موقعي ورسم الطريق',
    locating: 'جاري تحديد موقعك...',
    locationPermissionNote: 'نطلب إذن الوصول إلى موقعك فقط عند الضغط لرسم الطريق على الخريطة. يمكنك إلغاؤه في أي وقت.',
    locationDeniedTitle: 'لم يتم السماح بالوصول إلى الموقع',
    locationDeniedHint: 'اكتب نقطة البداية يدوياً أو اختر نقطة سريعة لرسم الطريق إلى العيادة.',
    clearLocation: 'مسح موقعي',
    drawRoute: 'ارسم الطريق',
    recalculateRoute: 'تحديث المسار',
    calculatingRoute: 'جاري حساب أقصر طريق...',
    distance: 'المسافة',
    duration: 'الوقت المتوقع',
    driving: 'بالسيارة',
    walking: 'مشياً',
    stepsTitle: 'خطوات الوصول',
    manualStartPlaceholder: 'ابحث عن نقطة البداية...',
    manualStartLabel: 'نقطة بداية يدوية',
    quickStartsLabel: 'نقاط انطلاق سريعة',
    quickStartNear: 'نقطة قريبة',
    quickStartFar: 'نقطة بعيدة',
    seeThePlace: 'عرض شكل المكان',
    openGoogleMaps: 'خرائط جوجل',
    callClinic: 'اتصال بالعيادة',
    streetViewTab: 'جولة الشارع',
    photosTab: 'صور المكان',
    satelliteTab: 'قمر صناعي',
    streetViewUnavailableTitle: 'لا تتوفر جولة شوارع مباشرة عند هذه النقطة بالضبط',
    streetViewUnavailableDesc: 'يمكنك معاينة شكل المركز الطبي والشوارع المحيطة عبر صورة القمر الصناعي عالية الدقة أو صور المكان المرفقة.',
    streetViewLoading: 'جاري البحث عن أقرب صورة Street View...',
    photosEmptyTitle: 'لا توجد صور إضافية حالياً',
    photosEmptyDesc: 'شاهد المبنى والشارع المحيط عبر تبويب القمر الصناعي أو افتح الموقع في خرائط جوجل.',
    closeView: 'فتح الخريطة المسطحة',
    dioramaView: 'العودة للمجسم',
    flatView: 'خريطة مسطحة',
    layerHybrid: 'قمر صناعي + طرق',
    layerRoadmap: 'خريطة طرق',
    layerTerrain: 'تضاريس',
    nearbyClinicsTitle: 'مراكز طبية قريبة',
    nearbyClinicsLoading: 'جاري تحميل العيادات...',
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
    navInfo: 'عن العيادة',
    switchToEn: 'EN',
    switchToAr: 'ع',
    infoDisclaimerTitle: 'بيانات حقيقية من خرائط جوجل',
    infoDisclaimerBody: 'تأتي بيانات العيادات من التطبيق المضيف، وتُعرض الخريطة والصور وStreet View والمسارات عبر Google Maps Platform عند توفر مفتاح.',
    photoFromMaps: 'صورة من خرائط جوجل',
    featuredClinicAddress: '',
    close: 'إغلاق',
    previousPhoto: 'السابقة',
    nextPhoto: 'التالية',
    originPrefix: 'الانطلاق من:',
    clinicPinLabel: 'عيادات',
    favoriteAdd: 'حفظ العيادة',
    favoriteRemove: 'إزالة من المحفوظات',
    tiltAngleLabel: 'زاوية المجسم',
    dragToExploreHint: 'اضغط على «فتح الخريطة المسطحة» للتكبير والسحب بحرية',
    satelliteCaption: 'لقطة قمر صناعي لموقع العيادة والشوارع المؤدية إليها',
    consentRevoke: 'إزالة الموقع ومسح المسار',
    noKeyBadge: 'بدون مفتاح خرائط',
    noKeyNotice: 'الخريطة الحية والطريق الحقيقي يحتاجان مفتاح Google Maps. البحث والقائمة والمسافة التقديرية متاحة بدون مفتاح.',
    mapUnavailableTitle: 'الخريطة تحتاج مفتاح Google Maps',
    mapUnavailableDesc: 'أضف مفتاح Google Maps لعرض الخريطة الحية والطريق الحقيقي. حتى ذلك الحين يمكنك تصفح العيادات والبحث فيها ورؤية مسافة تقديرية.',
    browseClinics: 'تصفح العيادات',
    showAllPlaces: 'إظهار الكل',
    showSelectedOnly: 'العيادة فقط',
    estimatedRoute: 'مسافة تقديرية بخط مستقيم',
    emptyTitle: 'لا توجد عيادات لعرضها',
    emptyDesc: 'لم يمرّر التطبيق المضيف أي عيادة بعد، أو لا توجد إحداثيات صالحة.',
    loadingPlaces: 'جاري تحميل العيادات...',
    placesError: 'تعذّر تحميل العيادات.',
    searchClinicsPlaceholder: 'ابحث باسم العيادة أو العنوان...',
    searchClinicsLabel: 'بحث في العيادات',
    noSearchResults: 'لا توجد عيادة مطابقة لبحثك.',
    quotaExceeded: 'تم بلوغ حد استخدام Google Maps. تواصل مع مالك التطبيق لتحديث الحساب.',
    mapTools: 'أدوات الخريطة',
    closePanel: 'إغلاق اللوحة',
    originSearchNoKeyNote: 'البحث عن العناوين يحتاج مفتاح Google Maps. استخدم موقعك أو النقاط السريعة.',
    openNow: 'مفتوح الآن',
    closedNow: 'مغلق الآن',
    errorTitle: 'تعذّر عرض الخريطة مؤقتاً',
    errorDesc: 'حدث خطأ غير متوقع أثناء تحميل الخريطة.',
    reload: 'إعادة التحميل',
    clinicCount: 'عيادة',
  },
  en: {
    appName: 'Clinic Map',
    featuredClinicName: 'Featured clinic',
    featuredClinicSubtitle: 'Featured clinic',
    featuredClinicBadge: 'Primary clinic',
    locationCapsule: 'All clinics',
    locateMe: 'Locate me & route',
    locating: 'Locating...',
    locationPermissionNote: 'Location access is only requested when you tap to draw your route. You can clear it anytime.',
    locationDeniedTitle: 'Location access was declined',
    locationDeniedHint: 'Search for your starting address or pick a quick start below to draw your route.',
    clearLocation: 'Clear location',
    drawRoute: 'Draw route',
    recalculateRoute: 'Update route',
    calculatingRoute: 'Computing best route...',
    distance: 'Distance',
    duration: 'ETA',
    driving: 'Driving',
    walking: 'Walking',
    stepsTitle: 'Directions',
    manualStartPlaceholder: 'Search for a starting point...',
    manualStartLabel: 'Manual starting point',
    quickStartsLabel: 'Quick starts',
    quickStartNear: 'Nearby point',
    quickStartFar: 'Far point',
    seeThePlace: 'See the place',
    openGoogleMaps: 'Google Maps',
    callClinic: 'Call clinic',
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
    nearbyClinicsLoading: 'Loading clinics...',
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
    infoDisclaimerBody: 'Clinic data comes from the host application. Maps, photos, Street View, and directions load from Google Maps Platform when a key is provided.',
    photoFromMaps: 'Google Maps photo',
    featuredClinicAddress: '',
    close: 'Close',
    previousPhoto: 'Previous',
    nextPhoto: 'Next',
    originPrefix: 'From:',
    clinicPinLabel: 'clinics',
    favoriteAdd: 'Save clinic',
    favoriteRemove: 'Remove saved clinic',
    tiltAngleLabel: 'Diorama angle',
    dragToExploreHint: 'Tap “Explore flat map” to pan and zoom freely',
    satelliteCaption: 'Satellite view of the clinic and surrounding streets',
    consentRevoke: 'Remove location and clear route',
    noKeyBadge: 'No maps key',
    noKeyNotice: 'The live map and real routing need a Google Maps key. Search, the clinic list, and the distance estimate work without one.',
    mapUnavailableTitle: 'The map needs a Google Maps key',
    mapUnavailableDesc: 'Add a Google Maps key to show the live map and real routing. Until then you can browse and search clinics and see an estimated distance.',
    browseClinics: 'Browse clinics',
    showAllPlaces: 'Show all',
    showSelectedOnly: 'Clinic only',
    estimatedRoute: 'Straight-line estimate',
    emptyTitle: 'No clinics to show',
    emptyDesc: 'The host application has not passed any clinic yet, or none has valid coordinates.',
    loadingPlaces: 'Loading clinics...',
    placesError: 'Unable to load clinics.',
    searchClinicsPlaceholder: 'Search by clinic name or address...',
    searchClinicsLabel: 'Search clinics',
    noSearchResults: 'No clinic matches your search.',
    quotaExceeded: 'Google Maps quota reached. Contact the app owner to update the account.',
    mapTools: 'Map tools',
    closePanel: 'Close panel',
    originSearchNoKeyNote: 'Address search needs a Google Maps key. Use your location or a quick start.',
    openNow: 'Open now',
    closedNow: 'Closed now',
    errorTitle: 'The map could not be displayed',
    errorDesc: 'An unexpected error occurred while loading the map.',
    reload: 'Reload',
    clinicCount: 'clinics',
  },
};

/** Localized display name for a place, with fallback to `displayName`. */
export function placeName(
  place: { displayName: string; localizedName?: Partial<Record<Lang, string>> },
  lang: Lang
): string {
  return place.localizedName?.[lang] || place.displayName;
}

export function placeAddress(
  place: { formattedAddress: string; localizedAddress?: Partial<Record<Lang, string>> },
  lang: Lang
): string {
  return place.localizedAddress?.[lang] || place.formattedAddress;
}

export function placeSubtitle(
  place: { subtitle?: string; localizedSubtitle?: Partial<Record<Lang, string>> },
  lang: Lang
): string {
  return place.localizedSubtitle?.[lang] || place.subtitle || '';
}

export function placeShortName(
  place: {
    displayName: string;
    localizedName?: Partial<Record<Lang, string>>;
    shortName?: Partial<Record<Lang, string>>;
  },
  lang: Lang
): string {
  const short = place.shortName?.[lang];
  if (short) return short;
  const name = placeName(place, lang);
  return name.length > 18 ? `${name.slice(0, 18)}…` : name;
}

/** Merge host label overrides over the built-in dictionary. */
export function resolveLabels(lang: Lang, overrides?: Partial<Dictionary>): Dictionary {
  return overrides ? { ...COPY[lang], ...overrides } : COPY[lang];
}
