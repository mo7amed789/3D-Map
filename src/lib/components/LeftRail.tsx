import {
  Building2,
  Camera,
  Compass,
  Info,
  Layers,
  Route as RouteIcon,
} from 'lucide-react';
import type { RailSection } from '../types';
import type { Dictionary } from '../i18n';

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
      aria-label={t.mapTools}
      className="pointer-events-auto flex flex-col gap-1.5 rounded-2xl bg-[#ffffff]/72 backdrop-blur-2xl border border-[#16233a]/12 p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,244,228,0.12)]"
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
            className={`relative flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16233a]/40 ${
              active
                ? 'bg-[#4c3f7d] text-white shadow-[0_8px_24px_rgba(76,63,125,0.40)]'
                : 'text-[#5b6b82] hover:text-[#16233a] hover:bg-[#16233a]/10'
            }`}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.85} />
            {item.dot && !active && (
              <span
                aria-hidden="true"
                className="absolute top-2 end-2 h-1.5 w-1.5 rounded-full bg-[#4c3f7d] shadow-[0_0_8px_#4c3f7d]"
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}
