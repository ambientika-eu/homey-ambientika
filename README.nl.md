🌐 [EN](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md) · [DE](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.de.md) · [IT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.it.md) · [FR](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.fr.md) · [ES](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.es.md) · **NL** · [PL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pl.md) · [PT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pt.md) · [SV](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sv.md) · [DA](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.da.md) · [CS](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.cs.md) · [SL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sl.md)

# Ambientika voor Homey

Homey-app voor de decentrale ventilatie-units met warmteterugwinning van **Ambientika** (SMART, OFFICE). Elke unit van uw Ambientika-account wordt een Homey-apparaat. Ontwikkeld en onderhouden door **Südwind GmbH** (SUEDWIND S.R.L.), Eppan, Zuid-Tirol, de fabrikant van Ambientika.

## Wat u krijgt

- **Bediening:** aan / uit, bedrijfsmodus, ventilatorstand, vochtdrempel en schemersensor
- **Sensoren:** temperatuur en luchtvochtigheid, luchtkwaliteit, filterstatus, vochtalarm, nacht
- **Flow-kaarten:** triggers, voorwaarden en acties voor bedrijfsmodus, ventilatorstand, luchtkwaliteit, filter en nacht / dag
- **Weekschema:** schakeltijden per weekdag, ingesteld in de instellingen van de app

**Gekoppelde units:** een Slave werkt met de Master van zijn zone. Stel de bedrijfsmodus in op de Master.

## Voorwaarden

- Homey Pro (2023 of nieuwer) of Homey Pro mini, met Homey 12.2 of nieuwer
- De units zijn **ingesteld in de Ambientika-app** en werken daar.

## Installatie

1. Zoek in de Homey App Store naar **Ambientika** en installeer de app.
2. Voeg een apparaat toe, kies **Ambientika** en meld u aan met het e-mailadres en wachtwoord van de Ambientika-app.

## Met of zonder cloud

De units worden via de Ambientika-cloud uitgelezen en bestuurd, met hetzelfde account als de Ambientika-app. Ze hebben hun wifiverbinding nodig, en een internetverbinding is vereist. Sinds versie 1.3.0 werkt de app ook zonder cloud: vul bij het toevoegen van de units in plaats van het e-mailadres het adres van uw MQTT-broker in, bijvoorbeeld `mqtt://192.168.1.10` (vraagt de broker om een login: `mqtt://user@192.168.1.10` en het bijbehorende wachtwoord). De app leest en bedient de units dan via die broker.

Voor gevorderde gebruikers die onafhankelijk van onze servers willen zijn, is er de [Ambientika Local App](https://github.com/ambientika-eu/ambientika-local-app): in de lokale modus communiceren de units rechtstreeks met uw thuisserver, volledig zonder cloud. Stel daarvoor in de Local App `HA_DISCOVERY_PROFILE=addon` in. Zonder cloud werkt ze met Home Assistant, Apple Home ([homebridge-ambientika](https://github.com/ambientika-eu/ambientika-mqtt-bridge/tree/main/homebridge-plugin)), Matter (Google Home, Amazon Alexa, SmartThings), Homey, Homematic IP, ioBroker, Node-RED, Loxone, openHAB en KNX.

## Meer

- Dit is de korte handleiding. Alle instellingen, waarden en de volledige probleemoplossing staan in de [Engelse handleiding](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md).
- **Plattegrond met luchtstroom:** de gratis [Ambientika-webapp](https://app.ambientika.it) toont de units op uw eigen plattegrond en de lucht die ertussen stroomt. U meldt zich aan met hetzelfde Ambientika-account.
- Ondersteuning: info@ambientika.eu · [www.ambientika.eu](https://www.ambientika.eu)
