import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { MeterService } from '../src/service.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig({ username: 'a@b.c', password: 'x' });

test('refresh_readings forces a read and returns the declared outputs', async () => {
  const gladys = createFakeGladys();
  const client = { fetchMeters: async () => [{ id: 'A1', reading: 42.5, readAt: null }] };
  const service = new MeterService(gladys, client);
  const outputs = await SCENE_ACTIONS.refresh_readings(gladys, { service, config });
  assert.deepEqual(outputs, { meters: 1, reading: 42.5 });
});
