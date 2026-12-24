# Changelog

## Unreleased — 2026-12-24 (Mohamed's review edits)

### Removed
- The illustrative demo diorama stage (`DemoMapStage`), its projected
  pins, `projectPoints` helper/export and test, and the dark studio
  background image. Without a Google Maps key there is now a clean empty
  state explaining the map needs a key; clinic search, list, selected
  card, and the labelled distance estimate keep working.
- Dictionary keys renamed: `demoModeBadge/demoModeNotice/
  originSearchDemoNote` → `noKeyBadge/noKeyNotice/originSearchNoKeyNote`,
  plus new `mapUnavailableTitle/Desc`, `browseClinics`,
  `showAllPlaces`, `showSelectedOnly`.

### Added
- Clinic-only by default: only the selected/featured clinic pin shows on
  the map. «إظهار الكل» toggle reveals every place; props
  `showAllPlaces` / `defaultShowAllPlaces` / `onShowAllPlacesChange`,
  helper `visibleMapPlaces`, unit + smoke coverage.
- Ehgezly/Ondel theme as default (`theme.name: 'ehgezly'`): navy
  `#16233a`, violet `#4c3f7d`, lavender `#e8e4f2`, white rounded cards,
  navy→violet pill buttons, embedded Cairo font, CSS variables
  `--clinic-navy/--clinic-violet/--clinic-lavender/--clinic-accent`.
- Coordinate-accuracy test pinning the featured clinic to the exact
  original-repo pin `31.1679992, 31.7977545` (same as its Google Maps
  place link), unchanged by show-all. External source corroborates
  within ~8 m; live Places verification still needs a key.

## 1.0.0 — 2026-12-24

Enterprise refactor of the Al Gawabir Clinic Diorama Map into a reusable,
data-driven component ready to integrate into Ehgezly.

### Added
- `ClinicMap` library component (`src/lib`) with documented props:
  places/clinics, center, apiKey, mapId, locale/dir, theme, quickStarts,
  controlled selection, callbacks (select/route/origin/save/error),
  loading/error/retry states, and label overrides.
- Offline demo stage (removed in Unreleased above at Mohamed's request):
  originally an illustrative projected map without a Google Maps key.
- Localized place fields (`localizedName/Address/Subtitle`, `shortName`),
  clinic search with Arabic-aware filtering, host-provided quick starts
  that work offline, empty/loading/error overlays, quota banner.
- Library build (`bun run build:lib`): ESM + CSS + `.d.ts` types.
- 17 unit tests, ESLint (React Hooks), strict TypeScript, browser smoke
  test (`bun run smoke`), README (AR/EN), INTEGRATION.md, `.env.example`.

### Changed
- All clinic/city data moved out of the library into `src/demo/demoData.ts`;
  the component no longer discovers a hard-coded clinic via Places.
- Google Maps key comes only from props/environment; demo neighbours are
  clearly labelled demo points.
- Touch targets raised to 44px, focus-visible rings, Escape handling,
  reduced-motion support, lazy images, debounced search.

### Removed
- AI Studio leftovers: Gemini/Express/dotenv dependencies, `.gmp_cache`,
  console-error monkey patching, unbundled-asset copy hack, unused
  background image, `DEMO_MAP_ID`/attribution hard-codes.

### Not yet verified
- Live Google Maps mode with a real restricted key (satellite, Places,
  Routes, Street View) — code paths preserved and typed, needs a key test.
