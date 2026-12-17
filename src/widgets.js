import { WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { hasCredentials } from './config.js';
import { FEATURE_READING } from './service.js';

export const WATER_METERS_WIDGET = 'water_meters';
const ACTIONS = { REFRESH: 'refresh' };

const text = (en, fr, de, es) => ({ en, fr, de, es });

function connectionStatus(service, config) {
  if (!hasCredentials(config)) {
    return {
      value: text('Not configured', 'Non configuré', 'Nicht konfiguriert', 'Sin configurar'),
      color: WIDGET_COLORS.WARNING,
    };
  }
  if (service.lastError) {
    return {
      value:
        service.lastError === 'credentials'
          ? text('Login refused', 'Connexion refusée', 'Anmeldung abgelehnt', 'Acceso rechazado')
          : text('Service error', 'Erreur du service', 'Dienstfehler', 'Error del servicio'),
      color: WIDGET_COLORS.DANGER,
    };
  }
  return {
    value: text('Connected', 'Connecté', 'Verbunden', 'Conectado'),
    color: WIDGET_COLORS.SUCCESS,
  };
}

export const WIDGETS = {
  [WATER_METERS_WIDGET]: {
    async get(gladys, { service, config }) {
      const meters = [...service.meters.values()];
      return {
        ttl_seconds: 600,
        components: [
          ...meters.map((meter) => ({
            type: 'value',
            label: text(
              `Meter ${meter.id}`,
              `Compteur ${meter.id}`,
              `Zähler ${meter.id}`,
              `Contador ${meter.id}`,
            ),
            icon: 'droplet',
            device_feature: service.ids(meter.id).feature(FEATURE_READING),
          })),
          {
            type: 'status',
            items: [
              {
                label: text('EyeOnWater', 'EyeOnWater', 'EyeOnWater', 'EyeOnWater'),
                icon: 'cloud',
                ...connectionStatus(service, config),
              },
              {
                label: text('Meters', 'Compteurs', 'Zähler', 'Contadores'),
                icon: 'droplet',
                value: String(meters.length),
                color: WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          {
            type: 'button',
            label: text('Refresh', 'Actualiser', 'Aktualisieren', 'Actualizar'),
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, service, config }) {
      if (actionKey !== ACTIONS.REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      await service.refresh(config, { force: true });
      return text(
        'Readings updated',
        'Relevés mis à jour',
        'Werte aktualisiert',
        'Lecturas actualizadas',
      );
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
