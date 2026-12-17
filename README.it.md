🌐 [EN](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md) · [DE](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.de.md) · **IT** · [FR](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.fr.md) · [ES](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.es.md) · [NL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.nl.md) · [PL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pl.md) · [PT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pt.md) · [SV](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sv.md) · [DA](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.da.md) · [CS](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.cs.md) · [SL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sl.md)

# Ambientika per Homey

App Homey per le unità di ventilazione decentralizzata con recupero di calore **Ambientika** (SMART, OFFICE). Ogni unità del vostro account Ambientika diventa un dispositivo Homey. Sviluppato e mantenuto da **Südwind GmbH** (SUEDWIND S.R.L.), Appiano, Alto Adige, il produttore di Ambientika.

## Cosa si ottiene

- **Comandi:** acceso / spento, modalità di funzionamento, velocità del ventilatore, soglia di umidità e sensore crepuscolare
- **Sensori:** temperatura e umidità, qualità dell'aria, stato dei filtri, allarme umidità, notte
- **Schede Flow:** inneschi, condizioni e azioni per modalità di funzionamento, velocità del ventilatore, qualità dell'aria, filtri e notte / giorno
- **Programma settimanale:** orari di commutazione per ogni giorno della settimana, impostati nelle impostazioni dell'app

**Unità accoppiate:** uno Slave funziona con il Master della sua zona. Impostate la modalità di funzionamento sul Master.

## Requisiti

- Homey Pro (2023 o successivo) o Homey Pro mini, con Homey 12.2 o successivo
- Le unità sono **configurate nell'app Ambientika** e lì funzionano.

## Installazione

1. Nell'Homey App Store cercate **Ambientika** e installate l'app.
2. Aggiungete un dispositivo, scegliete **Ambientika** e accedete con indirizzo e-mail e password dell'app Ambientika.

## Con o senza cloud

Le unità vengono lette e comandate tramite il cloud Ambientika, con lo stesso account dell'app Ambientika. Hanno bisogno della loro connessione Wi-Fi ed è necessaria una connessione a Internet. Dalla versione 1.3.0 l'app funziona anche senza cloud: quando aggiungete le unità, inserite al posto dell'indirizzo e-mail l'indirizzo del vostro broker MQTT, ad esempio `mqtt://192.168.1.10` (se il broker richiede l'accesso: `mqtt://user@192.168.1.10` e la relativa password). L'app legge e comanda le unità tramite questo broker.

Per gli utenti esperti che vogliono essere indipendenti dai nostri server c'è la [Ambientika Local App](https://github.com/ambientika-eu/ambientika-local-app): nella sua modalità locale le unità comunicano direttamente con il vostro server di casa, completamente senza cloud. A tal fine impostate `HA_DISCOVERY_PROFILE=addon` nella Local App. Senza cloud funziona con Home Assistant, Apple Home ([homebridge-ambientika](https://github.com/ambientika-eu/ambientika-mqtt-bridge/tree/main/homebridge-plugin)), Matter (Google Home, Amazon Alexa, SmartThings), Homey, Homematic IP, ioBroker, Node-RED, Loxone, openHAB e KNX.

## Altro

- Questa è la guida breve. Tutte le impostazioni, i valori e la risoluzione dei problemi completa si trovano nella [guida in inglese](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md).
- **Planimetria con il flusso d'aria:** la [web app Ambientika](https://app.ambientika.it), gratuita, mostra le unità sulla vostra planimetria e l'aria che si muove tra di esse. Si accede con lo stesso account Ambientika.
- Assistenza: info@ambientika.eu · [www.ambientika.eu](https://www.ambientika.eu)
