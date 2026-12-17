# EyeOnWater

EyeOnWater (Badger Meter) smart water meters: consumption and meter reading in Gladys.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **EyeOnWater** and click **Install**.
3. Wait for the container to start.

## Configuration

Open the **Configuration** tab and fill in: the portal (eyeonwater.com for the United States, eyeonwater.ca for Canada), the email and the password of your EyeOnWater account, and the refresh interval (meters report about once an hour). Save, then press **Test the connection**.

## Usage

Open **Devices**, then **Scan**: each water meter of your account is offered as a device with its meter reading in cubic meters (other units, such as gallons or cubic feet, are converted). Add it to a dashboard, or follow the history of the reading.

## Scenes and dashboards

- **Triggers**: _Meter reading changed_ (variables: reading and used volume since the last reading) and _EyeOnWater unreachable_ (login refused or service error).
- **Action**: _Refresh the water readings_ reads the meters now (outputs: number of meters, first reading).
- **Widget**: _Water meters_ shows the readings, the connection state and a refresh button.

## Notes

EyeOnWater has no public API: like the Home Assistant integration, this one signs in to the customer portal, so it needs the cloud and only works for utilities that use EyeOnWater (United States and Canada). The password is stored by Gladys as a secret and never logged.

## Help

Questions and bug reports: [GitHub issues](https://github.com/gboulvin/gladys-eyeonwater/issues).
