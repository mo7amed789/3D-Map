import { useState } from 'react';
import { Camera, ExternalLink, Heart, MapPin, Navigation, Star } from 'lucide-react';
import type { ClinicPlace, Lang, PatientOrigin, RouteSummaryInfo, TravelModeKey } from '../types';
import type { Dictionary } from '../i18n';
import { placeAddress, placeName, placeSubtitle } from '../i18n';
import {
  buildGoogleMapsDirectionsUrl,
  buildStaticSatelliteUrl,
  buildStreetViewStaticUrl,
  formatDistanceMeters,
  formatDurationMillis,
} from '../geo';

type PreviewStage = 'streetview' | 'satellite' | 'place' | 'fallback';

export interface PlacePreviewCardProps {
  clinic: ClinicPlace;
  lang: Lang;
  t: Dictionary;
  /** Empty without a maps key: the card shows a designed placeholder instead. */
  apiKey: string;
  routeSummary: RouteSummaryInfo | null;
  patientOrigin: PatientOrigin | null;
  travelMode: TravelModeKey;
  saved: boolean;
  onToggleSave: (id: string) => void;
  onOpenVisual: (clinic: ClinicPlace) => void;
  onRequestRoute: (clinic: ClinicPlace) => void;
  /** 'diorama' = floating AR card, 'flat' = compact bottom chip. */
  variant: 'diorama' | 'flat';
}

/**
 * Floating clinic card used on the live Google map and in the no-key
 * state, so both look and behave identically.
 */
export function PlacePreviewCard({
  clinic,
  lang,
  t,
  apiKey,
  routeSummary,
  patientOrigin,
  travelMode,
  saved,
  onToggleSave,
  onOpenVisual,
  onRequestRoute,
  variant,
}: PlacePreviewCardProps) {
  // Parents key this card by clinic id, so the stage resets per clinic.
  const [stage, setStage] = useState<PreviewStage>(() =>
    apiKey ? 'streetview' : clinic.photos[0]?.url ? 'place' : 'fallback'
  );

  const previewUrl =
    stage === 'streetview'
      ? buildStreetViewStaticUrl({ location: clinic.location, apiKey, width: 720, height: 360, radius: 300 })
      : stage === 'satellite'
        ? buildStaticSatelliteUrl({
            location: clinic.location,
            apiKey,
            zoom: 19,
            width: 720,
            height: 360,
            maptype: 'hybrid',
            showMarker: true,
          })
        : stage === 'place'
          ? (clinic.photos[0]?.url ?? '')
          : '';

  const handleImgError = () => {
    setStage((current) =>
      current === 'streetview' ? 'satellite' : current === 'satellite' ? 'place' : 'fallback'
    );
  };

  const name = placeName(clinic, lang);
  const subtitle = placeSubtitle(clinic, lang) || placeAddress(clinic, lang);
  const showRoute =
    routeSummary && routeSummary.destinationName === name ? routeSummary : null;

  const hero = (
    <>
      {previewUrl && stage !== 'fallback' ? (
        <img
          src={previewUrl}
          alt={name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleImgError}
          className="h-full w-full object-cover object-center transition-transform duration-500 hover:scale-[1.03]"
        />
      ) : (
        <div
          aria-hidden="true"
          className="map-placeholder-pattern flex h-full w-full flex-col items-center justify-center gap-1.5 text-[#5b6b82]"
        >
          <MapPin className="h-7 w-7 text-[var(--clinic-accent,#4c3f7d)]" />
          <span className="px-3 text-center text-[11px] font-medium">
            {apiKey ? t.seeThePlace : t.noKeyBadge}
          </span>
        </div>
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#ffffff] via-[#ffffff]/20 to-black/15"
      />
    </>
  );

  if (variant === 'flat') {
    return (
      <div
        data-testid="clinic-flat-card"
        className="absolute bottom-[76px] start-3 end-3 sm:start-auto sm:end-5 sm:w-[330px] z-20 flex items-center gap-3 rounded-2xl bg-[#ffffff]/92 backdrop-blur-2xl border border-[#16233a]/14 p-2.5 shadow-[0_20px_50px_rgba(22,35,58,0.26)]"
      >
        <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-[#e8e4f2]">{hero}</div>
        <div className="min-w-0 flex-1 space-y-1">
          <h2 className="font-display text-xs font-bold text-[#16233a] truncate">{name}</h2>
          {showRoute ? (
            <p className="font-mono text-[11px] text-[#4c3f7d] tabular-nums">
              {formatDistanceMeters(showRoute.distanceMeters, lang)} ·{' '}
              {formatDurationMillis(showRoute.durationMillis, lang)}
              {showRoute.isEstimate ? ` · ${t.estimatedRoute}` : ''}
            </p>
          ) : (
            <p className="text-[11px] text-[#5b6b82] truncate">{placeAddress(clinic, lang)}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onOpenVisual(clinic)}
          aria-label={t.seeThePlace}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#16233a] hover:bg-[#e8e4f2] transition-colors cursor-pointer"
        >
          <Camera className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div
      data-testid="clinic-preview-card"
      className="pointer-events-none absolute inset-x-0 top-[76px] sm:top-[92px] z-20 flex flex-col items-center px-4"
    >
      <article className="pointer-events-auto w-full max-w-[336px] sm:max-w-[362px] rounded-[24px] bg-[#ffffff]/88 backdrop-blur-2xl border border-[#e8e4f2] shadow-[0_36px_90px_rgba(22,35,58,0.30),inset_0_1px_0_rgba(255,244,228,0.18)] overflow-hidden">
        <div className="relative h-28 sm:h-[138px] w-full bg-[#e8e4f2] overflow-hidden">
          {hero}
          <button
            type="button"
            onClick={() => onToggleSave(clinic.id)}
            aria-label={saved ? t.favoriteRemove : t.favoriteAdd}
            aria-pressed={saved}
            className="absolute top-3 end-3 flex h-11 w-11 items-center justify-center rounded-full bg-black/50 hover:bg-black/75 backdrop-blur-md border border-[#16233a]/15 text-[#16233a] transition-colors cursor-pointer"
          >
            <Heart
              className={`h-4 w-4 ${saved ? 'fill-[#4c3f7d] text-[#4c3f7d]' : 'text-[#16233a]'}`}
            />
          </button>
          {stage !== 'fallback' && (
            <span className="absolute bottom-2.5 start-3.5 text-[11px] font-medium text-[#16233a]/90 drop-shadow-sm">
              {stage === 'streetview'
                ? t.streetViewTab
                : stage === 'satellite'
                  ? t.satelliteTab
                  : t.photoFromMaps}
            </span>
          )}
          {typeof clinic.openNow === 'boolean' && (
            <span
              className={`absolute bottom-2.5 end-3.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                clinic.openNow ? 'bg-emerald-500/85 text-[#16233a]' : 'bg-black/60 text-[#16233a]/85'
              }`}
            >
              {clinic.openNow ? t.openNow : t.closedNow}
            </span>
          )}
        </div>

        <div className="px-4 pt-3 pb-3.5 space-y-2.5">
          <div className="space-y-0.5">
            <div className="flex items-start justify-between gap-2">
              <h1 className="font-display text-base sm:text-[17px] font-bold leading-snug text-[#16233a]">
                {name}
              </h1>
              {typeof clinic.rating === 'number' && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#4c3f7d] tabular-nums shrink-0 pt-0.5">
                  <Star className="h-3.5 w-3.5 fill-[#4c3f7d] text-[#4c3f7d]" aria-hidden="true" />
                  {clinic.rating.toFixed(1)}
                </span>
              )}
            </div>
            <p className="text-xs text-[#5b6b82] truncate">{subtitle}</p>
            {showRoute && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs font-medium text-[#16233a] tabular-nums">
                <span className="font-mono text-[#4c3f7d]">
                  {formatDistanceMeters(showRoute.distanceMeters, lang)}
                </span>
                <span aria-hidden="true" className="text-[#16233a]/30">·</span>
                <span className="font-mono">
                  {formatDurationMillis(showRoute.durationMillis, lang)}
                </span>
                {showRoute.isEstimate && (
                  <span className="text-[10px] text-[#5b6b82]">({t.estimatedRoute})</span>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => onOpenVisual(clinic)}
              className="flex-1 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-white hover:bg-[#e8e4f2] text-[#16233a] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap px-3"
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.seeThePlace}</span>
            </button>
            <button
              type="button"
              onClick={() => onRequestRoute(clinic)}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[var(--clinic-accent,#4c3f7d)] hover:brightness-110 text-[#16233a] text-xs font-semibold transition cursor-pointer whitespace-nowrap px-3.5"
            >
              <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.drawRoute}</span>
            </button>
            <a
              href={
                clinic.googleMapsURI ||
                buildGoogleMapsDirectionsUrl(clinic.location, patientOrigin?.location, travelMode)
              }
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.openGoogleMaps}
              title={t.openGoogleMaps}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#16233a]/10 hover:bg-[#16233a]/18 text-[#16233a] transition-colors shrink-0"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </article>

      <div aria-hidden="true" className="hidden sm:flex flex-col items-center -mt-px pointer-events-none">
        <div className="h-8 w-px bg-gradient-to-b from-white/55 to-transparent" />
        <div className="h-2 w-2 rounded-full bg-[#16233a]/85 shadow-[0_0_14px_rgba(255,255,255,0.8)]" />
      </div>
    </div>
  );
}
