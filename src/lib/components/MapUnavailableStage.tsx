import { KeyRound, ListFilter, MapPin } from 'lucide-react';
import type { ClinicPlace, Lang, PatientOrigin, RouteSummaryInfo, TravelModeKey } from '../types';
import type { Dictionary } from '../i18n';
import { placeAddress, placeName } from '../i18n';
import { PlacePreviewCard } from './PlacePreviewCard';

export interface MapUnavailableStageProps {
  lang: Lang;
  t: Dictionary;
  clinics: ClinicPlace[];
  /** False (default): only the selected clinic card. True: list all. */
  showAllPlaces: boolean;
  onSelectClinic: (clinic: ClinicPlace) => void;
  selectedClinic: ClinicPlace | null;
  routeSummary: RouteSummaryInfo | null;
  patientOrigin: PatientOrigin | null;
  travelMode: TravelModeKey;
  savedIds: Record<string, boolean>;
  onToggleSave: (id: string) => void;
  onOpenVisualModal: (clinic: ClinicPlace) => void;
  onRequestRouteForClinic: (clinic: ClinicPlace) => void;
  onBrowseClinics: () => void;
}

/**
 * No-key state. There is no illustrative map: the stage explains that the
 * live map needs a Google Maps key, while clinic search, the list, the
 * selected clinic card, and the labelled distance estimate keep working.
 */
export function MapUnavailableStage({
  lang,
  t,
  clinics,
  showAllPlaces,
  onSelectClinic,
  selectedClinic,
  routeSummary,
  patientOrigin,
  travelMode,
  savedIds,
  onToggleSave,
  onOpenVisualModal,
  onRequestRouteForClinic,
  onBrowseClinics,
}: MapUnavailableStageProps) {
  return (
    <section
      data-testid="map-unavailable"
      className="relative flex h-full w-full items-center justify-center overflow-hidden px-4 pb-40 pt-28 sm:pb-36"
    >
      <div className="w-full max-w-md rounded-[28px] border border-[#16233a]/10 bg-white/92 px-6 py-8 text-center shadow-[0_36px_90px_rgba(22,35,58,0.28)] backdrop-blur-2xl sm:px-8">
        <div
          aria-hidden="true"
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#16233a]/8 text-[#4c3f7d]"
        >
          <KeyRound className="h-6 w-6" />
        </div>
        <h2 className="font-display mt-5 text-xl font-bold text-[#16233a]">{t.mapUnavailableTitle}</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#5b6b82]">{t.mapUnavailableDesc}</p>
        <button
          type="button"
          onClick={onBrowseClinics}
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-[linear-gradient(135deg,#16233a,#4c3f7d)] text-white px-5 text-sm font-bold shadow-xl transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
        >
          <ListFilter className="h-4 w-4" aria-hidden="true" />
          <span>{t.browseClinics}</span>
        </button>
        {showAllPlaces && clinics.length > 0 && (
          <ul
            data-testid="all-places-list"
            className="mt-6 max-h-56 space-y-2 overflow-y-auto text-start"
          >
            {clinics.map((clinic) => {
              const isSelected = selectedClinic?.id === clinic.id;
              return (
                <li key={clinic.id}>
                  <button
                    type="button"
                    onClick={() => onSelectClinic(clinic)}
                    aria-pressed={isSelected}
                    className={`flex min-h-11 w-full items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-start transition cursor-pointer ${
                      isSelected
                        ? 'border-[#4c3f7d] bg-[#e8e4f2] text-[#16233a]'
                        : 'border-[#16233a]/14 bg-[#16233a]/6 text-[#16233a] hover:bg-[#16233a]/12'
                    }`}
                  >
                    <MapPin
                      className={`h-4 w-4 shrink-0 ${isSelected ? 'text-[#4c3f7d]' : 'text-[#4c3f7d]'}`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold">
                        {placeName(clinic, lang)}
                      </span>
                      <span
                        className={`block truncate text-xs ${isSelected ? 'text-[#5b6b82]' : 'text-[#5b6b82]'}`}
                      >
                        {placeAddress(clinic, lang)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {selectedClinic && (
        <PlacePreviewCard
          key={selectedClinic.id}
          clinic={selectedClinic}
          lang={lang}
          t={t}
          apiKey=""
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
    </section>
  );
}
