import { useCallback, useEffect, useRef } from 'react';
import {
  AdvancedMarker,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { MapPin, Navigation } from 'lucide-react';
import type {
  ClinicPlace,
  Lang,
  LatLngPoint,
  MapLayerMode,
  PatientOrigin,
  RouteStepItem,
  RouteSummaryInfo,
  TravelModeKey,
} from '../types';
import type { Dictionary } from '../i18n';
import { isQuotaError, serializeEndpointKey, visibleMapPlaces } from '../geo';
import { placeName, placeShortName } from '../i18n';
import { PlacePreviewCard } from './PlacePreviewCard';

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
            strokeColor: '#e8e4f2',
            strokeOpacity: 0.78,
            strokeWeight: 10,
            zIndex: 10,
          });
          line.setMap(map);
        });

        const coreLines = primaryRoute.createPolylines();
        coreLines.forEach((line) => {
          line.setOptions({
            strokeColor: '#4c3f7d',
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
          destinationName: currentDest ? placeName(currentDest, lang) : '',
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
  center: LatLngPoint;
  mapId?: string;
  routeSummary: RouteSummaryInfo | null;
  onRouteComputed: (summary: RouteSummaryInfo | null) => void;
  onRouteLoading: (loading: boolean) => void;
  onRouteError: (error: string | null) => void;
  routeClearSignal: number;
  focusTarget: { point: LatLngPoint; zoom: number; nonce: number } | null;
  showPreviewCard: boolean;
  /** False (default): only the selected clinic pin. True: every place. */
  showAllPlaces: boolean;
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
  center,
  mapId,
  routeSummary,
  onRouteComputed,
  onRouteLoading,
  onRouteError,
  routeClearSignal,
  focusTarget,
  showPreviewCard,
  showAllPlaces,
  savedIds,
  onToggleSave,
}: ClinicMapStageProps) {
  const platterRef = useRef<HTMLDivElement | null>(null);

  // Pointer-driven 3D parallax tilt (no React re-renders, reduced-motion safe).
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
    platterRef.current?.style.setProperty('--tilt-x', '0deg');
    platterRef.current?.style.setProperty('--tilt-y', '0deg');
  }, []);

  const activeMapTypeId: 'satellite' | MapLayerMode = isDiorama ? 'satellite' : mapLayer;

  return (
    <div
      onMouseMove={handleStageMouseMove}
      onMouseLeave={handleStageMouseLeave}
      className="diorama-perspective-root relative w-full h-full flex items-center justify-center overflow-hidden"
    >
      {/* The 3D Sculpted Ehgezly Architectural Plinth (tilts like a museum tabletop model, flattens cleanly for navigation!) */}
      <div
        ref={platterRef}
        className={
          isDiorama
            ? 'diorama-platter diorama-bezel mt-[238px] h-[40vh] min-h-[260px] w-[88vw] max-w-[820px] rounded-[24px] sm:mt-[196px] sm:h-[50vh] sm:min-h-[360px] sm:max-h-[450px]'
            : 'diorama-platter-flat w-full h-full sm:w-[96vw] sm:h-[calc(100%-96px)] sm:mt-8 rounded-none sm:rounded-[20px]'
        }
      >
        {/* Grounded Cast Shadow beneath the tilted ehgezly stone slab */}
        {isDiorama && <div aria-hidden="true" className="diorama-cast-shadow" />}

        {/* Extruded 3D Physical Ehgezly Stone Walls */}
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
              mapId={mapId}
              defaultCenter={center}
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
                  <div className="flex items-center gap-1.5 rounded-full bg-[#4c3f7d] text-white px-2.5 py-1 text-[11px] font-semibold shadow-[0_10px_24px_rgba(76,63,125,0.45)] border border-[#16233a]/60 whitespace-nowrap">
                    <Navigation className="h-3 w-3" />
                    <span>{t.youAreHere}</span>
                  </div>
                  <div className="h-3 w-0.5 bg-[#4c3f7d]/70" />
                  <div className="h-3 w-3 rounded-full bg-white ring-4 ring-[#4c3f7d]/40 shadow-md" />
                </div>
              </AdvancedMarker>
            )}

            {/* Clinic Pins — Ehgezly Signature Crisp White Active Pin + Frosted Dark Secondary Pins */}
            {visibleMapPlaces(clinics, selectedClinic, showAllPlaces).map((clinic) => {
              const isSelected = selectedClinic?.id === clinic.id;
              const shortLabel = placeShortName(clinic, lang);

              return (
                <AdvancedMarker
                  key={clinic.id}
                  position={clinic.location}
                  title={placeName(clinic, lang)}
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
                          ? 'bg-[#16233a] text-white shadow-[0_16px_34px_rgba(22,35,58,0.45)]'
                          : 'bg-[#ffffff]/88 text-[#16233a] backdrop-blur-md border border-[#16233a]/18 shadow-[0_10px_22px_rgba(22,35,58,0.20)]'
                      }`}
                    >
                      <MapPin
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isSelected ? 'text-white' : 'text-[#4c3f7d]'
                        }`}
                      />
                      <span>{shortLabel}</span>
                      {typeof clinic.rating === 'number' && (
                        <span
                          className={`tabular-nums text-[11px] font-semibold ${
                            isSelected ? 'text-[#e8e4f2]' : 'text-[#4c3f7d]'
                          }`}
                        >
                          ★ {clinic.rating.toFixed(1)}
                        </span>
                      )}
                    </div>
                    <div
                      className={`h-2.5 w-0.5 ${isSelected ? 'bg-white' : 'bg-[#16233a]/60'}`}
                    />
                    <div className="relative flex items-center justify-center">
                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className="beacon-ring absolute h-6 w-6 rounded-full bg-[#4c3f7d]/55"
                        />
                      )}
                      <div
                        className={`relative h-2.5 w-2.5 rounded-full shadow-md ${
                          isSelected
                            ? 'bg-[#4c3f7d] ring-4 ring-[#16233a]/95'
                            : 'bg-[#16233a]/85 ring-2 ring-black/45'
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
            className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/25 shadow-[inset_0_0_68px_rgba(0,0,0,0.52)]"
          />
        </div>
      </div>

      {selectedClinic && showPreviewCard && isDiorama && (
        <PlacePreviewCard
          key={selectedClinic.id}
          clinic={selectedClinic}
          lang={lang}
          t={t}
          apiKey={apiKey}
          routeSummary={routeSummary}
          patientOrigin={patientOrigin}
          travelMode={travelMode}
          saved={Boolean(savedIds[selectedClinic.id])}
          onToggleSave={onToggleSave}
          onOpenVisual={onOpenVisualModal}
          onRequestRoute={onRequestRouteForClinic}
          variant="diorama"
        />
      )}
      {selectedClinic && !isDiorama && (
        <PlacePreviewCard
          key={selectedClinic.id}
          clinic={selectedClinic}
          lang={lang}
          t={t}
          apiKey={apiKey}
          routeSummary={routeSummary}
          patientOrigin={patientOrigin}
          travelMode={travelMode}
          saved={Boolean(savedIds[selectedClinic.id])}
          onToggleSave={onToggleSave}
          onOpenVisual={onOpenVisualModal}
          onRequestRoute={onRequestRouteForClinic}
          variant="flat"
        />
      )}
    </div>
  );
}
