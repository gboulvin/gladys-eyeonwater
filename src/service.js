// -----------------------------------------------------------------------------
// Meter service: one cloud read feeds every meter device.
//
// Gladys polls each device on its own, but the cloud answers for the whole
// account: `refresh` is shared and cached for `poll_frequency`, so N meters
// cost one sign-in per interval.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { hasCredentials } from './config.js';
import { AuthError } from './eyeonwater.js';

const logger = createLogger({ name: 'meters' });

export const DEVICE_TYPE = 'water-meter';
export const FEATURE_READING = 'reading';
export const READING_UPDATED_TRIGGER = 'reading_updated';
export const SYNC_FAILED_TRIGGER = 'sync_failed';
export const SCENE_TRIGGER_KEYS = [READING_UPDATED_TRIGGER, SYNC_FAILED_TRIGGER];

export class MeterService {
  constructor(gladys, client) {
    this.gladys = gladys;
    this.client = client;
    this.meters = new Map(); // meter id -> { id, reading, readAt }
    this.lastSync = null; // timestamp (ms) of the last successful read
    this.lastError = null; // message of the last failed read, null when fine
    this.attempt = null; // timestamp of the last try, successful or not
    this.pending = null;
  }

  ids(meterId) {
    return this.gladys.externalIds(DEVICE_TYPE, meterId);
  }

  buildDevice(meter) {
    const ids = this.ids(meter.id);
    return {
      name: `Water meter ${meter.id}`,
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Meter reading',
          external_id: ids.feature(FEATURE_READING),
          category: DEVICE_FEATURE_CATEGORIES.VOLUME_SENSOR,
          type: DEVICE_FEATURE_TYPES.VOLUME_SENSOR.DECIMAL,
          unit: DEVICE_FEATURE_UNITS.CUBIC_METER,
          min: 0,
          max: 100_000_000,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
      ],
    };
  }

  buildDevices() {
    return [...this.meters.values()].map((meter) => this.buildDevice(meter));
  }

  /** Meter id of a Gladys device, from its external id. */
  meterOf(device) {
    return [...this.meters.values()].find((m) => this.ids(m.id).device === device.external_id);
  }

  /**
   * Read the cloud (at most once per `poll_frequency` unless `force`), publish
   * the readings and fire the scene triggers. Concurrent calls share one read.
   * Resolves `true` when the cloud was read.
   */
  async refresh(config, { force = false } = {}) {
    if (!hasCredentials(config)) {
      this.lastError = 'credentials';
      return false;
    }
    const due = this.attempt === null || Date.now() - this.attempt >= config.poll_frequency * 1000;
    if (!force && !due) {
      return false;
    }
    this.pending ??= this.#read(config).finally(() => {
      this.pending = null;
    });
    return this.pending;
  }

  async #read(config) {
    this.attempt = Date.now();
    let meters;
    try {
      meters = await this.client.fetchMeters(config);
    } catch (err) {
      this.lastError = err instanceof AuthError ? 'credentials' : 'service';
      logger.warn(`Cloud read failed (${this.lastError}): ${err.message}`);
      await this.gladys
        .publishSceneEvent(SYNC_FAILED_TRIGGER, { reason: this.lastError })
        .catch((e) => logger.error('publishSceneEvent failed', e));
      throw err;
    }
    this.lastError = null;
    this.lastSync = Date.now();
    const states = [];
    const events = [];
    for (const meter of meters) {
      const previous = this.meters.get(meter.id);
      this.meters.set(meter.id, meter);
      const ids = this.ids(meter.id);
      states.push({
        device_feature_external_id: ids.feature(FEATURE_READING),
        state: meter.reading,
      });
      if (previous && meter.reading !== previous.reading) {
        events.push({
          device: ids.device,
          reading: meter.reading,
          delta: Math.round((meter.reading - previous.reading) * 1000) / 1000,
        });
      }
    }
    if (states.length > 0) {
      await this.gladys.publishStates(states);
    }
    for (const event of events) {
      await this.gladys
        .publishSceneEvent(READING_UPDATED_TRIGGER, event)
        .catch((e) => logger.error('publishSceneEvent failed', e));
    }
    return true;
  }
}
