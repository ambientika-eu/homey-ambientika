🌐 [EN](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md) · [DE](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.de.md) · [IT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.it.md) · [FR](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.fr.md) · [ES](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.es.md) · [NL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.nl.md) · [PL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pl.md) · [PT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pt.md) · [SV](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sv.md) · [DA](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.da.md) · **CS** · [SL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sl.md)

# Ambientika pro Homey

Aplikace Homey pro decentrální větrací jednotky s rekuperací tepla **Ambientika** (SMART, OFFICE). Každá jednotka vašeho účtu Ambientika se stane zařízením Homey. Vyvíjí a spravuje **Südwind GmbH** (SUEDWIND S.R.L.), Eppan, Jižní Tyrolsko, výrobce Ambientika.

## Co získáte

- **Ovládání:** zapnuto / vypnuto, provozní režim, stupeň ventilátoru, práh vlhkosti a soumrakový senzor
- **Senzory:** teplota a vlhkost, kvalita vzduchu, stav filtrů, alarm vlhkosti, noc
- **Karty Flow:** spouštěče, podmínky a akce pro provozní režim, stupeň ventilátoru, kvalitu vzduchu, filtry a noc / den
- **Týdenní plán:** spínací časy pro každý den v týdnu, nastavené v nastavení aplikace

**Spřažené jednotky:** Slave běží s Masterem své zóny. Provozní režim nastavujte na Masteru.

## Předpoklady

- Homey Pro (2023 nebo novější) nebo Homey Pro mini, s Homey 12.2 nebo novějším
- Jednotky jsou **nastavené v aplikaci Ambientika** a fungují v ní.

## Instalace

1. V Homey App Store vyhledejte **Ambientika** a aplikaci nainstalujte.
2. Přidejte zařízení, zvolte **Ambientika** a přihlaste se e-mailovou adresou a heslem aplikace Ambientika.

## S cloudem nebo bez něj

Jednotky se čtou a ovládají přes cloud Ambientika, se stejným účtem jako aplikace Ambientika. Potřebují své připojení k Wi-Fi a je nutné připojení k internetu. Provoz bez cloudu zde není možný.

Pro pokročilé uživatele, kteří chtějí být nezávislí na našich serverech, je tu [Ambientika Local App](https://github.com/ambientika-eu/ambientika-local-app): v lokálním režimu komunikují jednotky přímo s vaším domácím serverem, zcela bez cloudu. Bez cloudu funguje s Home Assistant, Apple Home ([homebridge-ambientika](https://github.com/ambientika-eu/ambientika-mqtt-bridge/tree/main/homebridge-plugin)), ioBroker, Node-RED a Loxone.

## Další

- Toto je stručný návod. Všechna nastavení, hodnoty a úplné řešení potíží najdete v [anglickém návodu](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md).
- **Půdorys s prouděním vzduchu:** bezplatná [webová aplikace Ambientika](https://app.ambientika.it) ukazuje jednotky na vašem vlastním půdorysu a vzduch, který mezi nimi proudí. Přihlašuje se stejným účtem Ambientika.
- Podpora: info@ambientika.eu · [www.ambientika.eu](https://www.ambientika.eu)
