🌐 [EN](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md) · **DE** · [IT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.it.md) · [FR](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.fr.md) · [ES](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.es.md) · [NL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.nl.md) · [PL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pl.md) · [PT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pt.md) · [SV](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sv.md) · [DA](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.da.md) · [CS](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.cs.md) · [SL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sl.md)

# Ambientika für Homey

Homey-App für die dezentralen Lüftungsgeräte mit Wärmerückgewinnung von **Ambientika** (SMART, OFFICE). Jedes Gerät Ihres Ambientika-Kontos wird ein Homey-Gerät. Entwickelt und gepflegt von der **Südwind GmbH** (SUEDWIND S.R.L.), Eppan, Südtirol, dem Hersteller von Ambientika.

## Was Sie bekommen

- **Bedienung:** Ein / Aus, Betriebsart, Lüfterstufe, Feuchteschwelle und Dämmerungssensor
- **Sensoren:** Temperatur und Luftfeuchtigkeit, Luftqualität, Filterstatus, Feuchtealarm, Nacht
- **Flow-Karten:** Auslöser, Bedingungen und Aktionen für Betriebsart, Lüfterstufe, Luftqualität, Filter und Nacht / Tag
- **Wochenzeitplan:** Schaltzeiten je Wochentag, eingestellt in den Einstellungen der App

**Gekoppelte Geräte:** Ein Slave läuft mit dem Master seiner Zone. Stellen Sie die Betriebsart am Master ein.

## Voraussetzungen

- Homey Pro (2023 oder neuer) oder Homey Pro mini, mit Homey 12.2 oder neuer
- Die Geräte sind **in der Ambientika App eingerichtet** und laufen dort.

## Installation

1. Im Homey App Store nach **Ambientika** suchen und die App installieren.
2. Ein Gerät hinzufügen, **Ambientika** wählen und mit E-Mail-Adresse und Passwort der Ambientika App anmelden.

## Mit oder ohne Cloud

Die Geräte werden über die Ambientika Cloud gelesen und gesteuert, mit demselben Konto wie in der Ambientika App. Sie brauchen ihre WLAN-Verbindung, und eine Internetverbindung ist nötig. Seit Version 1.3.0 funktioniert die App auch ohne Cloud: Geben Sie beim Hinzufügen der Geräte statt der E-Mail-Adresse die Adresse Ihres MQTT-Brokers ein, zum Beispiel `mqtt://192.168.1.10` (verlangt der Broker eine Anmeldung: `mqtt://user@192.168.1.10` und dessen Passwort). Die App liest und steuert die Geräte dann über diesen Broker.

Für Power-User, die unabhängig von unseren Servern sein wollen, gibt es die [Ambientika Local App](https://github.com/ambientika-eu/ambientika-local-app): In ihrem lokalen Modus sprechen die Geräte direkt mit Ihrem Heimserver, komplett ohne Cloud. Stellen Sie dafür in der Local App `HA_DISCOVERY_PROFILE=addon` ein. Ohne Cloud funktioniert sie mit Home Assistant, Apple Home ([homebridge-ambientika](https://github.com/ambientika-eu/ambientika-mqtt-bridge/tree/main/homebridge-plugin)), Matter (Google Home, Amazon Alexa, SmartThings), Homey, Homematic IP, ioBroker, Node-RED, Loxone, openHAB und KNX.

## Mehr

- Dies ist die Kurzanleitung. Alle Einstellungen, Werte und die vollständige Fehlersuche stehen in der [englischen Anleitung](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md).
- **Grundriss mit Luftströmung:** Die kostenlose [Ambientika Web-App](https://app.ambientika.it) zeigt die Geräte im eigenen Grundriss und die Luft, die zwischen ihnen strömt. Angemeldet wird mit demselben Ambientika-Konto.
- Support: info@ambientika.eu · [www.ambientika.eu](https://www.ambientika.eu)
