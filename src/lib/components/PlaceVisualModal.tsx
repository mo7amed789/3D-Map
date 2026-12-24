import { useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  Map as GoogleMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Image as ImageIcon,
  MapPin,
  Satellite,
  X,
} from 'lucide-react';
import type { ClinicPlace, Lang, PlaceVisualTab } from '../types';
import type { Dictionary } from '../i18n';
import { placeAddress, placeName } from '../i18n';
import {
  buildGoogleMapsDirectionsUrl,
  buildStaticSatelliteUrl,
  formatCoordinates,
  isQuotaError,
} from '../geo';

interface StreetViewStageProps {
  clinic: ClinicPlace;
  t: Dictionary;
  onFallbackToSatellite: () => void;
}

function StreetViewStage({ clinic, t, onFallbackToSatellite }: StreetViewStageProps) {
  const streetViewLib = useMapsLibrary('streetView');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const panoramaRef = useRef<google.maps.StreetViewPanorama | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');

  useEffect(() => {
    if (!streetViewLib || !containerRef.current) return;

    let cancelled = false;
    setStatus('loading');

    const svService = new streetViewLib.StreetViewService();

    const tryLoad = async (radius: number): Promise<google.maps.StreetViewPanoramaData | null> => {
      try {
        const result = await svService.getPanorama({
          location: clinic.location,
          radius,
          preference: streetViewLib.StreetViewPreference.NEAREST,
          source: streetViewLib.StreetViewSource.OUTDOOR,
        });
        return result.data;
      } catch (err: unknown) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        return null;
      }
    };

    void (async () => {
      const data = (await tryLoad(180)) || (await tryLoad(600));
      if (cancelled || !containerRef.current) return;

      if (!data?.location?.latLng) {
        setStatus('unavailable');
        return;
      }

      try {
        if (!panoramaRef.current) {
          panoramaRef.current = new streetViewLib.StreetViewPanorama(containerRef.current, {
            position: data.location.latLng,
            pov: { heading: 0, pitch: 4 },
            zoom: 1,
            addressControl: true,
            linksControl: true,
            panControl: true,
            fullscreenControl: false,
            motionTracking: false,
          });
        } else {
          panoramaRef.current.setPosition(data.location.latLng);
        }
        setStatus('ready');
      } catch (err: unknown) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setStatus('unavailable');
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- lat/lng primitives avoid refetch on object identity
  }, [streetViewLib, clinic.location.lat, clinic.location.lng]);

  useEffect(() => {
    return () => {
      panoramaRef.current = null;
    };
  }, []);

  return (
    <div className="relative h-full w-full bg-[#151311]">
      <div
        ref={containerRef}
        className={`h-full w-full ${status === 'ready' ? 'opacity-100' : 'opacity-0'}`}
      />

      {status === 'loading' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-[#5b6b82]">
          <div className="h-8 w-8 rounded-full border-2 border-[#16233a]/20 border-t-white animate-spin" />
          <p className="text-sm">{t.streetViewLoading}</p>
        </div>
      )}

      {status === 'unavailable' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#211d19] to-[#12100e]">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#16233a]/8 text-[#4c3f7d]">
            <Camera className="h-7 w-7" />
          </div>
          <h3 className="font-display text-lg font-bold text-[#16233a] max-w-md">
            {t.streetViewUnavailableTitle}
          </h3>
          <p className="mt-2 text-sm text-[#5b6b82] max-w-md leading-relaxed">
            {t.streetViewUnavailableDesc}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onFallbackToSatellite}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-white text-[#16233a] px-4 text-sm font-semibold hover:bg-[#e8e4f2] transition-colors cursor-pointer"
            >
              <Satellite className="h-4 w-4" />
              <span>{t.satelliteTab}</span>
            </button>
            <a
              href={clinic.googleMapsURI || buildGoogleMapsDirectionsUrl(clinic.location)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#16233a]/10 text-[#16233a] px-4 text-sm font-medium hover:bg-[#16233a]/16 transition-colors"
            >
              <ExternalLink className="h-4 w-4" />
              <span>{t.openGoogleMaps}</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}


function NoKeyVisualPlaceholder({
  clinic,
  lang,
  t,
  satellite = false,
  onFallbackToSatellite,
}: {
  clinic: ClinicPlace;
  lang: Lang;
  t: Dictionary;
  satellite?: boolean;
  onFallbackToSatellite?: () => void;
}) {
  return (
    <div className="map-placeholder-pattern flex h-full flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#16233a]/8 text-[#4c3f7d]">
        {satellite ? <Satellite className="h-7 w-7" /> : <Camera className="h-7 w-7" />}
      </div>
      <h3 className="font-display max-w-md text-lg font-bold text-[#16233a]">{t.noKeyBadge}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#5b6b82]">{t.noKeyNotice}</p>
      <p className="mt-3 font-mono text-[11px] tabular-nums text-[#5b6b82]">
        {formatCoordinates(clinic.location)}
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        {!satellite && onFallbackToSatellite && (
          <button
            type="button"
            onClick={onFallbackToSatellite}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[#16233a] transition-colors hover:bg-[#e8e4f2] cursor-pointer"
          >
            <Satellite className="h-4 w-4" />
            <span>{t.satelliteTab}</span>
          </button>
        )}
        <a
          href={clinic.googleMapsURI || buildGoogleMapsDirectionsUrl(clinic.location)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#16233a]/10 px-4 text-sm font-medium text-[#16233a] transition-colors hover:bg-[#16233a]/16"
        >
          <ExternalLink className="h-4 w-4" />
          <span>{t.openGoogleMaps}</span>
        </a>
      </div>
      <span className="sr-only">{placeName(clinic, lang)}</span>
    </div>
  );
}

interface PlaceVisualModalProps {
  clinic: ClinicPlace;
  apiKey: string;
  liveMode: boolean;
  mapId?: string;
  lang: Lang;
  t: Dictionary;
  initialTab?: PlaceVisualTab;
  onClose: () => void;
}

export function PlaceVisualModal({
  clinic,
  apiKey,
  liveMode,
  mapId,
  lang,
  t,
  initialTab = 'streetview',
  onClose,
}: PlaceVisualModalProps) {
  const [activeTab, setActiveTab] = useState<PlaceVisualTab>(initialTab);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [staticSatError, setStaticSatError] = useState(false);

  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  const photos = clinic.photos;
  const activePhoto = photos[photoIndex];
  const staticSatUrl = buildStaticSatelliteUrl({
    location: clinic.location,
    apiKey,
    zoom: 18,
    width: 640,
    height: 360,
    maptype: 'hybrid',
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={placeName(clinic, lang)}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative flex flex-col w-full max-w-4xl h-[86vh] max-h-[720px] rounded-3xl bg-[#f4f2fa] border border-[#16233a]/12 shadow-[0_32px_90px_rgba(22,35,58,0.30)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#16233a]/10">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#16233a] truncate">
              {placeName(clinic, lang)}
            </h2>
            <p className="text-xs sm:text-sm text-[#5b6b82] truncate mt-0.5">
              {placeAddress(clinic, lang)}
            </p>
          </div>

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#16233a]/8 hover:bg-[#16233a]/16 text-[#16233a] transition-colors shrink-0 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Segmented Visual Source Tabs */}
        <div className="flex items-center justify-between gap-3 px-5 py-3 bg-[#1b1815] border-b border-[#16233a]/8 overflow-x-auto">
          <div className="flex items-center gap-1 rounded-xl bg-black/35 p-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'streetview'}
              onClick={() => setActiveTab('streetview')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'streetview'
                  ? 'bg-white text-[#16233a]'
                  : 'text-[#5b6b82] hover:text-[#16233a]'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              <span>{t.streetViewTab}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'satellite'}
              onClick={() => setActiveTab('satellite')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'satellite'
                  ? 'bg-white text-[#16233a]'
                  : 'text-[#5b6b82] hover:text-[#16233a]'
              }`}
            >
              <Satellite className="h-3.5 w-3.5" />
              <span>{t.satelliteTab}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'photos'}
              onClick={() => setActiveTab('photos')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'photos'
                  ? 'bg-white text-[#16233a]'
                  : 'text-[#5b6b82] hover:text-[#16233a]'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>
                {t.photosTab}
                {photos.length > 0 ? ` (${photos.length})` : ''}
              </span>
            </button>
          </div>

          <a
            href={clinic.googleMapsURI || buildGoogleMapsDirectionsUrl(clinic.location)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5b6b82] hover:text-[#16233a] whitespace-nowrap shrink-0"
          >
            <span>{t.openGoogleMaps}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Active Visual Viewport */}
        <div className="relative flex-1 min-h-0 bg-[#100f0d]">
          {activeTab === 'streetview' && !liveMode && (
            <NoKeyVisualPlaceholder clinic={clinic} lang={lang} t={t} onFallbackToSatellite={() => setActiveTab('satellite')} />
          )}
          {activeTab === 'streetview' && liveMode && (
            <StreetViewStage
              clinic={clinic}
              t={t}
              onFallbackToSatellite={() => setActiveTab('satellite')}
            />
          )}

          {activeTab === 'satellite' && !liveMode && (
            <NoKeyVisualPlaceholder clinic={clinic} lang={lang} t={t} satellite />
          )}
          {activeTab === 'satellite' && liveMode && (
            <div className="relative h-full w-full">
              <GoogleMap
                id="visual-modal-satellite-map"
                mapId={mapId}
                defaultCenter={clinic.location}
                defaultZoom={18}
                defaultTilt={0}
                mapTypeId="hybrid"
                gestureHandling="greedy"
                disableDefaultUI={true}
                zoomControl={true}
                className="w-full h-full"
                style={{ width: '100%', height: '100%' }}
              >
                <AdvancedMarker position={clinic.location} title={placeName(clinic, lang)}>
                  <div className="flex flex-col items-center">
                    <div className="flex items-center gap-1.5 rounded-xl bg-white text-[#16233a] px-3 py-1.5 text-xs font-bold shadow-xl">
                      <MapPin className="h-3.5 w-3.5 text-[#4c3f7d]" />
                      <span>{placeName(clinic, lang)}</span>
                    </div>
                    <div className="h-3 w-0.5 bg-white" />
                    <div className="h-3 w-3 rounded-full bg-[#4c3f7d] ring-4 ring-white" />
                  </div>
                </AdvancedMarker>
              </GoogleMap>

              <div className="pointer-events-none absolute bottom-4 start-4 end-4 flex flex-wrap items-end justify-between gap-3">
                <div className="pointer-events-auto rounded-xl bg-[#f4f2fa]/88 backdrop-blur-md border border-[#16233a]/12 px-3.5 py-2.5 max-w-md">
                  <p className="text-xs font-medium text-[#16233a]">{t.satelliteCaption}</p>
                  <p className="mt-1 font-mono text-[11px] text-[#5b6b82] tabular-nums">
                    {formatCoordinates(clinic.location)}
                  </p>
                </div>

                {!staticSatError && staticSatUrl && (
                  <img
                    src={staticSatUrl}
                    alt={`${placeName(clinic, lang)} aerial`}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setStaticSatError(true)}
                    className="hidden sm:block h-20 w-36 rounded-xl border border-[#16233a]/20 object-cover shadow-2xl"
                  />
                )}
              </div>
            </div>
          )}

          {activeTab === 'photos' && (
            <div className="flex h-full w-full flex-col">
              {photos.length > 0 && activePhoto ? (
                <>
                  <div className="relative flex-1 min-h-0 flex items-center justify-center bg-black/50 p-4">
                    <img
                      src={activePhoto.url}
                      alt={placeName(clinic, lang)}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="max-h-full max-w-full rounded-2xl object-contain shadow-2xl"
                    />

                    {photos.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setPhotoIndex((i) => (i - 1 + photos.length) % photos.length)
                          }
                          aria-label={t.previousPhoto}
                          className="absolute start-4 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-black/65 hover:bg-black/90 text-[#16233a] border border-[#16233a]/15 transition-colors cursor-pointer"
                        >
                          {lang === 'ar' ? (
                            <ChevronRight className="h-5 w-5" />
                          ) : (
                            <ChevronLeft className="h-5 w-5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPhotoIndex((i) => (i + 1) % photos.length)}
                          aria-label={t.nextPhoto}
                          className="absolute end-4 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-black/65 hover:bg-black/90 text-[#16233a] border border-[#16233a]/15 transition-colors cursor-pointer"
                        >
                          {lang === 'ar' ? (
                            <ChevronLeft className="h-5 w-5" />
                          ) : (
                            <ChevronRight className="h-5 w-5" />
                          )}
                        </button>
                      </>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-[#16233a]/10 bg-[#ffffff]">
                    <div className="flex items-center gap-2 overflow-x-auto clinic-scroll py-0.5">
                      {photos.map((photo, idx) => (
                        <button
                          key={photo.url}
                          type="button"
                          onClick={() => setPhotoIndex(idx)}
                          aria-label={`${t.photosTab} ${idx + 1}`}
                          className={`h-12 w-16 shrink-0 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                            idx === photoIndex
                              ? 'border-white ring-2 ring-[#16233a]/40 opacity-100'
                              : 'border-[#16233a]/15 opacity-55 hover:opacity-90'
                          }`}
                        >
                          <img
                            src={photo.url}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>

                    <div className="text-end shrink-0">
                      <p className="font-mono text-xs text-[#5b6b82] tabular-nums">
                        {photoIndex + 1} / {photos.length}
                      </p>
                      {activePhoto.attributions?.[0] && (
                        <p className="text-[11px] text-[#5b6b82] truncate max-w-[160px]">
                          {activePhoto.attributions[0]}
                        </p>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#16233a]/8 text-[#5b6b82]">
                    <ImageIcon className="h-7 w-7" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#16233a]">
                    {t.photosEmptyTitle}
                  </h3>
                  <p className="mt-2 text-sm text-[#5b6b82] max-w-md leading-relaxed">
                    {t.photosEmptyDesc}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('satellite')}
                    className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-white text-[#16233a] px-4 text-sm font-semibold hover:bg-[#e8e4f2] transition-colors cursor-pointer"
                  >
                    <Satellite className="h-4 w-4" />
                    <span>{t.satelliteTab}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
