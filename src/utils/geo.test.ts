import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDistanceMeters,
  formatDurationMillis,
  haversineDistanceMeters,
  sortClinicsByDistance,
  buildStaticSatelliteUrl,
  buildStreetViewStaticUrl,
  isQuotaError,
  buildGoogleMapsDirectionsUrl,
  serializeEndpointKey,
} from './geo';
import type { ClinicPlace } from '../types/clinic';

test('formatDistanceMeters formats meters and kilometers in AR and EN', () => {
  assert.equal(formatDistanceMeters(0, 'en'), '0 m');
  assert.equal(formatDistanceMeters(454, 'en'), '450 m');
  assert.equal(formatDistanceMeters(454, 'ar'), '450 م');
  assert.equal(formatDistanceMeters(3420, 'en'), '3.4 km');
  assert.equal(formatDistanceMeters(3420, 'ar'), '3.4 كم');
  assert.equal(formatDistanceMeters(18700, 'en'), '19 km');
  assert.equal(formatDistanceMeters(-5, 'en'), '0 m');
});

test('formatDurationMillis formats minutes and hours cleanly', () => {
  assert.equal(formatDurationMillis(0, 'en'), '< 1 min');
  assert.equal(formatDurationMillis(60000 * 14, 'en'), '14 min');
  assert.equal(formatDurationMillis(60000 * 14, 'ar'), '14 دقيقة');
  assert.equal(formatDurationMillis(60000 * 60, 'en'), '1 hr');
  assert.equal(formatDurationMillis(60000 * 95, 'en'), '1 hr 35 min');
  assert.equal(formatDurationMillis(60000 * 95, 'ar'), '1 س 35 د');
});

test('haversineDistanceMeters computes realistic Egypt delta distances', () => {
  const elManzala = { lat: 31.1583, lng: 31.9369 };
  const mansoura = { lat: 31.0409, lng: 31.3785 };
  const distance = haversineDistanceMeters(elManzala, mansoura);
  assert.ok(distance > 50000 && distance < 60000, `Expected ~55km, got ${distance}`);
  assert.equal(Math.round(haversineDistanceMeters(elManzala, elManzala)), 0);
});

test('sortClinicsByDistance puts primary first without origin, and sorts nearest with origin', () => {
  const clinics: ClinicPlace[] = [
    {
      id: 'far',
      displayName: 'Far Clinic',
      formattedAddress: 'Far',
      location: { lat: 31.0409, lng: 31.3785 },
      photos: [],
    },
    {
      id: 'primary',
      isPrimary: true,
      displayName: 'Primary Clinic',
      formattedAddress: 'Al Gawabir',
      location: { lat: 31.158, lng: 31.936 },
      photos: [],
    },
    {
      id: 'near',
      displayName: 'Near Clinic',
      formattedAddress: 'Near',
      location: { lat: 31.159, lng: 31.937 },
      photos: [],
    },
  ];

  const defaultOrder = sortClinicsByDistance(clinics, null);
  assert.equal(defaultOrder[0].id, 'primary');

  const sortedFromNear = sortClinicsByDistance(clinics, { lat: 31.1591, lng: 31.9371 });
  assert.equal(sortedFromNear[0].id, 'near');
  assert.equal(sortedFromNear[2].id, 'far');
  assert.ok((sortedFromNear[0].distanceFromPatientMeters ?? 9999) < 100);
});

test('buildStaticSatelliteUrl creates properly encoded Static Maps URL and guards empty key', () => {
  assert.equal(
    buildStaticSatelliteUrl({ location: { lat: 31.15, lng: 31.93 }, apiKey: '' }),
    ''
  );
  const url = buildStaticSatelliteUrl({
    location: { lat: 31.1583, lng: 31.9369 },
    apiKey: 'TEST_KEY',
    zoom: 18,
    width: 600,
    height: 360,
    maptype: 'hybrid',
  });
  assert.ok(url.startsWith('https://maps.googleapis.com/maps/api/staticmap?'));
  assert.ok(url.includes('center=31.1583%2C31.9369'));
  assert.ok(url.includes('maptype=hybrid'));
  assert.ok(url.includes('zoom=18'));
  assert.ok(url.includes('key=TEST_KEY'));
});

test('buildStreetViewStaticUrl normalizes heading and includes return_error_code', () => {
  const url = buildStreetViewStaticUrl({
    location: { lat: 31.1583, lng: 31.9369 },
    apiKey: 'TEST_KEY',
    heading: -30,
    pitch: 120,
    fov: 10,
  });
  assert.ok(url.startsWith('https://maps.googleapis.com/maps/api/streetview?'));
  assert.ok(url.includes('heading=330'));
  assert.ok(url.includes('pitch=90'));
  assert.ok(url.includes('fov=20'));
  assert.ok(url.includes('return_error_code=true'));
});

test('isQuotaError flags quota failures without false positives on ZERO_RESULTS', () => {
  assert.equal(isQuotaError({ status: 429 }), true);
  assert.equal(isQuotaError({ status: 'RESOURCE_EXHAUSTED' }), true);
  assert.equal(isQuotaError(new Error('OverQuotaMapError detected')), true);
  assert.equal(isQuotaError('OVER_QUERY_LIMIT'), true);
  assert.equal(isQuotaError('ZERO_RESULTS'), false);
  assert.equal(isQuotaError('NOT_FOUND'), false);
  assert.equal(isQuotaError(new Error('Network offline')), false);
  assert.equal(isQuotaError(null), false);
});

test('buildGoogleMapsDirectionsUrl and serializeEndpointKey behave deterministically', () => {
  const url = buildGoogleMapsDirectionsUrl(
    { lat: 31.1583, lng: 31.9369 },
    { lat: 31.0409, lng: 31.3785 },
    'WALKING'
  );
  assert.ok(url.includes('destination=31.1583%2C31.9369'));
  assert.ok(url.includes('origin=31.0409%2C31.3785'));
  assert.ok(url.includes('travelmode=walking'));

  assert.equal(serializeEndpointKey('  El Manzala  '), 'El Manzala');
  assert.equal(serializeEndpointKey({ lat: 31.1583123, lng: 31.9369456 }), '31.158312,31.936946');
  assert.equal(serializeEndpointKey(null), '');
});
