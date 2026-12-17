// -----------------------------------------------------------------------------
// EyeOnWater (Badger Meter) cloud client.
//
// There is no official API: like the Home Assistant integration (pyonwater), it
// signs in to the customer web portal and reads the meter registers from its
// JSON search endpoint. The endpoints below are the only place that knows the
// portal: if the portal changes, fix them here. `fetch` is injectable so the
// tests never touch the network.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'eyeonwater' });

export const ENDPOINTS = {
  signin: '/account/signin',
  search: '/api/2/residential/new_search',
};

// Cubic meters per unit of the register, as the portal names them.
const CUBIC_METERS_PER_UNIT = {
  GAL: 0.003785411784,
  KGAL: 3.785411784,
  CF: 0.028316846592,
  CCF: 2.8316846592,
  HCF: 2.8316846592,
  CM: 1,
  M3: 1,
  L: 0.001,
};

const UNIT_ALIASES = {
  GALLON: 'GAL',
  GALLONS: 'GAL',
  CUBICFEET: 'CF',
  CUBICFOOT: 'CF',
  CUBICMETER: 'M3',
  CUBICMETERS: 'M3',
  LITER: 'L',
  LITERS: 'L',
  LITRE: 'L',
  LITRES: 'L',
};

export class AuthError extends Error {
  constructor(message = 'EyeOnWater refused the credentials') {
    super(message);
    this.name = 'AuthError';
  }
}

/** Convert a register value to cubic meters, or null for an unknown unit. */
export function toCubicMeters(value, unit) {
  const key = String(unit ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  const factor = CUBIC_METERS_PER_UNIT[UNIT_ALIASES[key] ?? key];
  const number = Number(value);
  if (factor === undefined || !Number.isFinite(number)) {
    return null;
  }
  return Math.round(number * factor * 1000) / 1000;
}

/**
 * Turn the portal search answer into `[{ id, reading, readAt }]` (reading in
 * cubic meters). Meters whose register cannot be read are skipped.
 */
export function parseMeters(payload) {
  const hits = payload?.elastic_results?.hits?.hits ?? payload?.hits?.hits;
  if (!Array.isArray(hits)) {
    throw new Error('Unexpected answer from EyeOnWater');
  }
  const meters = [];
  for (const hit of hits) {
    const source = hit?._source ?? {};
    const id = source.meter?.meter_id ?? source.meter?.meter_uuid;
    const latest = source.register_0?.latest_read;
    const reading = toCubicMeters(latest?.full_read, latest?.units ?? source.register_0?.units);
    if (id === undefined || reading === null) {
      logger.warn('Skipping a meter with an unreadable register');
      continue;
    }
    meters.push({ id: String(id), reading, readAt: latest.read_time ?? null });
  }
  return meters;
}

// Keep only the name=value part of every Set-Cookie header.
function cookiesOf(response, jar) {
  for (const line of response.headers.getSetCookie?.() ?? []) {
    const [pair] = line.split(';');
    const [name, ...rest] = pair.split('=');
    jar.set(name.trim(), rest.join('='));
  }
}

const cookieHeader = (jar) => [...jar].map(([name, value]) => `${name}=${value}`).join('; ');

export function createClient({ fetch: fetchImpl = fetch } = {}) {
  async function request(jar, url, init = {}) {
    const response = await fetchImpl(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(20_000),
      ...init,
      headers: { ...init.headers, cookie: cookieHeader(jar) },
    });
    cookiesOf(response, jar);
    return response;
  }

  async function signIn(config, jar) {
    const base = `https://${config.hostname}`;
    const page = await request(jar, base + ENDPOINTS.signin);
    const html = await page.text();
    const csrf = html.match(/name="csrfToken"[^>]*value="([^"]+)"/)?.[1] ?? '';
    const response = await request(jar, base + ENDPOINTS.signin, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        csrfToken: csrf,
        username: config.username,
        password: config.password,
      }),
    });
    // A refused login stays on the sign-in page (200); success redirects.
    if (response.status === 401 || response.status === 403 || response.status === 200) {
      throw new AuthError();
    }
    if (response.status >= 500) {
      throw new Error(`EyeOnWater answered HTTP ${response.status}`);
    }
  }

  return {
    /** Sign in and read every meter of the account. */
    async fetchMeters(config) {
      const jar = new Map();
      await signIn(config, jar);
      const response = await request(jar, `https://${config.hostname}${ENDPOINTS.search}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query: { query_string: { query: '*' } } }),
      });
      if (!response.ok) {
        throw new Error(`EyeOnWater answered HTTP ${response.status}`);
      }
      return parseMeters(await response.json());
    },
  };
}
