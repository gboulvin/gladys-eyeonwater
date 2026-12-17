// -----------------------------------------------------------------------------
// Entry point: SDK wiring only. Handlers are registered before connect().
// The Gladys supervisor provides GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN
// and GLADYS_INTEGRATION_SELECTOR; `new GladysIntegration()` reads them.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { hasCredentials, normalizeConfig } from './src/config.js';
import { createClient } from './src/eyeonwater.js';
import { MeterService } from './src/service.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const service = new MeterService(gladys, createClient());
let config = normalizeConfig();

const messages = {
  missing: {
    en: 'Fill in your EyeOnWater email and password first.',
    fr: "Renseignez d'abord l'e-mail et le mot de passe EyeOnWater.",
    de: 'Tragen Sie zuerst E-Mail und Passwort von EyeOnWater ein.',
    es: 'Introduzca primero el correo y la contraseña de EyeOnWater.',
  },
};

// Read the cloud, then tell Gladys which meters exist.
async function discover() {
  await service.refresh(config, { force: true });
  await gladys.publishDiscoveredDevices(service.buildDevices());
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> reading the account');
  await discover();
});

// One cloud read per interval feeds every meter; a failed read throws, so the
// poll is reported as failed and retried at the next one.
gladys.onPoll(async () => {
  await service.refresh(config);
});

gladys.onAction('test_connection', async () => {
  if (!hasCredentials(config)) {
    return messages.missing;
  }
  await service.refresh(config, { force: true });
  const count = service.meters.size;
  return {
    en: `Connection OK: ${count} meter(s) found.`,
    fr: `Connexion réussie : ${count} compteur(s) trouvé(s).`,
    de: `Verbindung erfolgreich: ${count} Zähler gefunden.`,
    es: `Conexión correcta: ${count} contador(es) encontrado(s).`,
  };
});

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, service, config }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, service, config }));
  gladys.onWidgetAction(widgetKey, (actionKey, params) =>
    widget.action(gladys, { actionKey, params, service, config }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  if (hasCredentials(config)) {
    await discover().catch((err) => logger.warn(`Discovery failed: ${err.message}`));
  }
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    if (hasCredentials(config)) {
      await discover().catch((err) => logger.warn(`Initial read failed: ${err.message}`));
    }
    refreshWidgets(gladys);
    await gladys.setConnectionStatus(hasCredentials(config) && service.lastError === null);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
      })
      .catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the EyeOnWater integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
