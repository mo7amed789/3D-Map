import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_CENTER, demoPlaces } from './demoData';
import { visibleMapPlaces } from '../lib/geo';

// Exact pin supplied in the original repo (HEAD e5999d6,
// src/components/ClinicMapStage.tsx) and encoded in its Google Maps
// place link as !3d<lat>!4d<lng>. Do not "round" or move these.
const EXPECTED = { lat: 31.1679992, lng: 31.7977545 };

test('featured clinic keeps the exact original pin coordinates', () => {
  const featured = demoPlaces.find((p) => p.isPrimary);
  assert.ok(featured);
  assert.deepEqual(featured.location, EXPECTED);
  assert.deepEqual(DEMO_CENTER, EXPECTED);
  assert.ok(
    featured.googleMapsURI?.includes(`!3d${EXPECTED.lat}!4d${EXPECTED.lng}`),
    'Google Maps link must encode the same pin coordinates'
  );
});

test('default visible place is the clinic; show-all does not move it', () => {
  const featured = demoPlaces.find((p) => p.isPrimary)!;
  const only = visibleMapPlaces(demoPlaces, featured, false);
  assert.deepEqual(only.map((p) => p.id), [featured.id]);
  assert.deepEqual(only[0]!.location, EXPECTED);
  const all = visibleMapPlaces(demoPlaces, featured, true);
  assert.equal(all.length, demoPlaces.length);
  assert.deepEqual(all.find((p) => p.id === featured.id)!.location, EXPECTED);
});
