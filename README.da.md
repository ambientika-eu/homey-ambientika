🌐 [EN](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md) · [DE](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.de.md) · [IT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.it.md) · [FR](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.fr.md) · [ES](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.es.md) · [NL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.nl.md) · [PL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pl.md) · [PT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pt.md) · [SV](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sv.md) · **DA** · [CS](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.cs.md) · [SL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sl.md)

# Ambientika til Homey

Homey-app til **Ambientikas** decentrale ventilationsenheder med varmegenvinding (SMART, OFFICE). Hver enhed på din Ambientika-konto bliver en Homey-enhed. Udviklet og vedligeholdt af **Südwind GmbH** (SUEDWIND S.R.L.), Eppan, Sydtyrol, producenten af Ambientika.

## Det får du

- **Betjening:** tændt / slukket, driftstilstand, ventilatortrin, fugttærskel og skumringssensor
- **Sensorer:** temperatur og luftfugtighed, luftkvalitet, filterstatus, fugtalarm, nat
- **Flow-kort:** udløsere, betingelser og handlinger for driftstilstand, ventilatortrin, luftkvalitet, filter og nat / dag
- **Ugeplan:** skiftetider pr. ugedag, indstillet i appens indstillinger

**Koblede enheder:** en Slave kører sammen med zonens Master. Indstil driftstilstanden på Masteren.

## Forudsætninger

- Homey Pro (2023 eller nyere) eller Homey Pro mini, med Homey 12.2 eller nyere
- Enhederne er **sat op i Ambientika-appen** og virker der.

## Installation

1. Søg efter **Ambientika** i Homey App Store, og installer appen.
2. Tilføj en enhed, vælg **Ambientika**, og log ind med e-mailadresse og adgangskode til Ambientika-appen.

## Med eller uden cloud

Enhederne læses og styres via Ambientika-clouden, med samme konto som Ambientika-appen. De skal have deres Wi-Fi-forbindelse, og der kræves en internetforbindelse. Fra version 1.3.0 virker appen også uden cloud: når du tilføjer enhederne, angiver du adressen på din MQTT-broker i stedet for e-mailadressen, for eksempel `mqtt://192.168.1.10` (hvis brokeren kræver login: `mqtt://user@192.168.1.10` og dens adgangskode). Appen læser og styrer så enhederne via den broker.

Til avancerede brugere, der vil være uafhængige af vores servere, findes [Ambientika Local App](https://github.com/ambientika-eu/ambientika-local-app): i lokal tilstand kommunikerer enhederne direkte med din hjemmeserver, helt uden cloud. Indstil `HA_DISCOVERY_PROFILE=addon` i Local App til dette. Uden cloud virker den med Home Assistant, Apple Home ([homebridge-ambientika](https://github.com/ambientika-eu/ambientika-mqtt-bridge/tree/main/homebridge-plugin)), Matter (Google Home, Amazon Alexa, SmartThings), Homey, Homematic IP, ioBroker, Node-RED, Loxone, openHAB og KNX.

## Mere

- Dette er den korte vejledning. Alle indstillinger, værdier og den fulde fejlfinding står i den [engelske vejledning](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md).
- **Plantegning med luftstrøm:** den gratis [Ambientika-webapp](https://app.ambientika.it) viser enhederne på din egen plantegning og luften, der bevæger sig mellem dem. Du logger ind med den samme Ambientika-konto.
- Support: info@ambientika.eu · [www.ambientika.eu](https://www.ambientika.eu)
