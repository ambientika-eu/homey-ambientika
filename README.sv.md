🌐 [EN](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md) · [DE](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.de.md) · [IT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.it.md) · [FR](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.fr.md) · [ES](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.es.md) · [NL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.nl.md) · [PL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pl.md) · [PT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pt.md) · **SV** · [DA](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.da.md) · [CS](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.cs.md) · [SL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sl.md)

# Ambientika för Homey

Homey-app för **Ambientikas** decentrala ventilationsaggregat med värmeåtervinning (SMART, OFFICE). Varje aggregat i ditt Ambientika-konto blir en Homey-enhet. Utvecklad och underhållen av **Südwind GmbH** (SUEDWIND S.R.L.), Eppan, Sydtyrolen, tillverkaren av Ambientika.

## Det här får du

- **Styrning:** på / av, driftläge, fläktsteg, fukttröskel och skymningssensor
- **Sensorer:** temperatur och luftfuktighet, luftkvalitet, filterstatus, fuktlarm, natt
- **Flow-kort:** utlösare, villkor och åtgärder för driftläge, fläktsteg, luftkvalitet, filter och natt / dag
- **Veckoschema:** kopplingstider per veckodag, inställda i appens inställningar

**Kopplade aggregat:** en Slave arbetar tillsammans med zonens Master. Ställ in driftläget på Mastern.

## Förutsättningar

- Homey Pro (2023 eller senare) eller Homey Pro mini, med Homey 12.2 eller senare
- Aggregaten är **konfigurerade i Ambientika-appen** och fungerar där.

## Installation

1. Sök efter **Ambientika** i Homey App Store och installera appen.
2. Lägg till en enhet, välj **Ambientika** och logga in med e-postadress och lösenord för Ambientika-appen.

## Med eller utan moln

Aggregaten läses och styrs via Ambientikas moln, med samma konto som Ambientika-appen. De behöver sin Wi-Fi-anslutning, och en internetanslutning krävs. Det finns ingen drift utan moln här.

För avancerade användare som vill vara oberoende av våra servrar finns [Ambientika Local App](https://github.com/ambientika-eu/ambientika-local-app): i lokalt läge kommunicerar aggregaten direkt med din hemserver, helt utan moln. Utan moln fungerar den med Home Assistant, Apple Home ([homebridge-ambientika](https://github.com/ambientika-eu/ambientika-mqtt-bridge/tree/main/homebridge-plugin)), ioBroker, Node-RED och Loxone.

## Mer

- Det här är den korta guiden. Alla inställningar, värden och den fullständiga felsökningen finns i den [engelska guiden](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md).
- **Planritning med luftflöde:** den kostnadsfria [Ambientika-webbappen](https://app.ambientika.it) visar aggregaten på din egen planritning och luften som rör sig mellan dem. Du loggar in med samma Ambientika-konto.
- Support: info@ambientika.eu · [www.ambientika.eu](https://www.ambientika.eu)
