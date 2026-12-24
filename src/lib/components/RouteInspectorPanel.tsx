import { useCallback, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Layers,
  MapPin,
  Navigation,
  Phone,
  RotateCcw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ClinicPlace,
  Lang,
  MapLayerMode,
  PatientOrigin,
  PlaceVisualTab,
  QuickStart,
  RailSection,
  RouteSummaryInfo,
  TravelModeKey,
} from '../types';
import type { Dictionary } from '../i18n';
import { placeAddress, placeName } from '../i18n';
import {
  buildGoogleMapsDirectionsUrl,
  buildStaticSatelliteUrl,
  buildStreetViewStaticUrl,
  formatCoordinates,
  formatDistanceMeters,
  filterClinics,
  formatDurationMillis,
  isQuotaError,
} from '../geo';
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';

interface RouteInspectorPanelProps {
  apiKey: string;
  lang: Lang;
  t: Dictionary;
  activeSection: RailSection;
  selectedClinic: ClinicPlace | null;
  clinics: ClinicPlace[];
  placesLoading: boolean;
  placesError: string | null;
  onRetryPlaces?: () => void;
  liveMode: boolean;
  quickStarts: QuickStart[];
  onSelectClinic: (clinic: ClinicPlace) => void;
  onOpenVisualModal: (clinic: ClinicPlace, tab?: PlaceVisualTab) => void;
  patientOrigin: PatientOrigin | null;
  onSetPatientOrigin: (origin: PatientOrigin | null) => void;
  onLocateClick: () => void;
  locating: boolean;
  geoError: string | null;
  travelMode: TravelModeKey;
  onTravelModeChange: (mode: TravelModeKey) => void;
  routeSummary: RouteSummaryInfo | null;
  routeLoading: boolean;
  routeError: string | null;
  onClearRoute: () => void;
  mapLayer: MapLayerMode;
  onMapLayerChange: (layer: MapLayerMode) => void;
  onCloseMobile?: () => void;
}

export function RouteInspectorPanel({
  apiKey,
  lang,
  t,
  activeSection,
  selectedClinic,
  clinics,
  placesLoading,
  placesError,
  onRetryPlaces,
  liveMode,
  quickStarts,
  onSelectClinic,
  onOpenVisualModal,
  patientOrigin,
  onSetPatientOrigin,
  onLocateClick,
  locating,
  geoError,
  travelMode,
  onTravelModeChange,
  routeSummary,
  routeLoading,
  routeError,
  onClearRoute,
  mapLayer,
  onMapLayerChange,
  onCloseMobile,
}: RouteInspectorPanelProps) {
  const placesLib = useMapsLibrary('places');
  const [searchInput, setSearchInput] = useState('');
  const [clinicQuery, setClinicQuery] = useState('');
  const visibleClinics = filterClinics(clinics, clinicQuery);
  const [presetLoading, setPresetLoading] = useState<string | null>(null);
  const [stepsExpanded, setStepsExpanded] = useState(true);
  const [thumbErrors, setThumbErrors] = useState<{ clinicId: string; sat: boolean; sv: boolean }>({
    clinicId: '',
    sat: false,
    sv: false,
  });
  const satThumbError = thumbErrors.clinicId === selectedClinic?.id && thumbErrors.sat;
  const svThumbError = thumbErrors.clinicId === selectedClinic?.id && thumbErrors.sv;
  const setSatThumbError = (value: boolean) =>
    setThumbErrors((prev) => ({
      clinicId: selectedClinic?.id ?? '',
      sat: value,
      sv: prev.clinicId === selectedClinic?.id ? prev.sv : false,
    }));
  const setSvThumbError = (value: boolean) =>
    setThumbErrors((prev) => ({
      clinicId: selectedClinic?.id ?? '',
      sv: value,
      sat: prev.clinicId === selectedClinic?.id ? prev.sat : false,
    }));

  const {
    suggestions,
    isLoading: acLoading,
    error: acError,
    retry: retryAc,
    resetSession,
  } = useAutocompleteSuggestions(searchInput, {
    language: lang,
    region: 'EG',
    enabled: liveMode,
  });

  const handlePickSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!suggestion.placePrediction) return;
      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location'],
        });
        if (!place.location) return;
        const loc = place.location as google.maps.LatLng | google.maps.LatLngLiteral;
        const lat = typeof loc.lat === 'function' ? loc.lat() : loc.lat;
        const lng = typeof loc.lng === 'function' ? loc.lng() : loc.lng;
        onSetPatientOrigin({
          location: { lat, lng },
          label:
            place.displayName ||
            suggestion.placePrediction.text.text ||
            place.formattedAddress ||
            t.manualStartLabel,
          source: 'search',
        });
        setSearchInput('');
        resetSession();
      } catch (err: unknown) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        console.error('Failed to resolve selected origin:', err);
      }
    },
    [onSetPatientOrigin, resetSession, t.manualStartLabel]
  );

  const handleQuickPreset = useCallback(
    async (preset: QuickStart) => {
      const label = preset.label[lang] || preset.label.en || preset.label.ar || preset.id;
      if (preset.location) {
        onSetPatientOrigin({ location: preset.location, label, source: 'preset' });
        return;
      }
      if (!placesLib || !preset.query) return;
      setPresetLoading(preset.id);
      try {
        const { places } = await placesLib.Place.searchByText({
          textQuery: preset.query,
          fields: ['location', 'displayName'],
          language: lang,
          region: 'EG',
          maxResultCount: 1,
        });
        const loc = places?.[0]?.location as google.maps.LatLng | google.maps.LatLngLiteral | undefined;
        if (!loc) return;
        onSetPatientOrigin({
          location: {
            lat: typeof loc.lat === 'function' ? loc.lat() : loc.lat,
            lng: typeof loc.lng === 'function' ? loc.lng() : loc.lng,
          },
          label,
          source: 'preset',
        });
      } catch (err: unknown) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        console.error('Quick preset lookup failed:', err);
      } finally {
        setPresetLoading(null);
      }
    },
    [placesLib, lang, onSetPatientOrigin]
  );

  const satellitePreviewUrl = selectedClinic
    ? buildStaticSatelliteUrl({
        location: selectedClinic.location,
        apiKey,
        zoom: 17,
        width: 480,
        height: 240,
        maptype: 'hybrid',
      })
    : '';

  const streetViewThumbUrl = selectedClinic
    ? selectedClinic.photos[0]?.url ||
      buildStreetViewStaticUrl({
        location: selectedClinic.location,
        apiKey,
        width: 480,
        height: 240,
        radius: 300,
      })
    : '';

  return (
    <aside
      aria-label={selectedClinic ? placeName(selectedClinic, lang) : t.appName}
      className="flex h-full w-full flex-col bg-[#f4f2fa]/96 backdrop-blur-2xl border-s border-[#16233a]/12 text-[#16233a] overflow-hidden"
    >
      {/* Panel Header */}
      <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-[#16233a]/8">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 text-xs text-[#5b6b82]">
            <span>{selectedClinic?.isPrimary ? t.featuredClinicBadge : t.clinicPinLabel}</span>
            {typeof selectedClinic?.rating === 'number' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#4c3f7d] tabular-nums">
                  <Star className="h-3 w-3 fill-[#4c3f7d] text-[#4c3f7d]" />
                  {selectedClinic.rating.toFixed(1)}
                  {selectedClinic.userRatingCount
                    ? ` (${selectedClinic.userRatingCount})`
                    : ''}
                </span>
              </>
            )}
          </div>
          <h2 className="font-display text-lg font-bold leading-tight text-[#16233a] tracking-tight">
            {selectedClinic ? placeName(selectedClinic, lang) : t.featuredClinicName}
          </h2>
          <p className="text-xs leading-relaxed text-[#5b6b82]">
            {selectedClinic ? placeAddress(selectedClinic, lang) : t.featuredClinicAddress}
          </p>
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={t.closePanel}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#16233a]/8 text-[#16233a] hover:bg-[#16233a]/18 shrink-0 cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Scrollable Panel Body */}
      <div className="flex-1 overflow-y-auto clinic-scroll px-5 py-4 space-y-5">
        {/* Primary CTA: Locate Me & Draw Route (Ehgezly iconic crisp white button) */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onLocateClick}
            disabled={locating}
            className="w-full inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white hover:bg-[#e8e4f2] disabled:opacity-65 text-[#16233a] text-sm font-bold shadow-[0_12px_30px_rgba(0,0,0,0.45)] transition-all active:scale-[0.99] cursor-pointer"
          >
            <Navigation className={`h-4 w-4 ${locating ? 'animate-pulse' : ''}`} />
            <span>
              {locating
                ? t.locating
                : patientOrigin
                  ? t.recalculateRoute
                  : t.locateMe}
            </span>
          </button>

          <p className="text-[11px] leading-relaxed text-[#5b6b82] text-center">
            {t.locationPermissionNote}
          </p>
        </div>

        {/* Geolocation Permission Notice / Error */}
        {geoError && (
          <div
            role="alert"
            className="rounded-2xl bg-[#f4f2fa] border border-[#4c3f7d]/35 px-3.5 py-3 text-xs space-y-1"
          >
            <p className="font-semibold text-[#b3261e]">{t.locationDeniedTitle}</p>
            <p className="text-[#5b6b82] leading-relaxed">{t.locationDeniedHint}</p>
          </div>
        )}

        {/* Map Layer Switcher (emphasized when Layers rail icon active) */}
        {activeSection === 'layers' && (
          <section className="space-y-2.5 pb-4 border-b border-[#16233a]/8">
            <h2 className="flex items-center gap-2 text-xs font-semibold text-[#33415c]">
              <Layers className="h-3.5 w-3.5 text-[#4c3f7d]" />
              <span>{t.navLayers}</span>
            </h2>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-black/30 p-1">
              {(
                [
                  { id: 'hybrid', label: t.layerHybrid },
                  { id: 'roadmap', label: t.layerRoadmap },
                  { id: 'terrain', label: t.layerTerrain },
                ] as Array<{ id: MapLayerMode; label: string }>
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onMapLayerChange(option.id)}
                  aria-pressed={mapLayer === option.id}
                  className={`rounded-lg px-2 py-2 text-[11px] font-medium transition-colors cursor-pointer ${
                    mapLayer === option.id
                      ? 'bg-white text-[#16233a]'
                      : 'text-[#5b6b82] hover:text-[#16233a]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Travel Mode & Manual Starting Point Search */}
        <section className="space-y-3 pb-4 border-b border-[#16233a]/8">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#33415c]">{t.manualStartLabel}</span>
            <div className="flex items-center gap-1 rounded-lg bg-black/30 p-0.5">
              <button
                type="button"
                onClick={() => onTravelModeChange('DRIVING')}
                aria-pressed={travelMode === 'DRIVING'}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  travelMode === 'DRIVING'
                    ? 'bg-white text-[#16233a]'
                    : 'text-[#5b6b82] hover:text-[#16233a]'
                }`}
              >
                {t.driving}
              </button>
              <button
                type="button"
                onClick={() => onTravelModeChange('WALKING')}
                aria-pressed={travelMode === 'WALKING'}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  travelMode === 'WALKING'
                    ? 'bg-white text-[#16233a]'
                    : 'text-[#5b6b82] hover:text-[#16233a]'
                }`}
              >
                {t.walking}
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="pointer-events-none h-4 w-4 text-[#5b6b82] absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={liveMode ? t.manualStartPlaceholder : t.originSearchNoKeyNote}
              aria-label={t.manualStartLabel}
              disabled={!liveMode}
              className="w-full h-10 rounded-xl bg-[#16233a]/6 border border-[#16233a]/10 ps-9 pe-3 text-xs text-[#16233a] placeholder:text-[#5b6b82] focus:outline-none focus:border-[#16233a]/35 focus:bg-[#16233a]/10 transition-colors"
            />
          </div>

          {acLoading && (
            <p className="text-[11px] text-[#5b6b82]">{t.calculatingRoute}</p>
          )}

          {acError && (
            <div className="flex items-center justify-between text-[11px] text-[#b3261e]">
              <span>{t.routeError}</span>
              <button
                type="button"
                onClick={retryAc}
                className="underline hover:text-[#16233a] cursor-pointer"
              >
                {t.retry}
              </button>
            </div>
          )}

          {suggestions.length > 0 && (
            <ul className="rounded-xl bg-[#f4f2fa] border border-[#16233a]/12 divide-y divide-white/8 overflow-hidden">
              {suggestions.slice(0, 5).map((suggestion) => {
                const pred = suggestion.placePrediction;
                if (!pred) return null;
                return (
                  <li key={pred.placeId || pred.text.text}>
                    <button
                      type="button"
                      onClick={() => void handlePickSuggestion(suggestion)}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 text-start text-xs text-[#33415c] hover:bg-[#16233a]/8 transition-colors cursor-pointer"
                    >
                      <MapPin className="h-3.5 w-3.5 text-[#4c3f7d] shrink-0" />
                      <span className="truncate">{pred.text.text}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Quick Origin Shortcuts (host-provided) */}
          {quickStarts.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-[#5b6b82]">{t.quickStartsLabel}:</span>
              {quickStarts.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  disabled={presetLoading !== null || (!liveMode && !preset.location)}
                  onClick={() => void handleQuickPreset(preset)}
                  className="min-h-9 rounded-lg bg-[#16233a]/7 px-2.5 py-1 text-[11px] font-medium text-[#33415c] transition-colors hover:bg-[#16233a]/14 cursor-pointer disabled:opacity-50"
                >
                  {presetLoading === preset.id
                    ? '...'
                    : preset.label[lang] || preset.label.en || preset.label.ar || preset.id}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Active Route Summary */}
        {(patientOrigin || routeLoading || routeError) && (
          <section
            aria-live="polite"
            className="space-y-3 rounded-2xl bg-[#1d1a16] border border-[#16233a]/10 p-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] text-[#5b6b82]">{t.originPrefix}</p>
                <p className="text-xs font-semibold text-[#16233a] truncate">
                  {patientOrigin?.label || t.youAreHere}
                </p>
              </div>
              {patientOrigin && (
                <button
                  type="button"
                  onClick={onClearRoute}
                  title={t.consentRevoke}
                  aria-label={t.clearLocation}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#16233a]/6 hover:bg-[#16233a]/14 text-[#5b6b82] hover:text-[#16233a] transition-colors shrink-0 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {routeLoading && (
              <div className="flex items-center gap-2 text-xs text-[#5b6b82] py-1">
                <div className="h-3.5 w-3.5 rounded-full border-2 border-[#16233a]/20 border-t-[#4c3f7d] animate-spin" />
                <span>{t.calculatingRoute}</span>
              </div>
            )}

            {routeError && (
              <p className="text-xs text-[#b3261e]">
                {routeError === 'NO_ROUTE' ? t.noRouteFound : t.routeError}
              </p>
            )}

            {routeSummary && !routeLoading && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-black/30 px-3 py-2">
                    <p className="text-[11px] text-[#5b6b82]">{t.distance}</p>
                    <p className="font-mono text-base font-semibold text-[#16233a] tabular-nums mt-0.5">
                      {formatDistanceMeters(routeSummary.distanceMeters, lang)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-black/30 px-3 py-2">
                    <p className="text-[11px] text-[#5b6b82]">{t.duration}</p>
                    <p className="font-mono text-base font-semibold text-[#4c3f7d] tabular-nums mt-0.5">
                      {formatDurationMillis(routeSummary.durationMillis, lang)}
                    </p>
                  </div>
                </div>

                {routeSummary.isEstimate && (
                  <p className="text-[11px] text-[#4c3f7d]/90">{t.estimatedRoute}</p>
                )}

                {routeSummary.steps.length > 0 && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setStepsExpanded((prev) => !prev)}
                      aria-expanded={stepsExpanded}
                      className="flex w-full items-center justify-between text-xs font-medium text-[#5b6b82] hover:text-[#16233a] py-1 cursor-pointer"
                    >
                      <span>
                        {t.stepsTitle} ({routeSummary.steps.length})
                      </span>
                      {stepsExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>

                    {stepsExpanded && (
                      <ol className="mt-2 space-y-2 max-h-44 overflow-y-auto clinic-scroll pe-1">
                        {routeSummary.steps.map((step, idx) => (
                          <li
                            key={`${idx}-${step.distanceMeters}`}
                            className="flex items-start gap-2.5 text-[11px] leading-relaxed text-[#5b6b82]"
                          >
                            <span className="font-mono text-[10px] text-[#4c3f7d] tabular-nums pt-0.5 shrink-0">
                              {idx + 1}.
                            </span>
                            <span className="flex-1">{step.instruction}</span>
                            {step.distanceMeters > 0 && (
                              <span className="font-mono text-[10px] text-[#5b6b82] tabular-nums shrink-0">
                                {formatDistanceMeters(step.distanceMeters, lang)}
                              </span>
                            )}
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                )}

                {selectedClinic && (
                  <a
                    href={buildGoogleMapsDirectionsUrl(
                      selectedClinic.location,
                      patientOrigin?.location,
                      travelMode
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full h-9 items-center justify-center gap-1.5 rounded-xl bg-[#16233a]/8 hover:bg-[#16233a]/14 text-xs font-medium text-[#16233a] transition-colors"
                  >
                    <span>{t.openGoogleMaps}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}
          </section>
        )}

        {/* Real Place Visual Preview Strip */}
        {selectedClinic && (
          <section className="space-y-2.5 pb-4 border-b border-[#16233a]/8">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-semibold text-[#33415c]">
                  {t.visualGalleryTitle}
                </h2>
                <p className="text-[11px] text-[#5b6b82]">{t.visualGallerySubtitle}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onOpenVisualModal(selectedClinic, 'streetview')}
                className="group relative h-24 rounded-xl overflow-hidden bg-[#eef0f7] border border-[#16233a]/10 text-start cursor-pointer"
              >
                {streetViewThumbUrl && !svThumbError ? (
                  <img
                    src={streetViewThumbUrl}
                    alt={placeName(selectedClinic, lang)}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setSvThumbError(true)}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#e8e4f2] to-[#ffffff]">
                    <Camera className="h-5 w-5 text-[#4c3f7d]" />
                  </div>
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"
                />
                <span className="absolute bottom-2 start-2.5 text-[11px] font-semibold text-[#16233a]">
                  {t.streetViewTab}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenVisualModal(selectedClinic, 'satellite')}
                className="group relative h-24 rounded-xl overflow-hidden bg-[#eef0f7] border border-[#16233a]/10 text-start cursor-pointer"
              >
                {satellitePreviewUrl && !satThumbError ? (
                  <img
                    src={satellitePreviewUrl}
                    alt={t.satelliteTab}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setSatThumbError(true)}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#222826] to-[#141716]">
                    <MapPin className="h-5 w-5 text-[#4c3f7d]" />
                  </div>
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"
                />
                <span className="absolute bottom-2 start-2.5 text-[11px] font-semibold text-[#16233a]">
                  {t.satelliteTab}
                </span>
              </button>
            </div>
          </section>
        )}

        {/* Info Section (phone, coordinates, real Google data disclosure) */}
        {activeSection === 'info' && selectedClinic && (
          <section className="space-y-3 pb-4 border-b border-[#16233a]/8 text-xs">
            <h2 className="font-semibold text-[#16233a]">{t.infoDisclaimerTitle}</h2>
            <p className="text-[#5b6b82] leading-relaxed">{liveMode ? t.infoDisclaimerBody : t.noKeyNotice}</p>
            <div className="space-y-1.5 text-[11px] text-[#5b6b82]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#5b6b82]">{t.coordinatesTitle}</span>
                <span className="font-mono tabular-nums">
                  {formatCoordinates(selectedClinic.location)}
                </span>
              </div>
              {selectedClinic.phoneNumber && (
                <a
                  href={`tel:${selectedClinic.phoneNumber}`}
                  className="flex items-center justify-between gap-2 text-[#16233a] hover:text-[#4c3f7d] transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5 text-[#5b6b82]">
                    <Phone className="h-3.5 w-3.5" />
                    {t.callClinic}
                  </span>
                  <span className="font-mono tabular-nums" dir="ltr">
                    {selectedClinic.phoneNumber}
                  </span>
                </a>
              )}
            </div>
          </section>
        )}

        {/* Nearby Real Clinics List */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-[#33415c]">
              {t.nearbyClinicsTitle}
            </h2>
            {placesError && onRetryPlaces && (
              <button
                type="button"
                onClick={onRetryPlaces}
                className="inline-flex items-center gap-1 text-[11px] text-[#b3261e] hover:text-[#16233a] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{t.retry}</span>
              </button>
            )}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5b6b82]" aria-hidden="true" />
            <input
              type="search"
              value={clinicQuery}
              onChange={(e) => setClinicQuery(e.target.value)}
              placeholder={t.searchClinicsPlaceholder}
              aria-label={t.searchClinicsLabel}
              className="h-11 w-full rounded-xl border border-[#16233a]/10 bg-[#16233a]/6 ps-9 pe-3 text-xs text-[#16233a] placeholder:text-[#5b6b82] focus:border-[#16233a]/35 focus:bg-[#16233a]/10 focus:outline-none"
            />
          </div>

          {placesLoading && clinics.length === 0 ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-14 rounded-xl bg-[#16233a]/5 animate-pulse"
                />
              ))}
            </div>
          ) : visibleClinics.length === 0 ? (
            <p className="text-xs text-[#5b6b82]">{clinicQuery ? t.noSearchResults : t.nearbyClinicsEmpty}</p>
          ) : (
            <ul className="space-y-1.5">
              {visibleClinics.map((clinic) => {
                const isSelected = selectedClinic?.id === clinic.id;
                return (
                  <li key={clinic.id}>
                    <button
                      type="button"
                      onClick={() => onSelectClinic(clinic)}
                      className={`w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#16233a]/12 text-[#16233a] ring-1 ring-[#16233a]/20'
                          : 'bg-[#16233a]/4 text-[#dcd5cd] hover:bg-[#16233a]/8'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate">
                          {placeName(clinic, lang)}
                        </p>
                        <div className="flex items-center gap-1.5 text-[11px] text-[#5b6b82] mt-0.5 truncate">
                          {clinic.isPrimary ? (
                            <span className="text-[#4c3f7d]">{t.featuredClinicBadge}</span>
                          ) : (
                            <span className="truncate">{placeAddress(clinic, lang)}</span>
                          )}
                        </div>
                      </div>

                      <div className="text-end shrink-0 tabular-nums">
                        {typeof clinic.distanceFromPatientMeters === 'number' ? (
                          <span className="font-mono text-[11px] font-medium text-[#16233a]">
                            {formatDistanceMeters(clinic.distanceFromPatientMeters, lang)}
                          </span>
                        ) : typeof clinic.rating === 'number' ? (
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-[#4c3f7d]">
                            <Star className="h-3 w-3 fill-[#4c3f7d]" />
                            {clinic.rating.toFixed(1)}
                          </span>
                        ) : (
                          <MapPin className="h-3.5 w-3.5 text-[#5b6b82]" />
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </aside>
  );
}
