import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Camera,
  ExternalLink,
  Heart,
  MapPin,
  Navigation,
  Star,
} from 'lucide-react';
import type {
  ClinicPhoto,
  ClinicPlace,
  Lang,
  LatLngPoint,
  MapLayerMode,
  PatientOrigin,
  RouteStepItem,
  RouteSummaryInfo,
  TravelModeKey,
} from '../types/clinic';
import type { Dictionary } from '../utils/i18n';
import {
  buildGoogleMapsDirectionsUrl,
  buildStaticSatelliteUrl,
  buildStreetViewStaticUrl,
  formatDistanceMeters,
  formatDurationMillis,
  haversineDistanceMeters,
  isQuotaError,
  serializeEndpointKey,
} from '../utils/geo';

// Exact pin coordinates & link supplied by the user for Dr. Adel El-Far Medical Center (OB/GYN).
export const EXACT_CLINIC_POINT: LatLngPoint = {
  lat: 31.1679992,
  lng: 31.7977545,
};

export const EXACT_CLINIC_MAPS_URL =
  'https://www.google.com/maps/place/%D9%85%D8%B1%D9%83%D8%B2+%D8%B7%D8%A8%D9%8A+%D8%AF%2F%D8%B9%D8%A7%D8%AF%D9%84+%D8%A7%D9%84%D9%81%D8%A7%D8%B1+%D9%84%D9%84%D9%86%D8%B3%D8%A7+%D9%88%D8%A7%D9%84%D8%AA%D9%88%D9%84%D9%8A%D8%AF%E2%80%AD/@31.1680037,31.797145,78m/data=!3m1!1e3!4m9!1m2!29m1!1b1!3m5!1s0x14f9db26416d5a1d:0x761f14d11311d2f7!8m2!3d31.1679992!4d31.7977545!16s%2Fg%2F11cpj8pycl';

interface PlaceDiscoveryProps {
  lang: Lang;
  onPrimaryResolved: (clinic: ClinicPlace) => void;
  onNearbyResolved: (clinics: ClinicPlace[]) => void;
  onNearbyLoading: (loading: boolean) => void;
  onNearbyError: (error: string | null) => void;
  discoveryRetryNonce: number;
}

function extractPhotos(place: google.maps.places.Place): ClinicPhoto[] {
  const photos = place.photos ?? [];
  const results: ClinicPhoto[] = [];
  for (const photo of photos.slice(0, 8)) {
    try {
      const url = photo.getURI({ maxWidth: 960, maxHeight: 600 });
      if (!url) continue;
      results.push({
        url,
        widthPx: photo.widthPx,
        heightPx: photo.heightPx,
        attributions: photo.authorAttributions?.map((a) => a.displayName ?? '').filter(Boolean),
      });
    } catch {
      // Skip photos that fail to return a URI.
    }
  }
  return results;
}

function toLatLngPoint(loc: google.maps.LatLng | google.maps.LatLngLiteral): LatLngPoint {
  return {
    lat: typeof loc.lat === 'function' ? loc.lat() : loc.lat,
    lng: typeof loc.lng === 'function' ? loc.lng() : loc.lng,
  };
}

/**
 * Resolves live Google Places details for the user's exact clinic
 * ("مركز طبي د/عادل الفار للنسا والتوليد" at 31.1679992, 31.7977545)
 * plus real nearby medical clinics around Mit Selsil / Al Gawabir / El Manzala.
 */
function PlaceDiscoveryController({
  lang,
  onPrimaryResolved,
  onNearbyResolved,
  onNearbyLoading,
  onNearbyError,
  discoveryRetryNonce,
}: PlaceDiscoveryProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');

  const lastKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<boolean>(false);
  const callbacksRef = useRef({
    onPrimaryResolved,
    onNearbyResolved,
    onNearbyLoading,
    onNearbyError,
  });

  useEffect(() => {
    callbacksRef.current = {
      onPrimaryResolved,
      onNearbyResolved,
      onNearbyLoading,
      onNearbyError,
    };
  });

  useEffect(() => {
    if (!placesLib || !map) return;
    const requestKey = `${lang}:${discoveryRetryNonce}`;
    if (lastKeyRef.current === requestKey || inFlightRef.current) return;

    let cancelled = false;
    inFlightRef.current = true;
    callbacksRef.current.onNearbyLoading(true);
    callbacksRef.current.onNearbyError(null);

    async function discover() {
      if (!placesLib || !map) return;
      try {
        // Look up the exact clinic by name right on its Google Maps coordinate.
        const { places: exactMatches } = await placesLib.Place.searchByText({
          textQuery: 'مركز طبي د/عادل الفار للنسا والتوليد',
          locationBias: {
            center: EXACT_CLINIC_POINT,
            radius: 600,
          },
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'location',
            'rating',
            'userRatingCount',
            'regularOpeningHours',
            'internationalPhoneNumber',
            'googleMapsURI',
            'websiteURI',
            'photos',
            'types',
          ],
          language: lang,
          region: 'EG',
          maxResultCount: 3,
        });

        if (cancelled) return;

        // Match strictly to the nearest result within 500m of the supplied link pin.
        const matchedPlace = (exactMatches ?? []).find((p) => {
          if (!p.location) return false;
          return haversineDistanceMeters(EXACT_CLINIC_POINT, toLatLngPoint(p.location)) < 500;
        });

        const primaryClinic: ClinicPlace = {
          id: matchedPlace?.id ?? 'adel-elfar-primary',
          isPrimary: true,
          displayName:
            matchedPlace?.displayName ||
            (lang === 'ar'
              ? 'مركز طبي د/ عادل الفار للنسا والتوليد'
              : 'Dr. Adel El-Far Medical Center (OB/GYN)'),
          formattedAddress:
            matchedPlace?.formattedAddress ||
            (lang === 'ar'
              ? 'الجوابر، مركز ميت سلسيل، محافظة الدقهلية 7852015'
              : 'Al Gawabir, Mit Selsil, Dakahlia Governorate 7852015'),
          location: matchedPlace?.location ? toLatLngPoint(matchedPlace.location) : EXACT_CLINIC_POINT,
          rating: matchedPlace?.rating ?? undefined,
          userRatingCount: matchedPlace?.userRatingCount ?? undefined,
          weekdayDescriptions: matchedPlace?.regularOpeningHours?.weekdayDescriptions ?? undefined,
          phoneNumber: matchedPlace?.internationalPhoneNumber ?? undefined,
          googleMapsURI: matchedPlace?.googleMapsURI || EXACT_CLINIC_MAPS_URL,
          websiteURI: matchedPlace?.websiteURI ?? undefined,
          photos: matchedPlace ? extractPhotos(matchedPlace) : [],
          types: matchedPlace?.types ?? undefined,
          detailsLoaded: true,
        };

        callbacksRef.current.onPrimaryResolved(primaryClinic);

        try {
          map.moveCamera({
            center: primaryClinic.location,
            zoom: 17,
          });
        } catch {
          map.setCenter(primaryClinic.location);
          map.setZoom(17);
        }

        // Fetch real nearby clinics around Dr. Adel El-Far Medical Center.
        const { places: nearbyMatches } = await placesLib.Place.searchByText({
          textQuery:
            lang === 'ar'
              ? 'مركز طبي عيادة مستشفى ميت سلسيل المنزلة'
              : 'medical center clinic hospital Mit Selsil El Manzala',
          locationBias: {
            center: primaryClinic.location,
            radius: 10000,
          },
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'location',
            'rating',
            'userRatingCount',
            'regularOpeningHours',
            'internationalPhoneNumber',
            'googleMapsURI',
            'websiteURI',
            'photos',
            'types',
          ],
          language: lang,
          region: 'EG',
          maxResultCount: 10,
        });

        if (cancelled) return;

        const seenIds: Record<string, boolean> = { [primaryClinic.id]: true };
        const nearbyClinics: ClinicPlace[] = [];

        const medicalTypes = new Set([
          'hospital',
          'doctor',
          'dentist',
          'medical_clinic',
          'health',
          'pharmacy',
          'physiotherapist',
          'medical_lab',
          'drugstore',
        ]);
        const excludedTerms = ['شباب', 'رياضي', 'نادي', 'youth', 'sport', 'club', 'gym'];

        for (const place of nearbyMatches ?? []) {
          if (!place.location || !place.id || seenIds[place.id]) continue;
          const nameLower = (place.displayName || '').toLowerCase();
          if (excludedTerms.some((term) => nameLower.includes(term))) continue;
          const placeTypes = place.types ?? [];
          if (placeTypes.length > 0 && !placeTypes.some((tp) => medicalTypes.has(tp))) {
            continue;
          }
          const candidatePoint = toLatLngPoint(place.location);
          if (haversineDistanceMeters(primaryClinic.location, candidatePoint) > 18000) continue;
          seenIds[place.id] = true;
          nearbyClinics.push({
            id: place.id,
            isPrimary: false,
            displayName: place.displayName || (lang === 'ar' ? 'مركز طبي' : 'Medical Center'),
            formattedAddress: place.formattedAddress || '',
            location: candidatePoint,
            rating: place.rating ?? undefined,
            userRatingCount: place.userRatingCount ?? undefined,
            weekdayDescriptions: place.regularOpeningHours?.weekdayDescriptions ?? undefined,
            phoneNumber: place.internationalPhoneNumber ?? undefined,
            googleMapsURI: place.googleMapsURI ?? undefined,
            websiteURI: place.websiteURI ?? undefined,
            types: place.types ?? undefined,
            photos: extractPhotos(place),
            detailsLoaded: true,
          });
        }

        lastKeyRef.current = requestKey;
        callbacksRef.current.onNearbyResolved(nearbyClinics);
        callbacksRef.current.onNearbyLoading(false);
      } catch (err: unknown) {
        if (cancelled) return;
        lastKeyRef.current = requestKey;
        callbacksRef.current.onNearbyLoading(false);
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        console.error('Place discovery failed:', err);
        callbacksRef.current.onNearbyError(
          err instanceof Error ? err.message : 'Failed to load places.'
        );
      } finally {
        inFlightRef.current = false;
      }
    }

    void discover();

    return () => {
      cancelled = true;
    };
  }, [placesLib, map, lang, discoveryRetryNonce]);

  return null;
}

interface RouteOverlayProps {
  origin: PatientOrigin | null;
  destination: ClinicPlace | null;
  travelMode: TravelModeKey;
  lang: Lang;
  onRouteComputed: (summary: RouteSummaryInfo | null) => void;
  onRouteLoading: (loading: boolean) => void;
  onRouteError: (error: string | null) => void;
  clearSignal: number;
}

type ComputeRoutesPromise = ReturnType<typeof google.maps.routes.Route.computeRoutes>;

function RouteOverlayController({
  origin,
  destination,
  travelMode,
  lang,
  onRouteComputed,
  onRouteLoading,
  onRouteError,
  clearSignal,
}: RouteOverlayProps) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ComputeRoutesPromise } | null>(null);
  const callbacksRef = useRef({
    onRouteComputed,
    onRouteLoading,
    onRouteError,
    origin,
    destination,
  });

  useEffect(() => {
    callbacksRef.current = {
      onRouteComputed,
      onRouteLoading,
      onRouteError,
      origin,
      destination,
    };
  });

  const originKey = serializeEndpointKey(origin?.location);
  const destinationKey = serializeEndpointKey(destination?.location);

  useEffect(() => {
    if (!originKey || !destinationKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      callbacksRef.current.onRouteComputed(null);
      callbacksRef.current.onRouteError(null);
      callbacksRef.current.onRouteLoading(false);
      return;
    }

    if (!routesLib || !map) return;

    const requestKey = `${originKey}->${destinationKey}:${travelMode}:${lang}:${clearSignal}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      callbacksRef.current.onRouteLoading(false);
      return;
    }

    let cancelled = false;
    let activePromise: ComputeRoutesPromise;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const currentOrigin = callbacksRef.current.origin;
      const currentDest = callbacksRef.current.destination;
      if (!currentOrigin || !currentDest) return;

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: currentOrigin.location,
        destination: currentDest.location,
        travelMode,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    callbacksRef.current.onRouteLoading(true);
    callbacksRef.current.onRouteError(null);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        callbacksRef.current.onRouteLoading(false);

        const primaryRoute = routes?.[0];
        if (!primaryRoute) {
          callbacksRef.current.onRouteComputed(null);
          callbacksRef.current.onRouteError('NO_ROUTE');
          return;
        }

        const haloLines = primaryRoute.createPolylines();
        haloLines.forEach((line) => {
          line.setOptions({
            strokeColor: '#0e0c0a',
            strokeOpacity: 0.78,
            strokeWeight: 10,
            zIndex: 10,
          });
          line.setMap(map);
        });

        const coreLines = primaryRoute.createPolylines();
        coreLines.forEach((line) => {
          line.setOptions({
            strokeColor: '#ff6b5e',
            strokeOpacity: 1,
            strokeWeight: 5,
            zIndex: 12,
          });
          line.setMap(map);
        });

        polylinesRef.current = [...haloLines, ...coreLines];

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, {
            top: 90,
            right: 70,
            bottom: 120,
            left: 70,
          });
        }

        const rawSteps = primaryRoute.legs?.[0]?.steps ?? [];
        const steps: RouteStepItem[] = rawSteps
          .slice(0, 14)
          .map((step) => ({
            instruction: (step.instructions ?? '').trim(),
            distanceMeters: step.distanceMeters ?? 0,
            durationMillis:
              'staticDurationMillis' in step && typeof step.staticDurationMillis === 'number'
                ? step.staticDurationMillis
                : 0,
          }))
          .filter((step) => step.instruction.length > 0);

        const currentOrigin = callbacksRef.current.origin;
        const currentDest = callbacksRef.current.destination;

        callbacksRef.current.onRouteComputed({
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationMillis: primaryRoute.durationMillis ?? 0,
          travelMode,
          steps,
          originLabel: currentOrigin?.label ?? '',
          destinationName: currentDest?.displayName ?? '',
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        callbacksRef.current.onRouteLoading(false);
        callbacksRef.current.onRouteComputed(null);
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        console.error('Error computing routes:', err);
        callbacksRef.current.onRouteError(
          err instanceof Error ? err.message : 'ROUTE_ERROR'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destinationKey, travelMode, lang, clearSignal]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function CameraController({
  focusPoint,
  focusZoom,
  focusTrigger,
}: {
  focusPoint: LatLngPoint | null;
  focusZoom: number;
  focusTrigger: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !focusPoint || focusTrigger === 0) return;
    map.panTo(focusPoint);
    map.setZoom(focusZoom);
  }, [map, focusPoint, focusZoom, focusTrigger]);

  return null;
}

interface ClinicMapStageProps {
  apiKey: string;
  lang: Lang;
  t: Dictionary;
  clinics: ClinicPlace[];
  selectedClinic: ClinicPlace | null;
  onSelectClinic: (clinic: ClinicPlace) => void;
  onOpenVisualModal: (clinic: ClinicPlace) => void;
  onRequestRouteForClinic: (clinic: ClinicPlace) => void;
  patientOrigin: PatientOrigin | null;
  travelMode: TravelModeKey;
  mapLayer: MapLayerMode;
  isDiorama: boolean;
  onPrimaryResolved: (clinic: ClinicPlace) => void;
  onNearbyResolved: (clinics: ClinicPlace[]) => void;
  onNearbyLoading: (loading: boolean) => void;
  onNearbyError: (error: string | null) => void;
  discoveryRetryNonce: number;
  routeSummary: RouteSummaryInfo | null;
  onRouteComputed: (summary: RouteSummaryInfo | null) => void;
  onRouteLoading: (loading: boolean) => void;
  onRouteError: (error: string | null) => void;
  routeClearSignal: number;
  focusTarget: { point: LatLngPoint; zoom: number; nonce: number } | null;
  showPreviewCard: boolean;
  onClosePreviewCard: () => void;
  savedIds: Record<string, boolean>;
  onToggleSave: (id: string) => void;
}

export function ClinicMapStage({
  apiKey,
  lang,
  t,
  clinics,
  selectedClinic,
  onSelectClinic,
  onOpenVisualModal,
  onRequestRouteForClinic,
  patientOrigin,
  travelMode,
  mapLayer,
  isDiorama,
  onPrimaryResolved,
  onNearbyResolved,
  onNearbyLoading,
  onNearbyError,
  discoveryRetryNonce,
  routeSummary,
  onRouteComputed,
  onRouteLoading,
  onRouteError,
  routeClearSignal,
  focusTarget,
  showPreviewCard,
  savedIds,
  onToggleSave,
}: ClinicMapStageProps) {
  const [previewImgStage, setPreviewImgStage] = useState<'streetview' | 'satellite' | 'place' | 'fallback'>('streetview');
  const platterRef = useRef<HTMLDivElement | null>(null);

  // Subtle 60fps pointer-driven 3D parallax tilt on desktop (zero React re-renders).
  const handleStageMouseMove = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (!isDiorama || !platterRef.current) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      platterRef.current.style.setProperty('--tilt-x', `${(-ny * 5.5).toFixed(2)}deg`);
      platterRef.current.style.setProperty('--tilt-y', `${(nx * 5.5).toFixed(2)}deg`);
    },
    [isDiorama]
  );

  const handleStageMouseLeave = useCallback(() => {
    if (!platterRef.current) return;
    platterRef.current.style.setProperty('--tilt-x', '0deg');
    platterRef.current.style.setProperty('--tilt-y', '0deg');
  }, []);

  useEffect(() => {
    if (!selectedClinic) return;
    // Prefer real street-level facade or crisp aerial building view on the AR card;
    // all user-uploaded Place Photos stay browsable inside the Place Visual modal.
    setPreviewImgStage('streetview');
  }, [selectedClinic?.id]);

  const getPreviewImageUrl = useCallback(
    (clinic: ClinicPlace): string => {
      if (previewImgStage === 'streetview') {
        return buildStreetViewStaticUrl({
          location: clinic.location,
          apiKey,
          width: 720,
          height: 360,
          radius: 300,
        });
      }
      if (previewImgStage === 'satellite') {
        return buildStaticSatelliteUrl({
          location: clinic.location,
          apiKey,
          zoom: 19,
          width: 720,
          height: 360,
          maptype: 'hybrid',
          showMarker: true,
        });
      }
      if (previewImgStage === 'place' && clinic.photos[0]?.url) {
        return clinic.photos[0].url;
      }
      return '';
    },
    [apiKey, previewImgStage]
  );

  const handlePreviewImgError = useCallback(() => {
    setPreviewImgStage((current) => {
      if (current === 'streetview') return 'satellite';
      if (current === 'satellite') return 'place';
      return 'fallback';
    });
  }, []);

  const previewUrl = selectedClinic ? getPreviewImageUrl(selectedClinic) : '';
  const isSaved = selectedClinic ? Boolean(savedIds[selectedClinic.id]) : false;
  const activeMapTypeId: 'satellite' | MapLayerMode = isDiorama ? 'satellite' : mapLayer;

  return (
    <div
      onMouseMove={handleStageMouseMove}
      onMouseLeave={handleStageMouseLeave}
      className="diorama-perspective-root relative w-full h-full flex items-center justify-center overflow-hidden"
    >
      {/* The 3D Sculpted Basalt Architectural Plinth (tilts like a museum tabletop model, flattens cleanly for navigation!) */}
      <div
        ref={platterRef}
        className={
          isDiorama
            ? 'diorama-platter diorama-bezel w-[86vw] max-w-[820px] h-[38vh] sm:h-[50vh] min-h-[250px] sm:min-h-[360px] max-h-[450px] rounded-[24px] mt-[228px] sm:mt-[190px]'
            : 'diorama-platter-flat w-full h-full sm:w-[96vw] sm:h-[calc(100%-96px)] sm:mt-8 rounded-none sm:rounded-[20px]'
        }
      >
        {/* Grounded Cast Shadow beneath the tilted basalt stone slab */}
        {isDiorama && <div aria-hidden="true" className="diorama-cast-shadow" />}

        {/* Extruded 3D Physical Basalt Stone Walls */}
        {isDiorama && (
          <>
            <div aria-hidden="true" className="diorama-wall-front" />
            <div aria-hidden="true" className="diorama-wall-right" />
            <div aria-hidden="true" className="diorama-wall-left" />
          </>
        )}

        {/* Map Top Face */}
        <div
          className={`relative w-full h-full overflow-hidden bg-[#1a1816] ${
            isDiorama ? 'rounded-[19px]' : 'rounded-none sm:rounded-[20px]'
          }`}
        >
          <div
            className={`w-full h-full ${isDiorama ? 'diorama-map-grade' : 'diorama-map-crisp'}`}
          >
            <GoogleMap
              id="clinic-diorama-map"
              mapId="DEMO_MAP_ID"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              defaultCenter={EXACT_CLINIC_POINT}
              defaultZoom={17}
              defaultTilt={0}
              mapTypeId={activeMapTypeId}
              gestureHandling="greedy"
              disableDefaultUI={true}
              zoomControl={!isDiorama}
              mapTypeControl={false}
              streetViewControl={false}
              fullscreenControl={false}
              className="w-full h-full"
              style={{ width: '100%', height: '100%' }}
            >
            <PlaceDiscoveryController
              lang={lang}
              onPrimaryResolved={onPrimaryResolved}
              onNearbyResolved={onNearbyResolved}
              onNearbyLoading={onNearbyLoading}
              onNearbyError={onNearbyError}
              discoveryRetryNonce={discoveryRetryNonce}
            />

            <RouteOverlayController
              origin={patientOrigin}
              destination={selectedClinic}
              travelMode={travelMode}
              lang={lang}
              onRouteComputed={onRouteComputed}
              onRouteLoading={onRouteLoading}
              onRouteError={onRouteError}
              clearSignal={routeClearSignal}
            />

            <CameraController
              focusPoint={focusTarget?.point ?? null}
              focusZoom={focusTarget?.zoom ?? 17}
              focusTrigger={focusTarget?.nonce ?? 0}
            />

            {/* Patient Location Beacon */}
            {patientOrigin && (
              <AdvancedMarker
                position={patientOrigin.location}
                title={t.youAreHere}
                zIndex={40}
              >
                <div className="flex flex-col items-center">
                  <div className="flex items-center gap-1.5 rounded-full bg-[#0ea5e9] text-white px-2.5 py-1 text-[11px] font-semibold shadow-[0_10px_24px_rgba(14,165,233,0.45)] border border-white/60 whitespace-nowrap">
                    <Navigation className="h-3 w-3" />
                    <span>{t.youAreHere}</span>
                  </div>
                  <div className="h-3 w-0.5 bg-sky-300/90" />
                  <div className="h-3 w-3 rounded-full bg-white ring-4 ring-sky-400/50 shadow-md" />
                </div>
              </AdvancedMarker>
            )}

            {/* Clinic Pins — Basalt Signature Crisp White Active Pin + Frosted Dark Secondary Pins */}
            {clinics.map((clinic) => {
              const isSelected = selectedClinic?.id === clinic.id;
              const shortLabel = clinic.isPrimary
                ? lang === 'ar'
                  ? 'د/ عادل الفار'
                  : 'Dr. Adel El-Far'
                : clinic.displayName.length > 16
                  ? `${clinic.displayName.slice(0, 16)}…`
                  : clinic.displayName;

              return (
                <AdvancedMarker
                  key={clinic.id}
                  position={clinic.location}
                  title={clinic.displayName}
                  zIndex={isSelected ? 50 : clinic.isPrimary ? 35 : 20}
                  onClick={() => onSelectClinic(clinic)}
                >
                  <div
                    className={`flex flex-col items-center cursor-pointer transition-transform duration-200 ${
                      isSelected ? 'scale-105' : 'hover:scale-105'
                    }`}
                  >
                    <div
                      className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold whitespace-nowrap ${
                        isSelected
                          ? 'bg-white text-[#141210] shadow-[0_16px_34px_rgba(0,0,0,0.72)]'
                          : 'bg-[#1a1714]/88 text-[#f4f1ec] backdrop-blur-md border border-white/18 shadow-[0_10px_22px_rgba(0,0,0,0.6)]'
                      }`}
                    >
                      <MapPin
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isSelected ? 'text-[#e05246]' : 'text-[#f4f1ec]/80'
                        }`}
                      />
                      <span>{shortLabel}</span>
                      {typeof clinic.rating === 'number' && (
                        <span
                          className={`tabular-nums text-[11px] font-semibold ${
                            isSelected ? 'text-stone-600' : 'text-amber-300'
                          }`}
                        >
                          ★ {clinic.rating.toFixed(1)}
                        </span>
                      )}
                    </div>
                    <div
                      className={`h-2.5 w-0.5 ${isSelected ? 'bg-white' : 'bg-white/60'}`}
                    />
                    <div className="relative flex items-center justify-center">
                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className="beacon-ring absolute h-6 w-6 rounded-full bg-[#e05246]/55"
                        />
                      )}
                      <div
                        className={`relative h-2.5 w-2.5 rounded-full shadow-md ${
                          isSelected
                            ? 'bg-[#e05246] ring-4 ring-white/95'
                            : 'bg-white/85 ring-2 ring-black/45'
                        }`}
                      />
                    </div>
                  </div>
                </AdvancedMarker>
              );
            })}
            </GoogleMap>
          </div>

          {/* Warm Studio Specular Rim & Architectural Vignette over the map top face */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-amber-100/18 shadow-[inset_0_0_68px_rgba(0,0,0,0.52)]"
          />
        </div>
      </div>

      {/* Upright Razor-Sharp Floating Basalt AR Card (hovering above the 3D architectural plinth) */}
      {selectedClinic && showPreviewCard && isDiorama && (
        <div
          data-testid="clinic-preview-card"
          className="pointer-events-none absolute inset-x-0 top-[76px] sm:top-[92px] z-20 flex flex-col items-center px-4"
        >
          <div className="ar-card-float pointer-events-auto w-full max-w-[336px] sm:max-w-[362px] rounded-[24px] bg-[#181512]/84 backdrop-blur-2xl border border-amber-100/16 shadow-[0_36px_90px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,244,228,0.18)] overflow-hidden">
            {/* Hero Real Street View / Aerial Building Frame */}
            <div className="relative h-28 sm:h-[138px] w-full bg-[#24201c] overflow-hidden">
              {previewUrl && previewImgStage !== 'fallback' ? (
                <img
                  src={previewUrl}
                  alt={selectedClinic.displayName}
                  referrerPolicy="no-referrer"
                  onError={handlePreviewImgError}
                  className="h-full w-full object-cover object-center transition-transform duration-500 hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#2a2520] to-[#141210] text-[#b7afa6] gap-1.5">
                  <Camera className="h-6 w-6 text-[#e05246]" />
                  <span className="text-xs font-medium">{t.seeThePlace}</span>
                </div>
              )}

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#181512] via-[#181512]/20 to-black/15"
              />

              {/* Circular Heart Save Toggle (Basalt card signature detail) */}
              <button
                type="button"
                onClick={() => onToggleSave(selectedClinic.id)}
                aria-label={isSaved ? t.favoriteRemove : t.favoriteAdd}
                className="absolute top-3 end-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 hover:bg-black/75 backdrop-blur-md border border-white/15 text-white transition-colors cursor-pointer"
              >
                <Heart
                  className={`h-4 w-4 ${isSaved ? 'fill-[#e05246] text-[#e05246]' : 'text-white'}`}
                />
              </button>

              <span className="absolute bottom-2.5 start-3.5 text-[11px] font-medium text-white/90 drop-shadow-sm">
                {previewImgStage === 'streetview'
                  ? t.streetViewTab
                  : previewImgStage === 'satellite'
                    ? t.satelliteTab
                    : t.photoFromMaps}
              </span>
            </div>

            {/* Clean Typographic Metadata + Crisp Actions */}
            <div className="px-4 pt-3 pb-3.5 space-y-2.5">
              <div className="space-y-0.5">
                <div className="flex items-start justify-between gap-2">
                  <h1 className="font-display text-base sm:text-[17px] font-bold leading-snug text-white">
                    {selectedClinic.displayName}
                  </h1>
                  {typeof selectedClinic.rating === 'number' && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 tabular-nums shrink-0 pt-0.5">
                      <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                      {selectedClinic.rating.toFixed(1)}
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#aba399] truncate">
                  {selectedClinic.isPrimary
                    ? t.primaryClinicSpecialty
                    : selectedClinic.formattedAddress}
                </p>

                {routeSummary && routeSummary.destinationName === selectedClinic.displayName && (
                  <div className="flex items-center gap-2 pt-0.5 text-xs font-medium text-white tabular-nums">
                    <span className="font-mono text-[#ff7b70]">
                      {formatDistanceMeters(routeSummary.distanceMeters, lang)}
                    </span>
                    <span aria-hidden="true" className="text-white/30">·</span>
                    <span className="font-mono">
                      {formatDurationMillis(routeSummary.durationMillis, lang)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => onOpenVisualModal(selectedClinic)}
                  className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-white hover:bg-stone-100 text-[#141210] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap px-3"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>{t.seeThePlace}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onRequestRouteForClinic(selectedClinic)}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#e05246] hover:bg-[#ec6155] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap px-3.5"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  <span>{t.drawRoute}</span>
                </button>

                <a
                  href={
                    selectedClinic.googleMapsURI ||
                    buildGoogleMapsDirectionsUrl(
                      selectedClinic.location,
                      patientOrigin?.location,
                      travelMode
                    )
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t.openGoogleMaps}
                  title={t.openGoogleMaps}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/18 text-white transition-colors shrink-0"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Delicate luminous anchor stem linking floating AR card down to the 3D slab */}
          <div
            aria-hidden="true"
            className="hidden sm:flex flex-col items-center -mt-px pointer-events-none"
          >
            <div className="h-8 w-px bg-gradient-to-b from-white/55 to-transparent" />
            <div className="h-2 w-2 rounded-full bg-white/85 shadow-[0_0_14px_rgba(255,255,255,0.8)]" />
          </div>
        </div>
      )}

      {/* Compact Floating Info Chip when in Flat Navigation Mode */}
      {selectedClinic && !isDiorama && (
        <div
          data-testid="clinic-flat-card"
          className="absolute bottom-[70px] start-3 end-3 sm:start-auto sm:end-5 sm:w-[320px] z-20 flex items-center gap-3 rounded-2xl bg-[#181512]/90 backdrop-blur-2xl border border-white/14 p-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.75)]"
        >
          <div className="h-14 w-16 shrink-0 rounded-xl overflow-hidden bg-[#24201c]">
            {previewUrl && previewImgStage !== 'fallback' ? (
              <img
                src={previewUrl}
                alt={selectedClinic.displayName}
                referrerPolicy="no-referrer"
                onError={handlePreviewImgError}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Camera className="h-4 w-4 text-[#e05246]" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <h2 className="font-display text-xs font-bold text-white truncate">
              {selectedClinic.displayName}
            </h2>
            {routeSummary && routeSummary.destinationName === selectedClinic.displayName ? (
              <p className="font-mono text-[11px] text-[#ff7b70] tabular-nums">
                {formatDistanceMeters(routeSummary.distanceMeters, lang)} ·{' '}
                {formatDurationMillis(routeSummary.durationMillis, lang)}
              </p>
            ) : (
              <p className="text-[11px] text-[#a8a096] truncate">
                {selectedClinic.formattedAddress}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenVisualModal(selectedClinic)}
            aria-label={t.seeThePlace}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#141210] hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <Camera className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
