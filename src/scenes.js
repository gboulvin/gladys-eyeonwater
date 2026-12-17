import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Ask the cloud for fresh readings right now, whatever the refresh interval.
  async refresh_readings(gladys, { service, config }) {
    logger.info('Scene action refresh_readings');
    await service.refresh(config, { force: true });
    const first = [...service.meters.values()][0];
    return { meters: service.meters.size, reading: first?.reading ?? 0 };
  },
};
