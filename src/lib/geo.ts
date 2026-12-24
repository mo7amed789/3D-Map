import type { ClinicPlace, Lang, LatLngPoint, RouteSummaryInfo } from './types';

/**
 * Formats a distance in meters into concise Arabic or English units.
 */
export function formatDistanceMeters(meters: number, lang: Lang): string {
  if (!Number.isFinite(meters) || meters < 0) {
    return lang === 'ar' ? '0 م' : '0 m';
  }
  if (meters < 1000) {
    const rounded = Math.round(meters / 10) * 10;
    return lang === 'ar' ? `${rounded} م` : `${rounded} m`;
  }
  const km = meters / 1000;
  const formatted = km >= 10 ? Math.round(km).toString() : km.toFixed(1);
  return lang === 'ar' ? `${formatted} كم` : `${formatted} km`;
}

/**
 * Formats a travel duration in milliseconds into readable hours/minutes.
 */
export function formatDurationMillis(millis: number, lang: Lang): string {
  if (!Number.isFinite(millis) || millis <= 0) {
    return lang === 'ar' ? 'أقل من دقيقة' : '< 1 min';
  }
  const totalMinutes = Math.max(1, Math.round(millis / 60000));
  if (totalMinutes < 60) {
    return lang === 'ar' ? `${totalMinutes} دقيقة` : `${totalMinutes} min`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (mins === 0) {
    return lang === 'ar' ? `${hours} ساعة` : `${hours} hr`;
  }
  return lang === 'ar' ? `${hours} س ${mins} د` : `${hours} hr ${mins} min`;
}

/**
 * Computes straight-line Haversine distance in meters between two coordinates.
 */
export function haversineDistanceMeters(a: LatLngPoint, b: LatLngPoint): number {
  const earthRadiusMeters = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * earthRadiusMeters * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Returns a new clinic array annotated and sorted by distance from an origin point.
 * Primary clinic stays first only when no origin is given.
 */
export function sortClinicsByDistance(
  clinics: ClinicPlace[],
  origin: LatLngPoint | null
): ClinicPlace[] {
  if (!origin) {
    return [...clinics].sort((a, b) => {
      if (a.isPrimary && !b.isPrimary) return -1;
      if (!a.isPrimary && b.isPrimary) return 1;
      return 0;
    });
  }

  return clinics
    .map((clinic) => ({
      ...clinic,
      distanceFromPatientMeters: haversineDistanceMeters(origin, clinic.location),
    }))
    .sort((a, b) => (a.distanceFromPatientMeters ?? 0) - (b.distanceFromPatientMeters ?? 0));
}

/**
 * Formats coordinates compactly to 5 decimal places.
 */
export function formatCoordinates(point: LatLngPoint): string {
  return `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`;
}

/**
 * Builds a Google Maps Static API URL for real satellite/hybrid aerial imagery.
 */
export function buildStaticSatelliteUrl(params: {
  location: LatLngPoint;
  apiKey: string;
  zoom?: number;
  width?: number;
  height?: number;
  maptype?: 'hybrid' | 'satellite' | 'roadmap' | 'terrain';
  showMarker?: boolean;
}): string {
  const {
    location,
    apiKey,
    zoom = 17,
    width = 640,
    height = 380,
    maptype = 'hybrid',
    showMarker = true,
  } = params;

  if (!apiKey || !Number.isFinite(location.lat) || !Number.isFinite(location.lng)) {
    return '';
  }

  const query = new URLSearchParams({
    center: `${location.lat},${location.lng}`,
    zoom: String(Math.min(20, Math.max(10, Math.round(zoom)))),
    size: `${Math.min(640, Math.max(100, Math.round(width)))}x${Math.min(640, Math.max(100, Math.round(height)))}`,
    scale: '2',
    maptype,
    key: apiKey,
  });

  if (showMarker) {
    query.set('markers', `color:0xe05246|${location.lat},${location.lng}`);
  }

  return `https://maps.googleapis.com/maps/api/staticmap?${query.toString()}`;
}

/**
 * Builds a Google Street View Static API URL with customizable camera angle.
 */
export function buildStreetViewStaticUrl(params: {
  location: LatLngPoint;
  apiKey: string;
  heading?: number;
  pitch?: number;
  fov?: number;
  width?: number;
  height?: number;
  radius?: number;
}): string {
  const {
    location,
    apiKey,
    heading = 0,
    pitch = 4,
    fov = 85,
    width = 640,
    height = 380,
    radius = 250,
  } = params;

  if (!apiKey || !Number.isFinite(location.lat) || !Number.isFinite(location.lng)) {
    return '';
  }

  const normalizedHeading = ((heading % 360) + 360) % 360;
  const clampedPitch = Math.min(90, Math.max(-90, pitch));
  const clampedFov = Math.min(120, Math.max(20, fov));

  const query = new URLSearchParams({
    size: `${Math.min(640, Math.max(100, Math.round(width)))}x${Math.min(640, Math.max(100, Math.round(height)))}`,
    location: `${location.lat},${location.lng}`,
    heading: String(Math.round(normalizedHeading)),
    pitch: String(Math.round(clampedPitch)),
    fov: String(Math.round(clampedFov)),
    radius: String(Math.round(radius)),
    source: 'outdoor',
    return_error_code: 'true',
    key: apiKey,
  });

  return `https://maps.googleapis.com/maps/api/streetview?${query.toString()}`;
}

/**
 * Detects Google Maps Platform quota exhaustion errors without triggering false
 * positives on ZERO_RESULTS, NOT_FOUND, or ordinary network failures.
 */
export function isQuotaError(err: unknown): boolean {
  if (!err) return false;
  if (typeof err === 'object' && err !== null) {
    const record = err as { status?: unknown; code?: unknown; message?: unknown };
    if (record.status === 429 || record.status === 'RESOURCE_EXHAUSTED' || record.status === 'OVER_QUERY_LIMIT') {
      return true;
    }
    if (record.code === 'RESOURCE_EXHAUSTED' || record.code === 'OVER_QUERY_LIMIT') {
      return true;
    }
  }
  const text = typeof err === 'string' ? err : err instanceof Error ? err.message : String(err);
  if (text.includes('ZERO_RESULTS') || text.includes('NOT_FOUND')) {
    return false;
  }
  return (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('OverQuotaMapError') ||
    text.includes('QuotaExceededError') ||
    /\b429\b/.test(text)
  );
}

/**
 * Extracts a clean Google Maps directions URL for opening navigation externally.
 */
export function buildGoogleMapsDirectionsUrl(
  destination: LatLngPoint,
  origin?: LatLngPoint | null,
  travelMode: 'DRIVING' | 'WALKING' = 'DRIVING'
): string {
  const params = new URLSearchParams({
    api: '1',
    destination: `${destination.lat},${destination.lng}`,
    travelmode: travelMode.toLowerCase(),
  });
  if (origin) {
    params.set('origin', `${origin.lat},${origin.lng}`);
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

/**
 * Formats an endpoint safely into a primitive string key for React effect deduplication.
 */
export function serializeEndpointKey(value: string | LatLngPoint | null | undefined): string {
  if (!value) return '';
  if (typeof value === 'string') return value.trim();
  if (Number.isFinite(value.lat) && Number.isFinite(value.lng)) {
    return `${value.lat.toFixed(6)},${value.lng.toFixed(6)}`;
  }
  return '';
}

/** True when a coordinate pair is finite and inside WGS84 bounds. */
export function isValidLatLng(point: LatLngPoint | null | undefined): point is LatLngPoint {
  return (
    !!point &&
    Number.isFinite(point.lat) &&
    Number.isFinite(point.lng) &&
    point.lat >= -90 &&
    point.lat <= 90 &&
    point.lng >= -180 &&
    point.lng <= 180
  );
}

/**
 * Defensive copy of host places: drops entries without a usable id or
 * coordinates, de-duplicates by id (first wins), and guarantees `photos`.
 */
export function normalizePlaces(places: ClinicPlace[] | null | undefined): ClinicPlace[] {
  if (!places) return [];
  const seen = new Set<string>();
  const result: ClinicPlace[] = [];
  for (const place of places) {
    if (!place || !place.id || seen.has(place.id) || !isValidLatLng(place.location)) continue;
    seen.add(place.id);
    result.push({ ...place, photos: Array.isArray(place.photos) ? place.photos : [] });
  }
  return result;
}

/** Case/diacritic-insensitive clinic search over name, address, and types. */
export function filterClinics(clinics: ClinicPlace[], query: string): ClinicPlace[] {
  const needle = normalizeSearchText(query);
  if (!needle) return clinics;
  return clinics.filter((clinic) => {
    const haystack = normalizeSearchText(
      [
        clinic.displayName,
        clinic.localizedName?.ar ?? '',
        clinic.localizedName?.en ?? '',
        clinic.formattedAddress,
        clinic.localizedAddress?.ar ?? '',
        clinic.localizedAddress?.en ?? '',
        clinic.subtitle ?? '',
        ...(clinic.types ?? []),
      ].join(' ')
    );
    return needle.split(' ').every((word) => haystack.includes(word));
  });
}

export function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[إأآا]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Straight-line route estimate used without a Google Maps key.
 * Road distance is approximated with a detour factor; duration uses a
 * conservative average speed per travel mode. Always flagged isEstimate.
 */
export function estimateRoute(
  origin: LatLngPoint,
  destination: ClinicPlace,
  travelMode: 'DRIVING' | 'WALKING',
  originLabel: string,
  destinationName: string
): RouteSummaryInfo {
  const straight = haversineDistanceMeters(origin, destination.location);
  const detourFactor = travelMode === 'DRIVING' ? 1.32 : 1.18;
  const distanceMeters = Math.round(straight * detourFactor);
  const speedMetersPerMinute = travelMode === 'DRIVING' ? 520 : 78;
  const durationMillis = Math.max(60_000, Math.round((distanceMeters / speedMetersPerMinute) * 60_000));
  return {
    distanceMeters,
    durationMillis,
    travelMode,
    steps: [],
    originLabel,
    destinationName,
    isEstimate: true,
  };
}

/** Centre of a set of places, or null when empty. */
export function placesCenter(places: ClinicPlace[]): LatLngPoint | null {
  const valid = places.filter((p) => isValidLatLng(p.location));
  if (valid.length === 0) return null;
  const featured = valid.find((p) => p.isPrimary);
  if (featured) return featured.location;
  return {
    lat: valid.reduce((s, p) => s + p.location.lat, 0) / valid.length,
    lng: valid.reduce((s, p) => s + p.location.lng, 0) / valid.length,
  };
}

/**
 * Places visible on the map. Default: only the selected (or featured)
 * clinic — nothing else. `showAll` reveals every place.
 */
export function visibleMapPlaces(
  clinics: ClinicPlace[],
  selected: ClinicPlace | null,
  showAll: boolean
): ClinicPlace[] {
  if (showAll) return clinics;
  if (selected) return clinics.filter((c) => c.id === selected.id);
  const featured = clinics.find((c) => c.isPrimary) ?? clinics[0];
  return featured ? [featured] : [];
}
