export interface SubnetResult {
  valid: boolean;
  error?: string;
  network: string;
  broadcast: string;
  mask: string;
  wildcard: string;
  firstHost: string;
  lastHost: string;
  usableHosts: number;
  cidr: number;
  scope: string;
  binaryOctets: string[];
}

function intToIp(num: number): string {
  return [
    (num >>> 24) & 255,
    (num >>> 16) & 255,
    (num >>> 8) & 255,
    num & 255,
  ].join('.');
}

function ipToBinaryOctets(num: number): string[] {
  return [24, 16, 8, 0].map((shift) =>
    ((num >>> shift) & 255).toString(2).padStart(8, '0')
  );
}

function getIpScope(num: number): string {
  const o1 = (num >>> 24) & 255;
  const o2 = (num >>> 16) & 255;
  if (o1 === 10) return 'RFC 1918 Private';
  if (o1 === 172 && o2 >= 16 && o2 <= 31) return 'RFC 1918 Private';
  if (o1 === 192 && o2 === 168) return 'RFC 1918 Private';
  if (o1 === 127) return 'Loopback';
  if (o1 === 169 && o2 === 254) return 'Link-Local (APIPA)';
  return 'Public / Routable';
}

/**
 * Parses an IPv4/CIDR string (e.g. "10.24.1.64/26") and computes subnet boundaries.
 */
export function calculateSubnet(input: string): SubnetResult {
  const trimmed = input.trim();
  const parts = trimmed.split('/');
  if (parts.length !== 2) {
    return { valid: false, error: 'Use IPv4/CIDR format, e.g. 10.24.0.0/26' } as SubnetResult;
  }

  const octets = parts[0].split('.').map((o) => Number(o));
  const cidrRaw = parts[1].trim();
  const cidr = cidrRaw === '' ? NaN : Number(cidrRaw);

  if (
    octets.length !== 4 ||
    octets.some((o) => !Number.isInteger(o) || o < 0 || o > 255) ||
    parts[0].split('.').some((s) => s === '')
  ) {
    return { valid: false, error: 'Invalid IPv4 address' } as SubnetResult;
  }

  if (!Number.isInteger(cidr) || cidr < 0 || cidr > 32) {
    return { valid: false, error: 'CIDR prefix must be between /0 and /32' } as SubnetResult;
  }

  const ipInt =
    ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0;
  const maskInt = cidr === 0 ? 0 : (0xffffffff << (32 - cidr)) >>> 0;
  const wildcardInt = (~maskInt) >>> 0;
  const networkInt = (ipInt & maskInt) >>> 0;
  const broadcastInt = (networkInt | wildcardInt) >>> 0;

  let usableHosts = 0;
  let firstHost = intToIp(networkInt);
  let lastHost = intToIp(broadcastInt);

  if (cidr === 32) {
    usableHosts = 1;
  } else if (cidr === 31) {
    usableHosts = 2;
  } else {
    usableHosts = Math.max(0, Math.pow(2, 32 - cidr) - 2);
    firstHost = intToIp((networkInt + 1) >>> 0);
    lastHost = intToIp((broadcastInt - 1) >>> 0);
  }

  return {
    valid: true,
    network: intToIp(networkInt),
    broadcast: intToIp(broadcastInt),
    mask: intToIp(maskInt),
    wildcard: intToIp(wildcardInt),
    firstHost,
    lastHost,
    usableHosts,
    cidr,
    scope: getIpScope(networkInt),
    binaryOctets: ipToBinaryOctets(networkInt),
  };
}
