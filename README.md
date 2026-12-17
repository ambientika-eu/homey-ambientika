🌐 **EN** · [DE](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.de.md) · [IT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.it.md) · [FR](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.fr.md) · [ES](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.es.md) · [NL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.nl.md) · [PL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pl.md) · [PT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pt.md) · [SV](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sv.md) · [DA](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.da.md) · [CS](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.cs.md) · [SL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sl.md)

# Ambientika for Homey

Homey app for **Ambientika** decentralised ventilation units with heat recovery (SMART, OFFICE) by Südwind.

The app signs in to the Ambientika cloud with the e-mail address and password of the Ambientika app, the same way the app on your phone does. Every unit of the account becomes a Homey device.

## What it does

| In Homey | |
| --- | --- |
| On / off | Off is the mode Off; on returns to the last mode (Smart when there is none), or starts the current switch time of the weekly schedule |
| Operating mode | Smart, Auto, manual heat recovery, Night, Away, Surveillance, timed exhaust, exhaust, intake, flow Master → Slave, flow Slave → Master, Off |
| Fan speed | Low, Medium, High. In Smart, Auto, Night, Away and Surveillance the unit chooses the speed itself; a fixed speed switches it to manual heat recovery |
| Humidity level | Dry, Normal, Moist |
| Light sensor | Off, Low, High |
| Sensors | Temperature and humidity (checked for plausibility, and averaged over 30 minutes), air quality, filter status, humidity alarm, night detected by the light sensor |
| Maintenance | Reset the filter counter (Master); the reset is checked against the status the unit reports afterwards |

Flow cards: triggers for operating mode, air quality, filter status and night/day; conditions for operating mode, air quality, filter status, night and weekly schedule; actions for operating mode, fan speed, humidity level, light sensor, filter reset and starting/stopping the weekly schedule.

### Weekly schedule (since 1.2.0)

The weekly schedule of the Ambientika app ("Scheduled") runs in the Master unit; the cloud interface has no command to switch it on. So Homey keeps a weekly schedule of its own, set in the app settings (Homey: Apps › Ambientika › Configure): switch times per weekday, each with an operating mode and, where it applies, a fan speed and humidity level.

- Switching the unit **on** in Homey while the schedule is on starts the mode of the current switch time (instead of the last mode).
- While the unit runs, every switch time sends its mode. A mode changed by hand holds until the next switch time.
- A unit that is **off** stays off; switch times that pass meanwhile are skipped. Switched on outside Homey, it keeps its mode until the next switch time.
- A switch time holds until the next one, also across midnight and the week. Times are in the time zone of Homey.
- Flow cards: start the weekly schedule (switches the unit on), stop it (the unit keeps running), condition "the weekly schedule is on".

Use either this schedule or the one of the Ambientika app for a unit, not both.

A unit that runs as a **Slave** follows the Master of its zone. Homey shows its sensors and the mode of its Master; settings are changed at the Master.

The app follows the same rules as the [Ambientika MQTT Bridge](https://github.com/ambientika-eu/ambientika-mqtt-bridge) and the integration for Home Assistant, so all of them show the same values. A command stays shown until the unit reports it (up to two minutes); the cloud confirms that it took the command, the unit reports it a little later.

Languages: English, German, Dutch, Italian, French, Spanish, Danish, Swedish, Polish.

## Floor plan with live airflow

[![Ambientika web app: the air moving through your own floor plan](https://app.ambientika.it/static/mk/webapp-hero-en-v195.jpg)](https://app.ambientika.it/demo?lang=en)

The free [Ambientika web app](https://app.ambientika.it) shows the units on your own floor plan, with the air moving between them in the rhythm of heat recovery, and the NeuraCell-X cockpit for radon and dew point. It signs in with the same Ambientika account. Next to the Homey app it adds what Homey has no place for: the floor plan with the airflow, history, and access for family, tenants and guests.

On a Homey dashboard the view can stand as a tile: in the web app open **Settings → As a tile in your smart home**, create the link and enter it as the address of Homey's own web widget, for example `https://app.ambientika.it/e/YOUR-LINK?show=plan` (`?show=nc` shows NeuraCell-X only, `&lang=de` sets the language). The link shows the view without sign-in and is view only: nothing can be operated through it. Whoever knows the link sees the view, so use it on your own dashboard only; you can make a new link or switch it off at any time.

No units yet? Try the [demo](https://app.ambientika.it/demo?lang=en), or watch the air move through your own floor plan in the [ventilation planner](https://app.ambientika.it/planer?lang=en) – both without sign-up.

## With or without the cloud

The app uses the Ambientika cloud, like the Ambientika app on your phone: the units need their Wi-Fi connection and Homey needs internet access. Since version 1.3.0 the app also works without the cloud: when you add the units, enter the address of your MQTT broker in place of the e-mail address, for example `mqtt://192.168.1.10` (if the broker asks for a login: `mqtt://user@192.168.1.10` and its password). The app then reads and controls the units through that broker.

For power users who want to be independent of our servers there is the [Ambientika Local App](https://github.com/ambientika-eu/ambientika-local-app): in its local mode the units talk directly to your home server, entirely without the cloud. Set `HA_DISCOVERY_PROFILE=addon` in the Local App for this. Without the cloud it works with Home Assistant, Apple Home ([homebridge-ambientika](https://github.com/ambientika-eu/ambientika-mqtt-bridge/tree/main/homebridge-plugin)), Matter (Google Home, Amazon Alexa, SmartThings), Homey, Homematic IP, ioBroker, Node-RED, Loxone, openHAB and KNX.

## Requirements

- Homey Pro (2023 or later) or Homey Pro mini, Homey 12.2 or later
- Ambientika SMART or OFFICE, set up in the Ambientika app and connected to the Wi-Fi

## Install

From the Homey App Store: search for **Ambientika**.

From this repository (developers):

```bash
npm install --global homey
git clone https://github.com/ambientika-eu/homey-ambientika.git
cd homey-ambientika
homey app install
```

## Development

```bash
node scripts/compose.js      # writes the compose files from scripts/texts.js
npx homey app validate --level publish
npm test                     # tests and simulations against a local stand-in of the Ambientika cloud
```

The texts of modes and sensors are the ones of the [Home Assistant integration](https://github.com/ambientika-eu/HomeAssistant-integration-for-Ambientika), so that the Ambientika app, Home Assistant and Homey use the same words.

## Support

info@ambientika.eu · https://www.ambientika.eu

Maintained by Südwind GmbH, the manufacturer of Ambientika. MIT License.
