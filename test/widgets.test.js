import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { MeterService } from '../src/service.js';
import { WATER_METERS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig({ username: 'a@b.c', password: 'x' });
const widget = WIDGETS[WATER_METERS_WIDGET];

function setup() {
  const gladys = createFakeGladys();
  const client = { fetchMeters: async () => [{ id: 'A1', reading: 3, readAt: null }] };
  return { gladys, service: new MeterService(gladys, client) };
}

test('the widget content is valid, empty or filled', async () => {
  const { gladys, service } = setup();
  assert.deepEqual(validateWidgetContent(await widget.get(gladys, { service, config })), []);
  await service.refresh(config);
  const content = await widget.get(gladys, { service, config });
  assert.deepEqual(validateWidgetContent(content), []);
  const tile = content.components.find((c) => c.device_feature);
  const published = service.buildDevices().flatMap((d) => d.features.map((f) => f.external_id));
  assert.ok(published.includes(tile.device_feature));
});

test('an unconfigured integration shows a warning', async () => {
  const { gladys, service } = setup();
  const content = await widget.get(gladys, { service, config: normalizeConfig() });
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items[0].color, 'warning');
});

test('the refresh button reads the cloud and returns a toast', async () => {
  const { gladys, service } = setup();
  const toast = await widget.action(gladys, { actionKey: 'refresh', service, config });
  assert.equal(service.meters.size, 1);
  assert.ok(toast.en);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', service, config }), /Unknown/);
});

test('refreshWidgets nudges every widget', () => {
  const { gladys } = setup();
  refreshWidgets(gladys);
});
