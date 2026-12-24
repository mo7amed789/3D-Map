import {
  Building2,
  Camera,
  Compass,
  Info,
  Layers,
  Route as RouteIcon,
} from 'lucide-react';
import type { RailSection } from '../types/clinic';
import type { Dictionary } from '../utils/i18n';

interface LeftRailProps {
  t: Dictionary;
  activeSection: RailSection;
  onSelect: (section: RailSection) => void;
  hasRoute: boolean;
}

export function LeftRail({ t, activeSection, onSelect, hasRoute }: LeftRailProps) {
  const items: Array<{ id: RailSection; label: string; icon: typeof Compass; dot?: boolean }> = [
    { id: 'overview', label: t.navOverview, icon: Compass },
    { id: 'route', label: t.navRoute, icon: RouteIcon, dot: hasRoute },
    { id: 'clinics', label: t.navClinics, icon: Building2 },
    { id: 'visual', label: t.navVisual, icon: Camera },
    { id: 'layers', label: t.navLayers, icon: Layers },
    { id: 'info', label: t.navInfo, icon: Info },
  ];

  return (
    <nav
      aria-label="Map tools"
      className="pointer-events-auto flex flex-col gap-1.5 rounded-2xl bg-[#181512]/72 backdrop-blur-2xl border border-white/12 p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,244,228,0.12)]"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeSection === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            title={item.label}
            aria-label={item.label}
            aria-pressed={active}
            className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
              active
                ? 'bg-[#e05246] text-white shadow-[0_8px_24px_rgba(224,82,70,0.52)]'
                : 'text-[#c2b9af] hover:text-white hover:bg-white/10'
            }`}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.85} />
            {item.dot && !active && (
              <span
                aria-hidden="true"
                className="absolute top-2 end-2 h-1.5 w-1.5 rounded-full bg-[#e05246] shadow-[0_0_8px_#e05246]"
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}
