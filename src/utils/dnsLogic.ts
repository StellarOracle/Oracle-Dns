export type DnsCategory = 'Global' | 'IranFriendly' | 'Custom';

export interface DnsPresetItem {
  id: string;
  name: string;
  subtitle: string;
  primaryIpv4: string;
  secondaryIpv4: string;
  primaryIpv6: string;
  secondaryIpv6: string;
  dohTemplate: string;
  category: DnsCategory;
  badgeText: string;
  accentHex: string;
  isFavorite: boolean;
  isCustom: boolean;
  latencyMs: number | null;
}

export interface AdapterItem {
  id: string;
  name: string;
  kind: 'Wi-Fi' | 'Ethernet';
  ipv4Address: string;
  ipv6Address: string;
  currentIpv4Dns: string[];
  currentIpv6Dns: string[];
  isDhcp: boolean;
}

export const INITIAL_ADAPTERS: AdapterItem[] = [
  {
    id: '{4D36E972-E325-11CE-BFC1-08002BE10318}',
    name: 'Wi-Fi',
    kind: 'Wi-Fi',
    ipv4Address: '192.168.1.42',
    ipv6Address: '2001:db8:85a3::42',
    currentIpv4Dns: [],
    currentIpv6Dns: [],
    isDhcp: true,
  },
  {
    id: '{7B91C2A0-14E2-4F8B-A19D-00155D010203}',
    name: 'Ethernet',
    kind: 'Ethernet',
    ipv4Address: '10.0.0.18',
    ipv6Address: '—',
    currentIpv4Dns: ['192.168.1.1'],
    currentIpv6Dns: [],
    isDhcp: true,
  },
];

export const BUILT_IN_PRESETS: DnsPresetItem[] = [
  {
    id: 'cloudflare',
    name: 'Cloudflare',
    subtitle: 'Fast privacy-first global DNS',
    primaryIpv4: '1.1.1.1',
    secondaryIpv4: '1.0.0.1',
    primaryIpv6: '2606:4700:4700::1111',
    secondaryIpv6: '2606:4700:4700::1001',
    dohTemplate: 'https://cloudflare-dns.com/dns-query',
    category: 'Global',
    badgeText: 'CF',
    accentHex: '#F59E0B',
    isFavorite: true,
    isCustom: false,
    latencyMs: null,
  },
  {
    id: 'google',
    name: 'Google Public DNS',
    subtitle: 'Reliable worldwide anycast DNS',
    primaryIpv4: '8.8.8.8',
    secondaryIpv4: '8.8.4.4',
    primaryIpv6: '2001:4860:4860::8888',
    secondaryIpv6: '2001:4860:4860::8844',
    dohTemplate: 'https://dns.google/dns-query',
    category: 'Global',
    badgeText: 'GG',
    accentHex: '#38BDF8',
    isFavorite: false,
    isCustom: false,
    latencyMs: null,
  },
  {
    id: 'quad9',
    name: 'Quad9',
    subtitle: 'Malware-blocking security DNS',
    primaryIpv4: '9.9.9.9',
    secondaryIpv4: '149.112.112.112',
    primaryIpv6: '2620:fe::fe',
    secondaryIpv6: '2620:fe::9',
    dohTemplate: 'https://dns.quad9.net/dns-query',
    category: 'Global',
    badgeText: 'Q9',
    accentHex: '#60A5FA',
    isFavorite: false,
    isCustom: false,
    latencyMs: null,
  },
  {
    id: 'opendns',
    name: 'OpenDNS',
    subtitle: 'Cisco phishing & threat shield',
    primaryIpv4: '208.67.222.222',
    secondaryIpv4: '208.67.220.220',
    primaryIpv6: '2620:119:35::35',
    secondaryIpv6: '2620:119:53::53',
    dohTemplate: 'https://doh.opendns.com/dns-query',
    category: 'Global',
    badgeText: 'OD',
    accentHex: '#FB923C',
    isFavorite: false,
    isCustom: false,
    latencyMs: null,
  },
  {
    id: 'adguard',
    name: 'AdGuard DNS',
    subtitle: 'Ad, tracker & telemetry blocking',
    primaryIpv4: '94.140.14.14',
    secondaryIpv4: '94.140.15.15',
    primaryIpv6: '2a10:50c0::ad1:ff',
    secondaryIpv6: '2a10:50c0::ad2:ff',
    dohTemplate: 'https://dns.adguard-dns.com/dns-query',
    category: 'Global',
    badgeText: 'AG',
    accentHex: '#34D399',
    isFavorite: false,
    isCustom: false,
    latencyMs: null,
  },
  {
    id: 'cleanbrowsing',
    name: 'CleanBrowsing',
    subtitle: 'Security & malicious domain filter',
    primaryIpv4: '185.228.168.9',
    secondaryIpv4: '185.228.169.9',
    primaryIpv6: '2a0d:2a00:1::2',
    secondaryIpv6: '2a0d:2a00:2::2',
    dohTemplate: 'https://doh.cleanbrowsing.org/doh/security-filter/',
    category: 'Global',
    badgeText: 'CB',
    accentHex: '#2DD4BF',
    isFavorite: false,
    isCustom: false,
    latencyMs: null,
  },
  {
    id: 'comodo',
    name: 'Comodo Secure',
    subtitle: 'Endpoint & malware DNS shield',
    primaryIpv4: '8.26.56.26',
    secondaryIpv4: '8.20.247.20',
    primaryIpv6: '',
    secondaryIpv6: '',
    dohTemplate: '',
    category: 'Global',
    badgeText: 'CM',
    accentHex: '#F87171',
    isFavorite: false,
    isCustom: false,
    latencyMs: null,
  },
  {
    id: 'shecan',
    name: 'Shecan',
    subtitle: 'Anti-sanction developer & cloud DNS',
    primaryIpv4: '178.22.122.100',
    secondaryIpv4: '185.51.200.2',
    primaryIpv6: '',
    secondaryIpv6: '',
    dohTemplate: 'https://free.shecan.ir/dns-query',
    category: 'IranFriendly',
    badgeText: 'SH',
    accentHex: '#22D3EE',
    isFavorite: true,
    isCustom: false,
    latencyMs: null,
  },
  {
    id: '403online',
    name: '403.online',
    subtitle: 'Developer tools & sanction bypass',
    primaryIpv4: '10.202.10.202',
    secondaryIpv4: '10.202.10.102',
    primaryIpv6: '',
    secondaryIpv6: '',
    dohTemplate: '',
    category: 'IranFriendly',
    badgeText: '403',
    accentHex: '#A78BFA',
    isFavorite: false,
    isCustom: false,
    latencyMs: null,
  },
  {
    id: 'electro',
    name: 'Electro',
    subtitle: 'Low-latency gaming & app resolver',
    primaryIpv4: '78.157.42.100',
    secondaryIpv4: '78.157.42.101',
    primaryIpv6: '',
    secondaryIpv6: '',
    dohTemplate: '',
    category: 'IranFriendly',
    badgeText: 'EL',
    accentHex: '#38BDF8',
    isFavorite: false,
    isCustom: false,
    latencyMs: null,
  },
  {
    id: 'radargame',
    name: 'Radar Game',
    subtitle: 'Optimized routing for online gaming',
    primaryIpv4: '10.202.10.10',
    secondaryIpv4: '10.202.10.11',
    primaryIpv6: '',
    secondaryIpv6: '',
    dohTemplate: '',
    category: 'IranFriendly',
    badgeText: 'RG',
    accentHex: '#4ADE80',
    isFavorite: false,
    isCustom: false,
    latencyMs: null,
  },
  {
    id: 'begzar',
    name: 'Begzar',
    subtitle: 'High-availability sanction bypass',
    primaryIpv4: '185.55.226.26',
    secondaryIpv4: '185.55.225.25',
    primaryIpv6: '',
    secondaryIpv6: '',
    dohTemplate: '',
    category: 'IranFriendly',
    badgeText: 'BG',
    accentHex: '#22D3EE',
    isFavorite: false,
    isCustom: false,
    latencyMs: null,
  },
  {
    id: 'pishgaman',
    name: 'Pishgaman',
    subtitle: 'Domestic ISP backbone DNS',
    primaryIpv4: '5.202.100.100',
    secondaryIpv4: '5.202.100.101',
    primaryIpv6: '',
    secondaryIpv6: '',
    dohTemplate: '',
    category: 'IranFriendly',
    badgeText: 'PG',
    accentHex: '#818CF8',
    isFavorite: false,
    isCustom: false,
    latencyMs: null,
  },
];

export function isValidIpv4(value: string): boolean {
  const trimmed = value.trim();
  const parts = trimmed.split('.');
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false;
    if (part.length > 1 && part.startsWith('0')) return false;
    const num = Number(part);
    return num >= 0 && num <= 255;
  });
}

export function isValidIpv6(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || !trimmed.includes(':')) return false;
  if ((trimmed.match(/::/g) ?? []).length > 1) return false;
  const segments = trimmed.split(':');
  if (segments.length < 3 || segments.length > 8) return false;
  return segments.every((seg) => seg === '' || /^[0-9a-fA-F]{1,4}$/.test(seg));
}

export function isValidDohUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateProfileInput(input: {
  name: string;
  primaryIpv4: string;
  secondaryIpv4: string;
  primaryIpv6: string;
  secondaryIpv6: string;
  dohTemplate: string;
}): string | null {
  if (!input.name.trim()) return 'Profile name is required.';
  if (!isValidIpv4(input.primaryIpv4)) return 'Enter a valid Primary IPv4 address.';
  if (input.secondaryIpv4.trim() && !isValidIpv4(input.secondaryIpv4)) {
    return 'Secondary IPv4 address is invalid.';
  }
  if (input.primaryIpv6.trim() && !isValidIpv6(input.primaryIpv6)) {
    return 'Primary IPv6 address is invalid.';
  }
  if (input.secondaryIpv6.trim() && !isValidIpv6(input.secondaryIpv6)) {
    return 'Secondary IPv6 address is invalid.';
  }
  if (!isValidDohUrl(input.dohTemplate)) {
    return 'DoH template must be a valid HTTPS URL.';
  }
  return null;
}

const DETERMINISTIC_LATENCIES: Record<string, number> = {
  cloudflare: 14,
  google: 21,
  quad9: 29,
  opendns: 34,
  adguard: 42,
  cleanbrowsing: 48,
  comodo: 54,
  shecan: 19,
  '403online': 24,
  electro: 27,
  radargame: 17,
  begzar: 31,
  pishgaman: 38,
};

export function measureDeterministicLatency(preset: DnsPresetItem): number {
  if (DETERMINISTIC_LATENCIES[preset.id] !== undefined) {
    return DETERMINISTIC_LATENCIES[preset.id];
  }
  let hash = 0;
  for (let i = 0; i < preset.primaryIpv4.length; i++) {
    hash = (hash * 31 + preset.primaryIpv4.charCodeAt(i)) % 95;
  }
  return 18 + hash;
}

export function findFastestPreset(presets: DnsPresetItem[]): DnsPresetItem | null {
  const withLatency = presets.filter((p) => p.latencyMs !== null);
  if (withLatency.length === 0) return null;
  return withLatency.reduce((best, curr) =>
    (curr.latencyMs ?? Infinity) < (best.latencyMs ?? Infinity) ? curr : best
  );
}
