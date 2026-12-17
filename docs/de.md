# EyeOnWater

EyeOnWater-Wasserzähler (Badger Meter): Zählerstand und Wasserverbrauch in Gladys.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **EyeOnWater** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und tragen Sie ein: das Portal (eyeonwater.com für die USA, eyeonwater.ca für Kanada), E-Mail und Passwort Ihres EyeOnWater-Kontos sowie das Aktualisierungsintervall (Zähler melden etwa stündlich). Speichern Sie und drücken Sie **Verbindung testen**.

## Verwendung

Öffnen Sie **Geräte** und dann **Suchen**: Jeder Wasserzähler Ihres Kontos wird als Gerät mit seinem Zählerstand in Kubikmetern angeboten (andere Einheiten wie Gallonen oder Kubikfuß werden umgerechnet). Fügen Sie ihn einem Dashboard hinzu oder verfolgen Sie den Verlauf.

## Szenen und Dashboards

- **Auslöser**: _Zählerstand geändert_ (Variablen: Zählerstand und Verbrauch seit dem letzten Stand) und _EyeOnWater nicht erreichbar_ (Anmeldung abgelehnt oder Dienstfehler).
- **Aktion**: _Wasserwerte aktualisieren_ liest die Zähler sofort aus (Ausgaben: Anzahl der Zähler, erster Stand).
- **Widget**: _Wasserzähler_ zeigt Zählerstände, Verbindungsstatus und einen Aktualisierungsknopf.

## Hinweise

EyeOnWater hat keine öffentliche API: Wie die Home-Assistant-Integration meldet sich diese am Kundenportal an. Sie benötigt daher die Cloud und funktioniert nur mit Versorgern, die EyeOnWater nutzen (USA und Kanada). Das Passwort speichert Gladys als Geheimnis und es wird nie protokolliert.

## Hilfe

Fragen und Fehler: [GitHub-Issues](https://github.com/gboulvin/gladys-eyeonwater/issues).
