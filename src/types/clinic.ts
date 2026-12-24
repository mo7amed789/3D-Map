export type Lang = 'ar' | 'en';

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

export interface ClinicPlace {
  id: string;
  isPrimary?: boolean;
  displayName: string;
  formattedAddress: string;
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
  distanceFromPatientMeters?: number;
}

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
}

export interface PatientOrigin {
  location: LatLngPoint;
  label: string;
  source: 'geolocation' | 'search' | 'preset';
}
