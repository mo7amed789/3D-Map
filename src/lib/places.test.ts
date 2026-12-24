import test from 'node:test';
import assert from 'node:assert/strict';
import {
  estimateRoute,
  filterClinics,
  isValidLatLng,
  normalizePlaces,
  normalizeSearchText,
  placesCenter,
  visibleMapPlaces,
} from './geo';
import { COPY, placeName, resolveLabels } from './i18n';
import type { ClinicPlace } from './types';

const places: ClinicPlace[] = [
  {
    id: 'a',
    isPrimary: true,
    displayName: 'Alpha Clinic',
    localizedName: { ar: 'عيادة الألفا', en: 'Alpha Clinic' },
    formattedAddress: 'Main Street, Cairo',
    localizedAddress: { ar: 'الشارع الرئيسي، القاهرة' },
    location: { lat: 30.05, lng: 31.25 },
    types: ['medical_clinic'],
    photos: [],
  },
  {
    id: 'b',
    displayName: 'Beta Dental',
    localizedName: { ar: 'بيتا لطب الأسنان' },
    formattedAddress: 'Nile Road, Giza',
    location: { lat: 30.01, lng: 31.21 },
    types: ['dentist'],
    photos: [],
  },
];

test('normalizePlaces drops invalid, dedupes, guarantees photos', () => {
  const messy = [
    places[0]!,
    { ...places[0]!, displayName: 'Duplicate' },
    { ...places[1]!, id: 'bad', location: { lat: 999, lng: 0 } },
    { ...places[1]!, id: '', location: { lat: 30, lng: 31 } },
    { ...places[1]!, id: 'c', photos: undefined as unknown as [] },
  ];
  const result = normalizePlaces(messy);
  assert.deepEqual(
    result.map((p) => p.id),
    ['a', 'c']
  );
  assert.deepEqual(result[1]?.photos, []);
  assert.deepEqual(normalizePlaces(null), []);
  assert.deepEqual(normalizePlaces(undefined), []);
});

test('isValidLatLng bounds', () => {
  assert.equal(isValidLatLng({ lat: 31, lng: 32 }), true);
  assert.equal(isValidLatLng({ lat: 91, lng: 32 }), false);
  assert.equal(isValidLatLng({ lat: Number.NaN, lng: 32 }), false);
  assert.equal(isValidLatLng(null), false);
});

test('filterClinics searches Arabic, English, address, and types', () => {
  assert.equal(filterClinics(places, '').length, 2);
  assert.equal(filterClinics(places, 'alpha')[0]?.id, 'a');
  assert.equal(filterClinics(places, 'الالفا')[0]?.id, 'a');
  assert.equal(filterClinics(places, 'الأسنان')[0]?.id, 'b');
  assert.equal(filterClinics(places, 'dentist')[0]?.id, 'b');
  assert.equal(filterClinics(places, 'giza')[0]?.id, 'b');
  assert.equal(filterClinics(places, 'nonexistent').length, 0);
  assert.equal(normalizeSearchText('  عيادةُ الألفا '), 'عياده الالفا');
});

test('estimateRoute is flagged and mode-aware', () => {
  const origin = { lat: 30.06, lng: 31.26 };
  const driving = estimateRoute(origin, places[0]!, 'DRIVING', 'Home', 'Alpha Clinic');
  const walking = estimateRoute(origin, places[0]!, 'WALKING', 'Home', 'Alpha Clinic');
  assert.equal(driving.isEstimate, true);
  assert.ok(driving.distanceMeters > 1000);
  assert.ok(walking.durationMillis > driving.durationMillis);
  assert.equal(driving.destinationName, 'Alpha Clinic');
});

test('placesCenter prefers featured place', () => {
  assert.deepEqual(placesCenter(places), places[0]!.location);
  assert.equal(placesCenter([]), null);
});

test('i18n dictionaries have identical keys and label overrides merge', () => {
  assert.deepEqual(Object.keys(COPY.ar).sort(), Object.keys(COPY.en).sort());
  for (const value of Object.values(COPY.ar)) assert.equal(typeof value, 'string');
  const merged = resolveLabels('en', { appName: 'Ehgezly' });
  assert.equal(merged.appName, 'Ehgezly');
  assert.equal(merged.drawRoute, COPY.en.drawRoute);
  assert.equal(placeName(places[0]!, 'ar'), 'عيادة الألفا');
  assert.equal(placeName(places[1]!, 'en'), 'Beta Dental');
});

test('visibleMapPlaces defaults to the selected clinic only', () => {
  assert.deepEqual(visibleMapPlaces(places, places[1]!, false).map((p) => p.id), ['b']);
  assert.deepEqual(visibleMapPlaces(places, null, false).map((p) => p.id), ['a']);
  assert.deepEqual(visibleMapPlaces(places, places[1]!, true).map((p) => p.id), ['a', 'b']);
  assert.deepEqual(visibleMapPlaces([], null, false), []);
});
