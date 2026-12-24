/**
 * Public types for the Clinic 3D Map component.
 *
 * The component is data-driven: the host application owns the clinic data
 * (for example the Ehgezly API) and passes it in through props. Nothing in
 * this library hard-codes a specific clinic, city, or patient.
 */

/** Supported UI locales. Arabic renders right-to-left by default. */
export type Lang = 'ar' | 'en';
export type ClinicMapLocale = Lang;

export type MapLayerMode = 'hybrid' | 'roadmap' | 'terrain';

export type TravelModeKey = 'DRIVING' | 'WALKING';

export type PlaceVisualTab = 'streetview' | 'photos' | 'satellite';

export type RailSection = 'overview' | 'route' | 'clinics' | 'visual' | 'layers' | 'info';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface ClinicPhoto {
  url: string;
  attributions?: string[];
  widthPx?: number;
  heightPx?: number;
}

/**
 * One clinic / place shown on the map.
 *
 * `displayName` and `formattedAddress` are the fallback strings. When the
 * host has localized data, fill `localizedName` / `localizedAddress` /
 * `localizedSubtitle` and the component picks the active locale.
 */
export interface ClinicPlace {
  id: string;
  /** Featured places sort first when no patient origin is known. */
  isPrimary?: boolean;
  displayName: string;
  localizedName?: Partial<Record<Lang, string>>;
  /** Short pin label. Falls back to a truncated display name. */
  shortName?: Partial<Record<Lang, string>>;
  /** Specialty / tagline shown under the name on the preview card. */
  subtitle?: string;
  localizedSubtitle?: Partial<Record<Lang, string>>;
  formattedAddress: string;
  localizedAddress?: Partial<Record<Lang, string>>;
  location: LatLngPoint;
  rating?: number;
  userRatingCount?: number;
  openNow?: boolean;
  weekdayDescriptions?: string[];
  phoneNumber?: string;
  googleMapsURI?: string;
  websiteURI?: string;
  types?: string[];
  photos: ClinicPhoto[];
  detailsLoaded?: boolean;
  /** Filled by sortClinicsByDistance; hosts normally leave this unset. */
  distanceFromPatientMeters?: number;
}

/** Alias that reads better for non-clinic hosts. */
export type MapPlace = ClinicPlace;

export interface RouteStepItem {
  instruction: string;
  distanceMeters: number;
  durationMillis: number;
}

export interface RouteSummaryInfo {
  distanceMeters: number;
  durationMillis: number;
  travelMode: TravelModeKey;
  steps: RouteStepItem[];
  originLabel: string;
  destinationName: string;
  /**
   * True when the summary is a straight-line estimate (no-key mode without a
   * Google Maps key) instead of a real road route.
   */
  isEstimate?: boolean;
}

export interface PatientOrigin {
  location: LatLngPoint;
  label: string;
  source: 'geolocation' | 'search' | 'preset';
}

/** A one-tap starting point. Provide `location` to work without an API key. */
export interface QuickStart {
  id: string;
  label: Partial<Record<Lang, string>>;
  location?: LatLngPoint;
  /** Places text query used in live mode when `location` is absent. */
  query?: string;
}

/** 'ehgezly' (default) is the Ehgezly/Ondel identity; others are legacy aliases. */
export type ClinicMapThemeName = 'ehgezly' | 'basalt' | 'navy' | 'light';

export interface ClinicMapTheme {
  name?: ClinicMapThemeName;
  /** Accent colour for pins, primary actions, and the route line. */
  accent?: string;
}

export type ClinicMapErrorCode =
  | 'quota_exceeded'
  | 'route_failed'
  | 'geolocation_denied'
  | 'geolocation_unsupported'
  | 'places_failed';

export interface ClinicMapError {
  code: ClinicMapErrorCode;
  message: string;
  cause?: unknown;
}
