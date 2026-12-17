import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { AuthError } from '../src/eyeonwater.js';
import { MeterService, READING_UPDATED_TRIGGER, SYNC_FAILED_TRIGGER } from '../src/service.js';

const config = normalizeConfig({ username: 'a@b.c', password: 'x', poll_frequency: 900 });

function setup(readings) {
  const gladys = createFakeGladys();
  const queue = [...readings];
  const client = {
    calls: 0,
    async fetchMeters() {
      this.calls += 1;
      const next = queue.shift();
      if (next instanceof Error) throw next;
      return next;
    },
  };
  return { gladys, client, service: new MeterService(gladys, client) };
}

test('the meter device carries every mandatory feature field, in cubic meters', async () => {
  const { gladys, service } = setup([[{ id: 'A1', reading: 10, readAt: null }]]);
  await service.refresh(config);
  const [device] = service.buildDevices();
  assert.equal(device.external_id, gladys.externalIds('water-meter', 'A1').device);
  for (const feature of device.features) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.external_id} lacks ${key}`);
    }
    assert.equal(feature.unit, 'cubicmeter');
  }
  assert.equal(service.meterOf({ external_id: device.external_id }).id, 'A1');
});

test('a refresh publishes the readings, and fires reading_updated only on a change', async () => {
  const { gladys, service } = setup([
    [{ id: 'A1', reading: 10, readAt: null }],
    [{ id: 'A1', reading: 10, readAt: null }],
    [{ id: 'A1', reading: 10.25, readAt: null }],
  ]);
  await service.refresh(config);
  assert.equal(gladys.fake.states.at(-1).state, 10);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read has nothing to compare to');
  await service.refresh(config, { force: true });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'an unchanged reading fires nothing');
  await service.refresh(config, { force: true });
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, READING_UPDATED_TRIGGER);
  assert.equal(event.data.delta, 0.25);
  assert.equal(event.data.reading, 10.25);
});

test('the cloud is read once per interval, however many meters poll', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const { client, service } = setup([[{ id: 'A1', reading: 1, readAt: null }], [], []]);
  assert.equal(await service.refresh(config), true);
  assert.equal(await service.refresh(config), false);
  t.mock.timers.tick(899_000);
  assert.equal(await service.refresh(config), false);
  t.mock.timers.tick(2_000);
  assert.equal(await service.refresh(config), true);
  assert.equal(client.calls, 2);
});

test('a refused login fires sync_failed and is remembered', async () => {
  const { gladys, service } = setup([new AuthError()]);
  await assert.rejects(service.refresh(config), AuthError);
  assert.equal(service.lastError, 'credentials');
  assert.equal(gladys.fake.sceneEvents[0].key, SYNC_FAILED_TRIGGER);
  assert.equal(gladys.fake.sceneEvents[0].data.reason, 'credentials');
});

test('without credentials nothing is read', async () => {
  const { client, service } = setup([]);
  assert.equal(await service.refresh(normalizeConfig(), { force: true }), false);
  assert.equal(client.calls, 0);
});
