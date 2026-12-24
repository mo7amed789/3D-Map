import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { Box, Eye, EyeOff, Loader2, MapPinOff, Maximize2, RotateCcw, X } from 'lucide-react';
import type {
  ClinicMapError,
  ClinicMapTheme,
  ClinicPlace,
  Lang,
  LatLngPoint,
  MapLayerMode,
  PatientOrigin,
  PlaceVisualTab,
  QuickStart,
  RailSection,
  RouteSummaryInfo,
  TravelModeKey,
} from './types';
import type { Dictionary } from './i18n';
import { placeName, resolveLabels } from './i18n';
import { estimateRoute, normalizePlaces, placesCenter, sortClinicsByDistance } from './geo';
import { TopBar } from './components/TopBar';
import { LeftRail } from './components/LeftRail';
import { ClinicMapStage } from './components/ClinicMapStage';
import { MapUnavailableStage } from './components/MapUnavailableStage';
import { RouteInspectorPanel } from './components/RouteInspectorPanel';
import { PlaceVisualModal } from './components/PlaceVisualModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import './clinic-map.css';

export interface ClinicMapProps {
  /** Clinics from the host app (e.g. the Ehgezly API). Required. */
  places: ClinicPlace[];
  /** Alias for `places` if the host prefers clinic wording. */
  clinics?: ClinicPlace[];
  /** Map centre. Defaults to the featured place, then the places' centre. */
  center?: LatLngPoint;
  /**
   * Google Maps browser key. Omit or pass '' for the no-key state: no
   * map is drawn, but clinic search/list/card and the labelled distance
   * estimate keep working. Never hard-code a key in source: pass it
   * from the host's environment.
   */
  apiKey?: string;
  /** Google Cloud map ID for advanced markers. Optional. */
  mapId?: string;
  /** Region bias for Google services. Default 'EG'. */
  region?: string;
  /** Controlled locale. Omit for internal ar/en toggle. */
  locale?: Lang;
  defaultLocale?: Lang;
  onLocaleChange?: (locale: Lang) => void;
  /** Text direction. Defaults to rtl for Arabic, ltr for English. */
  dir?: 'rtl' | 'ltr';
  theme?: ClinicMapTheme;
  /** Header title. Defaults to the dictionary app name. */
  title?: string;
  /** Header location capsule label. */
  locationLabel?: string;
  /** One-tap starting points shown in the route panel. */
  quickStarts?: QuickStart[];
  /**
   * Show every place on the map. Default false: only the selected (or
   * featured) clinic pin is shown, nothing else.
   */
  showAllPlaces?: boolean;
  defaultShowAllPlaces?: boolean;
  onShowAllPlacesChange?: (showAll: boolean) => void;
  /** Controlled selected place id. */
  selectedPlaceId?: string | null;
  defaultSelectedPlaceId?: string | null;
  onSelectPlace?: (place: ClinicPlace) => void;
  onRouteChange?: (route: RouteSummaryInfo | null) => void;
  onOriginChange?: (origin: PatientOrigin | null) => void;
  onToggleSave?: (placeId: string, saved: boolean) => void;
  onError?: (error: ClinicMapError) => void;
  /** Host is still fetching places: shows a loading overlay. */
  loading?: boolean;
  /** Host fetch error message: shows an error overlay with retry. */
  error?: string | null;
  onRetry?: () => void;
  /** Label overrides merged over the built-in ar/en dictionary. */
  labels?: Partial<Dictionary>;
  className?: string;
  /** Hide the floating header (host provides its own chrome). */
  hideHeader?: boolean;
  /** Optional stage background image URL supplied by the host. */
  backgroundImageUrl?: string;
}

const FALLBACK_CENTER: LatLngPoint = { lat: 31.1679992, lng: 31.7977545 };

/**
 * Clinic 3D Map — diorama clinic map with patient routing.
 *
 * Live mode (apiKey provided): Google satellite diorama, Places search,
 * real Routes, Street View, photos, and aerial imagery.
 * No key: a clean empty state explains the map needs a Google Maps key;
 * clinic search, list, card, and the labelled distance estimate remain.
 */
export function ClinicMap(props: ClinicMapProps) {
  const {
    center,
    apiKey = '',
    mapId,
    region = 'EG',
    locale: controlledLocale,
    defaultLocale = 'ar',
    onLocaleChange,
    dir,
    theme,
    title,
    locationLabel,
    quickStarts = [],
    showAllPlaces: controlledShowAll,
    defaultShowAllPlaces = false,
    onShowAllPlacesChange,
    selectedPlaceId: controlledSelectedId,
    defaultSelectedPlaceId = null,
    onSelectPlace,
    onRouteChange,
    onOriginChange,
    onToggleSave,
    onError,
    loading = false,
    error = null,
    onRetry,
    labels,
    className,
    hideHeader = false,
    backgroundImageUrl,
  } = props;

  const liveMode = apiKey.trim().length > 0;
  const [internalLocale, setInternalLocale] = useState<Lang>(defaultLocale);
  const lang = controlledLocale ?? internalLocale;
  const t = useMemo(() => resolveLabels(lang, labels), [lang, labels]);
  const direction = dir ?? (lang === 'ar' ? 'rtl' : 'ltr');

  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(
    defaultSelectedPlaceId
  );
  const selectedId = controlledSelectedId !== undefined ? controlledSelectedId : internalSelectedId;
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [visualModalState, setVisualModalState] = useState<{
    clinic: ClinicPlace;
    tab: PlaceVisualTab;
  } | null>(null);

  const [patientOrigin, setPatientOriginState] = useState<PatientOrigin | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const [travelMode, setTravelMode] = useState<TravelModeKey>('DRIVING');
  const [routeSummary, setRouteSummaryState] = useState<RouteSummaryInfo | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [routeClearSignal, setRouteClearSignal] = useState(0);

  const [isDiorama, setIsDiorama] = useState(true);
  const [internalShowAll, setInternalShowAll] = useState(defaultShowAllPlaces);
  const showAllPlaces = controlledShowAll ?? internalShowAll;
  const handleToggleShowAll = useCallback(() => {
    const next = !showAllPlaces;
    if (controlledShowAll === undefined) setInternalShowAll(next);
    onShowAllPlacesChange?.(next);
  }, [showAllPlaces, controlledShowAll, onShowAllPlacesChange]);
  const [mapLayer, setMapLayer] = useState<MapLayerMode>('hybrid');
  const [activeSection, setActiveSection] = useState<RailSection>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [focusTarget, setFocusTarget] = useState<{
    point: LatLngPoint;
    zoom: number;
    nonce: number;
  } | null>(null);

  const callbacksRef = useRef({ onRouteChange, onOriginChange, onError });
  useEffect(() => {
    callbacksRef.current = { onRouteChange, onOriginChange, onError };
  });

  const setRouteSummary = useCallback((route: RouteSummaryInfo | null) => {
    setRouteSummaryState(route);
    callbacksRef.current.onRouteChange?.(route);
  }, []);

  const setPatientOrigin = useCallback((origin: PatientOrigin | null) => {
    setPatientOriginState(origin);
    callbacksRef.current.onOriginChange?.(origin);
  }, []);

  const reportError = useCallback((err: ClinicMapError) => {
    callbacksRef.current.onError?.(err);
  }, []);

  // Quota / auth failure surface (live mode only). Listeners are cleaned up
  // and any previous gm_authFailure handler is restored on unmount.
  useEffect(() => {
    if (!liveMode) return;
    const handleQuota = () => {
      setQuotaExceeded(true);
      reportError({ code: 'quota_exceeded', message: 'Google Maps quota exceeded' });
    };
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    const win = window as Window & { gm_authFailure?: () => void };
    const previous = win.gm_authFailure;
    win.gm_authFailure = () => window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuota);
      win.gm_authFailure = previous;
    };
  }, [liveMode, reportError]);

  const places = useMemo(
    () => normalizePlaces(props.places ?? props.clinics ?? []),
    [props.places, props.clinics]
  );
  const clinics = useMemo(
    () => sortClinicsByDistance(places, patientOrigin?.location ?? null),
    [places, patientOrigin]
  );
  const featured = useMemo(
    () => places.find((p) => p.isPrimary) ?? places[0] ?? null,
    [places]
  );
  const selectedClinic = useMemo(() => {
    if (selectedId) {
      const found = clinics.find((c) => c.id === selectedId);
      if (found) return found;
    }
    return featured;
  }, [clinics, featured, selectedId]);
  const mapCenter = center ?? placesCenter(places) ?? FALLBACK_CENTER;

  // No-key route estimate is derived, not stored: no effect setState.
  const estimatedRoute = useMemo<RouteSummaryInfo | null>(() => {
    if (liveMode || !patientOrigin || !selectedClinic) return null;
    return estimateRoute(
      patientOrigin.location,
      selectedClinic,
      travelMode,
      patientOrigin.label,
      placeName(selectedClinic, lang)
    );
  }, [liveMode, patientOrigin, selectedClinic, travelMode, lang]);
  const effectiveRouteSummary = liveMode ? routeSummary : estimatedRoute;

  // Notify the host when the derived estimate changes.
  const lastEstimateRef = useRef<RouteSummaryInfo | null>(null);
  useEffect(() => {
    if (liveMode) return;
    if (lastEstimateRef.current !== estimatedRoute) {
      lastEstimateRef.current = estimatedRoute;
      callbacksRef.current.onRouteChange?.(estimatedRoute);
    }
  }, [liveMode, estimatedRoute]);

  const handleToggleLocale = useCallback(() => {
    const next: Lang = lang === 'ar' ? 'en' : 'ar';
    if (controlledLocale === undefined) setInternalLocale(next);
    onLocaleChange?.(next);
  }, [lang, controlledLocale, onLocaleChange]);

  const handleSelectClinic = useCallback(
    (clinic: ClinicPlace) => {
      if (controlledSelectedId === undefined) setInternalSelectedId(clinic.id);
      onSelectPlace?.(clinic);
      setFocusTarget((prev) => ({
        point: clinic.location,
        zoom: 17,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
    },
    [controlledSelectedId, onSelectPlace]
  );

  const handleToggleSave = useCallback(
    (id: string) => {
      setSavedIds((prev) => {
        const next = { ...prev, [id]: !prev[id] };
        onToggleSave?.(id, Boolean(next[id]));
        return next;
      });
    },
    [onToggleSave]
  );

  const handleOpenVisualModal = useCallback(
    (clinic: ClinicPlace, tab: PlaceVisualTab = 'streetview') => {
      setVisualModalState({ clinic, tab });
    },
    []
  );

  const handleLocatePatient = useCallback(() => {
    const openRoutePanel = () => {
      setActiveSection('route');
      setDrawerOpen(true);
      setIsDiorama(false);
    };
    if (!navigator.geolocation) {
      setGeoError('UNSUPPORTED');
      reportError({ code: 'geolocation_unsupported', message: 'Geolocation unsupported' });
      openRoutePanel();
      return;
    }
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        setPatientOrigin({
          location: { lat: position.coords.latitude, lng: position.coords.longitude },
          label: t.youAreHere,
          source: 'geolocation',
        });
        openRoutePanel();
      },
      (err) => {
        setLocating(false);
        setGeoError(err.message || 'PERMISSION_DENIED');
        reportError({
          code: 'geolocation_denied',
          message: err.message || 'Geolocation denied',
          cause: err,
        });
        openRoutePanel();
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [t.youAreHere, setPatientOrigin, reportError]);

  const handleRequestRouteForClinic = useCallback(
    (clinic: ClinicPlace) => {
      handleSelectClinic(clinic);
      setIsDiorama(false);
      setActiveSection('route');
      setDrawerOpen(true);
      if (patientOrigin) {
        setRouteClearSignal((c) => c + 1);
      } else {
        handleLocatePatient();
      }
    },
    [patientOrigin, handleLocatePatient, handleSelectClinic]
  );

  const handleClearRoute = useCallback(() => {
    setPatientOrigin(null);
    setRouteSummary(null);
    setRouteError(null);
    setGeoError(null);
    setRouteClearSignal((c) => c + 1);
  }, [setPatientOrigin, setRouteSummary]);

  const handleResetOverview = useCallback(() => {
    setActiveSection('overview');
    setDrawerOpen(false);
    setIsDiorama(true);
    if (featured) {
      if (controlledSelectedId === undefined) setInternalSelectedId(featured.id);
      setFocusTarget((prev) => ({
        point: featured.location,
        zoom: 17,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
    }
  }, [featured, controlledSelectedId]);

  const handleRailSelect = useCallback(
    (section: RailSection) => {
      if (section === 'overview') {
        handleResetOverview();
        return;
      }
      if (section === 'visual' && selectedClinic) {
        setActiveSection('visual');
        setVisualModalState({ clinic: selectedClinic, tab: 'streetview' });
        return;
      }
      setActiveSection(section);
      setDrawerOpen(true);
    },
    [handleResetOverview, selectedClinic]
  );

  const handleRouteError = useCallback(
    (message: string | null) => {
      setRouteError(message);
      if (message) {
        reportError({ code: 'route_failed', message });
      }
    },
    [reportError]
  );

  const stage = liveMode ? (
    <ClinicMapStage
      apiKey={apiKey}
      lang={lang}
      t={t}
      clinics={clinics}
      selectedClinic={selectedClinic}
      onSelectClinic={handleSelectClinic}
      onOpenVisualModal={(clinic) => handleOpenVisualModal(clinic, 'streetview')}
      onRequestRouteForClinic={handleRequestRouteForClinic}
      patientOrigin={patientOrigin}
      travelMode={travelMode}
      mapLayer={mapLayer}
      isDiorama={isDiorama}
      center={mapCenter}
      mapId={mapId}
      routeSummary={effectiveRouteSummary}
      onRouteComputed={setRouteSummary}
      onRouteLoading={setRouteLoading}
      onRouteError={handleRouteError}
      routeClearSignal={routeClearSignal}
      focusTarget={focusTarget}
      showPreviewCard
      showAllPlaces={showAllPlaces}
      savedIds={savedIds}
      onToggleSave={handleToggleSave}
    />
  ) : (
    <MapUnavailableStage
      lang={lang}
      t={t}
      clinics={clinics}
      showAllPlaces={showAllPlaces}
      onSelectClinic={handleSelectClinic}
      selectedClinic={selectedClinic}
      routeSummary={effectiveRouteSummary}
      patientOrigin={patientOrigin}
      travelMode={travelMode}
      savedIds={savedIds}
      onToggleSave={handleToggleSave}
      onOpenVisualModal={(clinic) => handleOpenVisualModal(clinic, 'streetview')}
      onRequestRouteForClinic={handleRequestRouteForClinic}
      onBrowseClinics={() => {
        setActiveSection('clinics');
        setDrawerOpen(true);
      }}
    />
  );

  const content = (
    <div
      lang={lang}
      dir={direction}
      data-clinic-theme={theme?.name ?? 'ehgezly'}
      style={
        theme?.accent
          ? ({ '--clinic-accent': theme.accent } as React.CSSProperties)
          : undefined
      }
      className={`clinic-map-root relative flex h-full w-full flex-col overflow-hidden bg-[linear-gradient(160deg,#e8e4f2_0%,#dfe5f2_48%,#cdd6ea_100%)] text-[#16233a] ${className ?? ''}`}
    >
      {quotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 border-b border-[#e8e4f2] bg-[#f4f2fa] px-4 py-2.5 text-center text-xs text-[#16233a] shadow-sm md:text-sm"
        >
          {t.quotaExceeded}
        </div>
      )}

      <main className="relative min-h-0 w-full flex-1 overflow-hidden">
        {backgroundImageUrl && (
          <img
            src={backgroundImageUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full scale-[1.02] object-cover object-center opacity-95"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_54%_38%,rgba(255,255,255,0.55)_0%,rgba(232,228,242,0.18)_52%,rgba(76,63,125,0.16)_100%)]"
        />

        {!hideHeader && (
          <div className="absolute inset-x-0 top-0 z-30">
            <TopBar
              t={t}
              lang={lang}
              onToggleLang={handleToggleLocale}
              travelMode={travelMode}
              onTravelModeChange={setTravelMode}
              onLocateClick={handleLocatePatient}
              locating={locating}
              clinicCount={clinics.length}
              title={title}
              locationLabel={locationLabel}
              noKeyMode={!liveMode}
              onResetOverview={handleResetOverview}
              onOpenRouteDrawer={() => {
                setActiveSection('clinics');
                setDrawerOpen(true);
              }}
            />
          </div>
        )}

        <div className="pointer-events-none absolute start-5 top-1/2 z-30 hidden -translate-y-1/2 sm:flex">
          <LeftRail
            t={t}
            activeSection={activeSection}
            onSelect={handleRailSelect}
            hasRoute={Boolean(effectiveRouteSummary)}
          />
        </div>

        {stage}

        {(loading || error || clinics.length === 0) && (
          <div className="absolute inset-x-0 bottom-24 z-30 flex justify-center px-4">
            <div
              role={error ? 'alert' : 'status'}
              className="pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl border border-[#16233a]/14 bg-[#ffffff]/92 px-4 py-3 text-center shadow-2xl backdrop-blur-2xl"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#4c3f7d]" aria-hidden="true" />
                  <p className="text-sm text-[#33415c]">{t.loadingPlaces}</p>
                </>
              ) : error ? (
                <>
                  <MapPinOff className="h-5 w-5 shrink-0 text-[#b3261e]" aria-hidden="true" />
                  <div className="text-start">
                    <p className="text-sm font-semibold text-[#16233a]">{t.placesError}</p>
                    <p className="text-xs text-[#5b6b82]">{error}</p>
                  </div>
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold text-[#16233a] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.retry}
                    </button>
                  )}
                </>
              ) : (
                <>
                  <MapPinOff className="h-5 w-5 shrink-0 text-[#4c3f7d]" aria-hidden="true" />
                  <div className="text-start">
                    <p className="text-sm font-semibold text-[#16233a]">{t.emptyTitle}</p>
                    <p className="text-xs text-[#5b6b82]">{t.emptyDesc}</p>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-5 z-30 flex flex-col items-center gap-2 px-4 sm:bottom-7">
          <div className="pointer-events-auto flex items-center gap-2">
            {liveMode && (
            <button
              type="button"
              onClick={() => setIsDiorama((prev) => !prev)}
              aria-pressed={!isDiorama}
              className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full bg-[linear-gradient(135deg,#16233a,#4c3f7d)] text-white px-5 text-xs font-bold shadow-[0_16px_40px_rgba(22,35,58,0.35)] transition-all hover:brightness-110 active:scale-[0.98] cursor-pointer sm:px-6 sm:text-sm"
            >
              {isDiorama ? (
                <>
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.closeView}</span>
                </>
              ) : (
                <>
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span>{t.dioramaView}</span>
                </>
              )}
            </button>
            )}
            {clinics.length > 1 && (
              <button
                type="button"
                onClick={handleToggleShowAll}
                aria-pressed={showAllPlaces}
                data-testid="show-all-toggle"
                className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#16233a]/16 bg-[#ffffff]/90 px-4 text-xs font-semibold text-[#16233a] shadow-xl backdrop-blur-xl transition hover:bg-[#e8e4f2] active:scale-[0.98] cursor-pointer sm:text-sm"
              >
                {showAllPlaces ? (
                  <EyeOff className="h-3.5 w-3.5 text-[#4c3f7d]" aria-hidden="true" />
                ) : (
                  <Eye className="h-3.5 w-3.5 text-[#4c3f7d]" aria-hidden="true" />
                )}
                <span>{showAllPlaces ? t.showSelectedOnly : t.showAllPlaces}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setActiveSection('route');
                setDrawerOpen(true);
              }}
              className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#16233a]/16 bg-[#ffffff]/90 px-4 text-xs font-semibold text-[#16233a] shadow-xl backdrop-blur-xl cursor-pointer sm:hidden"
            >
              <Box className="h-3.5 w-3.5 text-[#4c3f7d]" aria-hidden="true" />
              <span>{t.navRoute}</span>
            </button>
          </div>
        </div>
      </main>

      {drawerOpen && (
        <div
          className="drawer-backdrop fixed inset-0 z-40 flex justify-end bg-black/48 backdrop-blur-[3px]"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.navRoute}
            className="h-full w-full max-w-[390px] shadow-[0_0_80px_rgba(22,35,58,0.30)]"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setDrawerOpen(false);
            }}
          >
            <RouteInspectorPanel
              apiKey={apiKey}
              liveMode={liveMode}
              quickStarts={quickStarts}
              lang={lang}
              t={t}
              activeSection={activeSection}
              selectedClinic={selectedClinic}
              clinics={clinics}
              placesLoading={loading}
              placesError={error}
              onRetryPlaces={onRetry}
              onSelectClinic={(clinic) => {
                handleSelectClinic(clinic);
                setDrawerOpen(false);
              }}
              onOpenVisualModal={(clinic, tab) => {
                setDrawerOpen(false);
                handleOpenVisualModal(clinic, tab);
              }}
              patientOrigin={patientOrigin}
              onSetPatientOrigin={(origin) => {
                setPatientOrigin(origin);
                setGeoError(null);
                setIsDiorama(false);
              }}
              onLocateClick={handleLocatePatient}
              locating={locating}
              geoError={geoError}
              travelMode={travelMode}
              onTravelModeChange={setTravelMode}
              routeSummary={effectiveRouteSummary}
              routeLoading={routeLoading}
              routeError={routeError}
              onClearRoute={handleClearRoute}
              mapLayer={mapLayer}
              onMapLayerChange={setMapLayer}
              onCloseMobile={() => setDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {visualModalState && (
        <PlaceVisualModal
          clinic={visualModalState.clinic}
          apiKey={apiKey}
          liveMode={liveMode}
          mapId={mapId}
          lang={lang}
          t={t}
          initialTab={visualModalState.tab}
          onClose={() => setVisualModalState(null)}
        />
      )}
    </div>
  );

  const wrapped = (
    <ErrorBoundary title={t.errorTitle} description={t.errorDesc} reloadLabel={t.reload}>
      {content}
    </ErrorBoundary>
  );

  if (!liveMode) return wrapped;
  return (
    <APIProvider apiKey={apiKey} language={lang} region={region}>
      {wrapped}
    </APIProvider>
  );
}

export default ClinicMap;
