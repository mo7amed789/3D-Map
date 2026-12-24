import { Globe, MapPin, Navigation, Search } from 'lucide-react';
import type { Lang, TravelModeKey } from '../types/clinic';
import type { Dictionary } from '../utils/i18n';

interface TopBarProps {
  t: Dictionary;
  lang: Lang;
  onToggleLang: () => void;
  travelMode: TravelModeKey;
  onTravelModeChange: (mode: TravelModeKey) => void;
  onLocateClick: () => void;
  locating: boolean;
  clinicCount: number;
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
  onResetOverview,
  onOpenRouteDrawer,
}: TopBarProps) {
  return (
    <header className="relative z-30 flex items-center justify-between gap-2 sm:gap-6 px-3 sm:px-6 pt-3 sm:pt-5 pointer-events-none">
      {/* Left Brand Wordmark (mirrors Basalt top-left wordmark) */}
      <button
        type="button"
        onClick={onResetOverview}
        className="pointer-events-auto flex items-center gap-2.5 text-stone-100 hover:text-white transition-colors whitespace-nowrap min-w-0 shrink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-full px-1.5 py-1 cursor-pointer"
        aria-label={t.navOverview}
      >
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#e05246] text-white shadow-[0_8px_22px_rgba(224,82,70,0.48)]">
          <MapPin className="h-4 w-4" strokeWidth={2.2} />
        </span>
        <span className="font-display text-sm sm:text-lg font-bold tracking-tight truncate">
          {t.appName}
        </span>
      </button>

      {/* Center Frosted Search / Filter Capsule (exact Basalt top capsule with red circular button!) */}
      <div className="pointer-events-auto hidden md:flex items-center gap-1 rounded-full bg-[#1a1714]/82 backdrop-blur-2xl border border-white/14 ps-4 pe-1.5 py-1.5 shadow-[0_18px_42px_rgba(0,0,0,0.65)]">
        <button
          type="button"
          onClick={onResetOverview}
          className="flex items-center gap-2 text-xs font-medium text-[#f4f1ec] hover:text-white transition-colors whitespace-nowrap pe-3 cursor-pointer"
        >
          <MapPin className="h-3.5 w-3.5 text-[#a8a096]" />
          <span>{t.locationCapsule}</span>
        </button>

        <span className="h-4 w-px bg-white/14" aria-hidden="true" />

        <div className="flex items-center gap-0.5 px-2" role="group" aria-label={t.duration}>
          <button
            type="button"
            onClick={() => onTravelModeChange('DRIVING')}
            aria-pressed={travelMode === 'DRIVING'}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              travelMode === 'DRIVING'
                ? 'bg-white/14 text-white'
                : 'text-[#9e978e] hover:text-white'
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
                ? 'bg-white/14 text-white'
                : 'text-[#9e978e] hover:text-white'
            }`}
          >
            {t.walking}
          </button>
        </div>

        <span className="h-4 w-px bg-white/14" aria-hidden="true" />

        <button
          type="button"
          onClick={onOpenRouteDrawer}
          className="px-3 text-xs text-[#d6cfc7] hover:text-white tabular-nums whitespace-nowrap cursor-pointer"
        >
          {clinicCount > 0
            ? lang === 'ar'
              ? `${clinicCount} ${clinicCount >= 3 && clinicCount <= 10 ? 'عيادات' : 'عيادة'}`
              : `${clinicCount} ${t.clinicPinLabel}`
            : t.navClinics}
        </button>

        {/* Iconic Basalt circular coral action button inside the floating bar */}
        <button
          type="button"
          onClick={onLocateClick}
          disabled={locating}
          title={t.locateMe}
          aria-label={t.locateMe}
          className="ms-1 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#e05246] hover:bg-[#ec6155] disabled:opacity-65 text-white shadow-[0_6px_18px_rgba(224,82,70,0.5)] transition-transform active:scale-95 shrink-0 cursor-pointer"
        >
          {locating ? (
            <div className="h-3.5 w-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
          ) : (
            <Search className="h-3.5 w-3.5" strokeWidth={2.4} />
          )}
        </button>
      </div>

      {/* Right Compact Controls (clean Basalt chrome — no duplicate button on desktop) */}
      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleLang}
          className="inline-flex h-9 w-9 sm:h-10 sm:w-auto sm:px-3.5 items-center justify-center gap-1.5 rounded-full bg-[#1a1714]/76 backdrop-blur-2xl border border-white/14 text-xs font-medium text-[#e8e3dc] hover:bg-white/14 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
          aria-label={lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
        >
          <Globe className="h-3.5 w-3.5 text-[#c7bfb5]" />
          <span className="hidden sm:inline">{lang === 'ar' ? t.switchToEn : t.switchToAr}</span>
        </button>

        <button
          type="button"
          onClick={onLocateClick}
          disabled={locating}
          className="md:hidden inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1a1714]/82 backdrop-blur-2xl border border-white/14 hover:bg-white/12 text-white px-3 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#e05246] text-white shrink-0">
            <Navigation className={`h-2.5 w-2.5 ${locating ? 'animate-pulse' : ''}`} />
          </span>
          <span>{locating ? t.locating : t.drawRoute}</span>
        </button>
      </div>
    </header>
  );
}
