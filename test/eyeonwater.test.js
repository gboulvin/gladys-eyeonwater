import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AuthError, createClient, parseMeters, toCubicMeters } from '../src/eyeonwater.js';
import { normalizeConfig } from '../src/config.js';

const hit = (id, full_read, units) => ({
  _source: { meter: { meter_id: id }, register_0: { latest_read: { full_read, units } } },
});
const payload = (...hits) => ({ elastic_results: { hits: { hits } } });

test('toCubicMeters converts the portal units', () => {
  assert.equal(toCubicMeters(1000, 'GAL'), 3.785);
  assert.equal(toCubicMeters(100, 'CF'), 2.832);
  assert.equal(toCubicMeters(1, 'CCF'), 2.832);
  assert.equal(toCubicMeters(12.5, 'CM'), 12.5);
  assert.equal(toCubicMeters(2000, 'LITERS'), 2);
  assert.equal(toCubicMeters(1, 'furlong'), null);
  assert.equal(toCubicMeters('abc', 'GAL'), null);
});

test('parseMeters keeps the readable meters, in cubic meters', () => {
  const meters = parseMeters(payload(hit('A1', '2000', 'GAL'), hit('B2', '1', 'bogus')));
  assert.deepEqual(meters, [{ id: 'A1', reading: 7.571, readAt: null }]);
});

test('parseMeters rejects an unexpected answer', () => {
  assert.throws(() => parseMeters({ nope: true }), /Unexpected/);
});

// A fake portal: sign-in page, sign-in POST, search.
function fakePortal({ loginStatus = 302, searchBody = payload(hit('A1', '100', 'CF')) } = {}) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    calls.push({ url, init });
    const headers = new Headers();
    const reply = (status, body) => Object.assign(new Response(body, { status, headers }), {});
    if (url.endsWith('/account/signin') && !init.method) {
      headers.append('set-cookie', 'sid=abc; Path=/');
      return reply(200, '<input name="csrfToken" type="hidden" value="tok123">');
    }
    if (url.endsWith('/account/signin')) {
      return reply(loginStatus, '');
    }
    return reply(200, JSON.stringify(searchBody));
  };
  return { fetch, calls };
}

test('fetchMeters signs in with the csrf token and cookie, then reads the meters', async () => {
  const portal = fakePortal();
  const meters = await createClient({ fetch: portal.fetch }).fetchMeters(
    normalizeConfig({ username: 'me@example.com', password: 'pw' }),
  );
  assert.deepEqual(meters, [{ id: 'A1', reading: 2.832, readAt: null }]);
  const login = portal.calls[1].init;
  assert.match(String(login.body), /csrfToken=tok123/);
  assert.match(login.headers.cookie, /sid=abc/);
  assert.match(portal.calls[2].init.headers.cookie, /sid=abc/);
});

test('a login that stays on the sign-in page is an AuthError', async () => {
  const portal = fakePortal({ loginStatus: 200 });
  await assert.rejects(
    createClient({ fetch: portal.fetch }).fetchMeters(
      normalizeConfig({ username: 'a', password: 'b' }),
    ),
    AuthError,
  );
});
