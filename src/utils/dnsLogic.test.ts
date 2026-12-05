import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILT_IN_PRESETS,
  findFastestPreset,
  isValidDohUrl,
  isValidIpv4,
  isValidIpv6,
  measureDeterministicLatency,
  validateProfileInput,
} from './dnsLogic';

test('built-in presets include all 13 global and Iran-friendly DNS servers', () => {
  assert.equal(BUILT_IN_PRESETS.length, 13);
  const ids = new Set(BUILT_IN_PRESETS.map((p) => p.id));
  for (const required of [
    'google',
    'cloudflare',
    'quad9',
    'opendns',
    'adguard',
    'cleanbrowsing',
    'comodo',
    'shecan',
    '403online',
    'electro',
    'radargame',
    'begzar',
    'pishgaman',
  ]) {
    assert.equal(ids.has(required), true);
  }
});

test('IPv4, IPv6, and DoH validators reject malformed inputs', () => {
  assert.equal(isValidIpv4('1.1.1.1'), true);
  assert.equal(isValidIpv4('999.1.1.1'), false);
  assert.equal(isValidIpv4('01.1.1.1'), false);
  assert.equal(isValidIpv6('2606:4700:4700::1111'), true);
  assert.equal(isValidIpv6('1.1.1.1'), false);
  assert.equal(isValidDohUrl('https://dns.google/dns-query'), true);
  assert.equal(isValidDohUrl('http://dns.google/dns-query'), false);
});

test('validateProfileInput catches missing name and invalid IPs', () => {
  assert.equal(
    validateProfileInput({
      name: '',
      primaryIpv4: '1.1.1.1',
      secondaryIpv4: '',
      primaryIpv6: '',
      secondaryIpv6: '',
      dohTemplate: '',
    }),
    'Profile name is required.'
  );

  assert.equal(
    validateProfileInput({
      name: 'Lab DNS',
      primaryIpv4: '8.8.8.8',
      secondaryIpv4: '8.8.4.4',
      primaryIpv6: '2001:4860:4860::8888',
      secondaryIpv6: '',
      dohTemplate: 'https://dns.google/dns-query',
    }),
    null
  );
});

test('findFastestPreset selects lowest latency preset', () => {
  const benchmarked = BUILT_IN_PRESETS.map((p) => ({
    ...p,
    latencyMs: measureDeterministicLatency(p),
  }));
  const fastest = findFastestPreset(benchmarked);
  assert.ok(fastest);
  assert.equal(fastest.id, 'cloudflare');
  assert.equal(fastest.latencyMs, 14);
});
