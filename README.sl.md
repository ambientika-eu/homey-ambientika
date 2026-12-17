🌐 [EN](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md) · [DE](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.de.md) · [IT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.it.md) · [FR](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.fr.md) · [ES](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.es.md) · [NL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.nl.md) · [PL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pl.md) · [PT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pt.md) · [SV](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sv.md) · [DA](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.da.md) · [CS](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.cs.md) · **SL**

# Ambientika za Homey

Aplikacija Homey za decentralne prezračevalne naprave z rekuperacijo toplote **Ambientika** (SMART, OFFICE). Vsaka naprava vašega računa Ambientika postane naprava Homey. Razvija in vzdržuje **Südwind GmbH** (SUEDWIND S.R.L.), Eppan, Južna Tirolska, proizvajalec naprav Ambientika.

## Kaj dobite

- **Upravljanje:** vklop / izklop, način delovanja, stopnja ventilatorja, prag vlažnosti in senzor mraka
- **Senzorji:** temperatura in vlažnost zraka, kakovost zraka, stanje filtrov, alarm vlažnosti, noč
- **Kartice Flow:** sprožilci, pogoji in dejanja za način delovanja, stopnjo ventilatorja, kakovost zraka, filtre ter noč / dan
- **Tedenski urnik:** preklopni časi za vsak dan v tednu, nastavljeni v nastavitvah aplikacije

**Povezane naprave:** Slave deluje z napravo Master svojega območja. Način delovanja nastavite na napravi Master.

## Pogoji

- Homey Pro (2023 ali novejši) ali Homey Pro mini, s Homey 12.2 ali novejšim
- Naprave so **nastavljene v aplikaciji Ambientika** in tam delujejo.

## Namestitev

1. V trgovini Homey App Store poiščite **Ambientika** in namestite aplikacijo.
2. Dodajte napravo, izberite **Ambientika** in se prijavite z e-poštnim naslovom in geslom aplikacije Ambientika.

## Z oblakom ali brez njega

Naprave se berejo in upravljajo prek oblaka Ambientika, z istim računom kot aplikacija Ambientika. Potrebujejo svojo povezavo Wi-Fi, potrebna je tudi internetna povezava. Od različice 1.3.0 aplikacija deluje tudi brez oblaka: pri dodajanju naprav namesto e-poštnega naslova vnesite naslov svojega posrednika MQTT, na primer `mqtt://192.168.1.10` (če posrednik zahteva prijavo: `mqtt://user@192.168.1.10` in njegovo geslo). Aplikacija nato naprave bere in upravlja prek tega posrednika.

Za napredne uporabnike, ki želijo biti neodvisni od naših strežnikov, je na voljo [Ambientika Local App](https://github.com/ambientika-eu/ambientika-local-app): v lokalnem načinu naprave komunicirajo neposredno z vašim domačim strežnikom, povsem brez oblaka. V ta namen v Local App nastavite `HA_DISCOVERY_PROFILE=addon`. Brez oblaka deluje s Home Assistantom, Apple Home ([homebridge-ambientika](https://github.com/ambientika-eu/ambientika-mqtt-bridge/tree/main/homebridge-plugin)), Matter (Google Home, Amazon Alexa, SmartThings), Homey, Homematic IP, ioBrokerjem, Node-RED, Loxone, openHAB in KNX.

## Več

- To so kratka navodila. Vse nastavitve, vrednosti in celotno odpravljanje težav so v [angleških navodilih](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md).
- **Tloris s tokom zraka:** brezplačna [spletna aplikacija Ambientika](https://app.ambientika.it) prikazuje naprave na vašem tlorisu in zrak, ki se giblje med njimi. Prijavite se z istim računom Ambientika.
- Podpora: info@ambientika.eu · [www.ambientika.eu](https://www.ambientika.eu)
