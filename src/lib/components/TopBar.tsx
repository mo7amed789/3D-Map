import { Globe, MapPin, Navigation, Search } from 'lucide-react';
import type { Lang, TravelModeKey } from '../types';
import type { Dictionary } from '../i18n';

interface TopBarProps {
  t: Dictionary;
  lang: Lang;
  onToggleLang: () => void;
  travelMode: TravelModeKey;
  onTravelModeChange: (mode: TravelModeKey) => void;
  onLocateClick: () => void;
  locating: boolean;
  clinicCount: number;
  title?: string;
  locationLabel?: string;
  noKeyMode?: boolean;
  onResetOverview: () => void;
  onOpenRouteDrawer: () => void;
}

export function TopBar({
  t,
  lang,
  onToggleLang,
  travelMode,
  onTravelModeChange,
  onLocateClick,
  locating,
  clinicCount,
  title,
  locationLabel,
  noKeyMode,
  onResetOverview,
  onOpenRouteDrawer,
}: TopBarProps) {
  return (
    <header className="relative z-30 flex items-center justify-between gap-2 sm:gap-6 px-3 sm:px-6 pt-3 sm:pt-5 pointer-events-none">
      {/* Left Brand Wordmark (mirrors Ehgezly top-left wordmark) */}
      <button
        type="button"
        onClick={onResetOverview}
        className="pointer-events-auto flex items-center gap-2.5 text-[#16233a] hover:text-[#16233a] transition-colors whitespace-nowrap min-w-0 shrink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16233a]/40 rounded-full px-1.5 py-1 cursor-pointer"
        aria-label={t.navOverview}
      >
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#4c3f7d] text-white shadow-[0_8px_22px_rgba(76,63,125,0.40)]">
          <MapPin className="h-4 w-4" strokeWidth={2.2} />
        </span>
        <span className="font-display text-sm sm:text-lg font-bold tracking-tight truncate">
          {title || t.appName}
        </span>
        {noKeyMode && (
          <span className="hidden rounded-full bg-[#e8e4f2] px-2 py-0.5 text-[10px] font-semibold text-[#4c3f7d] sm:inline">
            {t.noKeyBadge}
          </span>
        )}
      </button>

      {/* Center Frosted Search / Filter Capsule (exact Ehgezly top capsule with red circular button!) */}
      <div className="pointer-events-auto hidden md:flex items-center gap-1 rounded-full bg-[#ffffff]/82 backdrop-blur-2xl border border-[#16233a]/14 ps-4 pe-1.5 py-1.5 shadow-[0_18px_42px_rgba(22,35,58,0.22)]">
        <button
          type="button"
          onClick={onResetOverview}
          className="flex items-center gap-2 text-xs font-medium text-[#16233a] hover:text-[#16233a] transition-colors whitespace-nowrap pe-3 cursor-pointer"
        >
          <MapPin className="h-3.5 w-3.5 text-[#5b6b82]" />
          <span>{locationLabel || t.locationCapsule}</span>
        </button>

        <span className="h-4 w-px bg-[#16233a]/14" aria-hidden="true" />

        <div className="flex items-center gap-0.5 px-2" role="group" aria-label={t.duration}>
          <button
            type="button"
            onClick={() => onTravelModeChange('DRIVING')}
            aria-pressed={travelMode === 'DRIVING'}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              travelMode === 'DRIVING'
                ? 'bg-[#16233a]/14 text-[#16233a]'
                : 'text-[#5b6b82] hover:text-[#16233a]'
            }`}
          >
            {t.driving}
          </button>
          <button
            type="button"
            onClick={() => onTravelModeChange('WALKING')}
            aria-pressed={travelMode === 'WALKING'}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              travelMode === 'WALKING'
                ? 'bg-[#16233a]/14 text-[#16233a]'
                : 'text-[#5b6b82] hover:text-[#16233a]'
            }`}
          >
            {t.walking}
          </button>
        </div>

        <span className="h-4 w-px bg-[#16233a]/14" aria-hidden="true" />

        <button
          type="button"
          onClick={onOpenRouteDrawer}
          className="px-3 text-xs text-[#5b6b82] hover:text-[#16233a] tabular-nums whitespace-nowrap cursor-pointer"
        >
          {clinicCount > 0
            ? lang === 'ar'
              ? `${clinicCount} ${t.clinicCount}`
              : `${clinicCount} ${t.clinicPinLabel}`
            : t.navClinics}
        </button>

        {/* Iconic Ehgezly circular coral action button inside the floating bar */}
        <button
          type="button"
          onClick={onLocateClick}
          disabled={locating}
          title={t.locateMe}
          aria-label={t.locateMe}
          className="ms-1 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#4c3f7d] hover:bg-[#4c3f7d] disabled:opacity-65 text-[#16233a] shadow-[0_6px_18px_rgba(76,63,125,0.40)] transition-transform active:scale-95 shrink-0 cursor-pointer"
        >
          {locating ? (
            <div className="h-3.5 w-3.5 rounded-full border-2 border-[#16233a]/40 border-t-white animate-spin" />
          ) : (
            <Search className="h-3.5 w-3.5" strokeWidth={2.4} />
          )}
        </button>
      </div>

      {/* Right Compact Controls (clean Ehgezly chrome — no duplicate button on desktop) */}
      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleLang}
          className="inline-flex h-11 w-11 sm:h-11 sm:w-auto sm:px-3.5 items-center justify-center gap-1.5 rounded-full bg-[#ffffff]/76 backdrop-blur-2xl border border-[#16233a]/14 text-xs font-medium text-[#33415c] hover:bg-[#16233a]/14 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
          aria-label={lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
        >
          <Globe className="h-3.5 w-3.5 text-[#5b6b82]" />
          <span className="hidden sm:inline">{lang === 'ar' ? t.switchToEn : t.switchToAr}</span>
        </button>

        <button
          type="button"
          onClick={onLocateClick}
          disabled={locating}
          className="md:hidden inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#ffffff]/82 backdrop-blur-2xl border border-[#16233a]/14 hover:bg-[#16233a]/12 text-[#16233a] px-3 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#4c3f7d] text-white shrink-0">
            <Navigation className={`h-2.5 w-2.5 ${locating ? 'animate-pulse' : ''}`} />
          </span>
          <span>{locating ? t.locating : t.drawRoute}</span>
        </button>
      </div>
    </header>
  );
}
