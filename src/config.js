// Defaults mirror the `default` values of the manifest `config_schema`
// (test/manifest.test.js checks it). The raw config may carry strings.

export const HOSTNAMES = ['eyeonwater.com', 'eyeonwater.ca'];

export const DEFAULT_CONFIG = {
  hostname: 'eyeonwater.com',
  username: '',
  password: '',
  // Seconds between two calls to the cloud. Meters report about once an hour:
  // asking more often only hammers the service.
  poll_frequency: 3600,
};

export function normalizeConfig(raw = {}) {
  const hostname = HOSTNAMES.includes(raw.hostname) ? raw.hostname : DEFAULT_CONFIG.hostname;
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    hostname,
    username: String(raw.username ?? '').trim(),
    password: String(raw.password ?? ''),
    poll_frequency: Number.isFinite(frequency) ? frequency : DEFAULT_CONFIG.poll_frequency,
  };
}

export function hasCredentials(config) {
  return config.username !== '' && config.password !== '';
}
