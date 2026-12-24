import { useCallback, useEffect, useMemo, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { Box, Maximize2, X } from 'lucide-react';
import type {
  ClinicPlace,
  Lang,
  LatLngPoint,
  MapLayerMode,
  PatientOrigin,
  PlaceVisualTab,
  RailSection,
  RouteSummaryInfo,
  TravelModeKey,
} from './types/clinic';
import { COPY } from './utils/i18n';
import { sortClinicsByDistance } from './utils/geo';
import { TopBar } from './components/TopBar';
import { LeftRail } from './components/LeftRail';
import { ClinicMapStage, EXACT_CLINIC_POINT } from './components/ClinicMapStage';
import { RouteInspectorPanel } from './components/RouteInspectorPanel';
import { PlaceVisualModal } from './components/PlaceVisualModal';

const API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) || '';

export default function App() {
  const [lang, setLang] = useState<Lang>('ar');
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const [primaryClinic, setPrimaryClinic] = useState<ClinicPlace | null>(null);
  const [nearbyClinics, setNearbyClinics] = useState<ClinicPlace[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState<string | null>(null);
  const [discoveryRetryNonce, setDiscoveryRetryNonce] = useState(0);

  const [selectedClinicId, setSelectedClinicId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [visualModalState, setVisualModalState] = useState<{
    clinic: ClinicPlace;
    tab: PlaceVisualTab;
  } | null>(null);

  const [patientOrigin, setPatientOrigin] = useState<PatientOrigin | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const [travelMode, setTravelMode] = useState<TravelModeKey>('DRIVING');
  const [routeSummary, setRouteSummary] = useState<RouteSummaryInfo | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [routeClearSignal, setRouteClearSignal] = useState(0);

  // Start in authentic Basalt 3D Tabletop Diorama mode with NO permanent side panel!
  const [isDiorama, setIsDiorama] = useState(true);
  const [mapLayer, setMapLayer] = useState<MapLayerMode>('hybrid');
  const [activeSection, setActiveSection] = useState<RailSection>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [focusTarget, setFocusTarget] = useState<{
    point: LatLngPoint;
    zoom: number;
    nonce: number;
  } | null>(null);

  const t = COPY[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  const clinics = useMemo(() => {
    const combined = primaryClinic ? [primaryClinic, ...nearbyClinics] : [...nearbyClinics];
    return sortClinicsByDistance(combined, patientOrigin?.location ?? null);
  }, [primaryClinic, nearbyClinics, patientOrigin]);

  const selectedClinic = useMemo(() => {
    if (!selectedClinicId) return primaryClinic || clinics[0] || null;
    return clinics.find((c) => c.id === selectedClinicId) || primaryClinic || clinics[0] || null;
  }, [clinics, primaryClinic, selectedClinicId]);

  const handlePrimaryResolved = useCallback((clinic: ClinicPlace) => {
    setPrimaryClinic(clinic);
    setSelectedClinicId((prev) => prev ?? clinic.id);
  }, []);

  const handleSelectClinic = useCallback((clinic: ClinicPlace) => {
    setSelectedClinicId(clinic.id);
    setFocusTarget((prev) => ({
      point: clinic.location,
      zoom: 17,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, []);

  const handleToggleSave = useCallback((id: string) => {
    setSavedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const handleOpenVisualModal = useCallback(
    (clinic: ClinicPlace, tab: PlaceVisualTab = 'streetview') => {
      setVisualModalState({ clinic, tab });
    },
    []
  );

  const handleLocatePatient = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoError('UNSUPPORTED');
      setActiveSection('route');
      setDrawerOpen(true);
      setIsDiorama(false);
      return;
    }

    setLocating(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        setPatientOrigin({
          location: {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          },
          label: t.youAreHere,
          source: 'geolocation',
        });
        setIsDiorama(false);
        setActiveSection('route');
        setDrawerOpen(true);
      },
      (err) => {
        setLocating(false);
        setGeoError(err.message || 'PERMISSION_DENIED');
        setIsDiorama(false);
        setActiveSection('route');
        setDrawerOpen(true);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  }, [t.youAreHere]);

  const handleRequestRouteForClinic = useCallback(
    (clinic: ClinicPlace) => {
      setSelectedClinicId(clinic.id);
      setIsDiorama(false);
      setActiveSection('route');
      setDrawerOpen(true);
      if (patientOrigin) {
        setRouteClearSignal((c) => c + 1);
      } else {
        handleLocatePatient();
      }
    },
    [patientOrigin, handleLocatePatient]
  );

  const handleClearRoute = useCallback(() => {
    setPatientOrigin(null);
    setRouteSummary(null);
    setRouteError(null);
    setGeoError(null);
    setRouteClearSignal((c) => c + 1);
  }, []);

  const handleResetOverview = useCallback(() => {
    setActiveSection('overview');
    setDrawerOpen(false);
    setIsDiorama(true);
    const point = primaryClinic?.location ?? EXACT_CLINIC_POINT;
    if (primaryClinic) {
      setSelectedClinicId(primaryClinic.id);
    }
    setFocusTarget((prev) => ({
      point,
      zoom: 17,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, [primaryClinic]);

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

  return (
    <APIProvider apiKey={API_KEY} language="ar" region="EG">
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#0e0c0a]">
        {quotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        {/* Full-Viewport Dark Honed Basalt Tabletop Stage (NO permanent sidebars!) */}
        <main className="relative flex-1 min-h-0 w-full overflow-hidden">
          <img
            src="/src/assets/images/basalt_studio_desk_1798122973075.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-95 scale-[1.02]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_54%_42%,rgba(255,214,162,0.1)_0%,rgba(14,12,10,0.28)_52%,rgba(8,7,6,0.88)_100%)]"
          />

          {/* Floating Top Pill Header */}
          <div className="absolute inset-x-0 top-0 z-30">
            <TopBar
              t={t}
              lang={lang}
              onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
              travelMode={travelMode}
              onTravelModeChange={setTravelMode}
              onLocateClick={handleLocatePatient}
              locating={locating}
              clinicCount={clinics.length}
              onResetOverview={handleResetOverview}
              onOpenRouteDrawer={() => {
                setActiveSection('clinics');
                setDrawerOpen(true);
              }}
            />
          </div>

          {/* Slim Floating Left Icon Rail (mirrors Basalt floating tool rail) */}
          <div className="pointer-events-none hidden sm:flex absolute start-5 top-1/2 -translate-y-1/2 z-30">
            <LeftRail
              t={t}
              activeSection={activeSection}
              onSelect={handleRailSelect}
              hasRoute={Boolean(routeSummary)}
            />
          </div>

          {/* True 3D Tilted Basalt Stone Diorama Platter + Upright Floating Clinic Card */}
          <ClinicMapStage
            apiKey={API_KEY}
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
            onPrimaryResolved={handlePrimaryResolved}
            onNearbyResolved={setNearbyClinics}
            onNearbyLoading={setNearbyLoading}
            onNearbyError={setNearbyError}
            discoveryRetryNonce={discoveryRetryNonce}
            routeSummary={routeSummary}
            onRouteComputed={setRouteSummary}
            onRouteLoading={setRouteLoading}
            onRouteError={setRouteError}
            routeClearSignal={routeClearSignal}
            focusTarget={focusTarget}
            showPreviewCard={true}
            onClosePreviewCard={() => {}}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
          />

          {/* Signature Bottom Centered White Pill Toggle (matching Basalt "× Close view"!) */}
          <div className="pointer-events-none absolute bottom-5 sm:bottom-7 inset-x-0 z-30 flex flex-col items-center gap-2 px-4">
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsDiorama((prev) => !prev)}
                className="inline-flex h-10 sm:h-11 items-center gap-2 rounded-full bg-white hover:bg-stone-100 text-[#141210] px-5 sm:px-6 text-xs sm:text-sm font-bold shadow-[0_16px_40px_rgba(0,0,0,0.75)] transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
              >
                {isDiorama ? (
                  <>
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span>{t.closeView}</span>
                  </>
                ) : (
                  <>
                    <X className="h-4 w-4" />
                    <span>{t.dioramaView}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveSection('route');
                  setDrawerOpen(true);
                }}
                className="sm:hidden inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1a1714]/90 backdrop-blur-xl border border-white/16 text-white px-4 text-xs font-semibold shadow-xl cursor-pointer whitespace-nowrap"
              >
                <Box className="h-3.5 w-3.5 text-[#e05246]" />
                <span>{t.navRoute}</span>
              </button>
            </div>
          </div>
        </main>

        {/* On-Demand Slide-Over Frosted Drawer (Route, Manual Search, Nearby Clinics, Layers, Info) */}
        {drawerOpen && (
          <div
            className="drawer-backdrop fixed inset-0 z-40 flex justify-end bg-black/48 backdrop-blur-[3px]"
            onClick={() => setDrawerOpen(false)}
          >
            <div
              className="h-full w-full max-w-[390px] shadow-[0_0_80px_rgba(0,0,0,0.85)]"
              onClick={(e) => e.stopPropagation()}
            >
              <RouteInspectorPanel
                apiKey={API_KEY}
                lang={lang}
                t={t}
                activeSection={activeSection}
                selectedClinic={selectedClinic}
                clinics={clinics}
                nearbyLoading={nearbyLoading}
                nearbyError={nearbyError}
                onRetryNearby={() => setDiscoveryRetryNonce((n) => n + 1)}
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
                routeSummary={routeSummary}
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

        {/* Full-Screen Place Visual Modal (Street View 360° + Real Photos + Aerial Satellite) */}
        {visualModalState && (
          <PlaceVisualModal
            clinic={visualModalState.clinic}
            apiKey={API_KEY}
            lang={lang}
            t={t}
            initialTab={visualModalState.tab}
            onClose={() => setVisualModalState(null)}
          />
        )}
      </div>
    </APIProvider>
  );
}
