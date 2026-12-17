🌐 [EN](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md) · [DE](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.de.md) · [IT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.it.md) · **FR** · [ES](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.es.md) · [NL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.nl.md) · [PL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pl.md) · [PT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pt.md) · [SV](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sv.md) · [DA](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.da.md) · [CS](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.cs.md) · [SL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sl.md)

# Ambientika pour Homey

Application Homey pour les unités de ventilation décentralisée avec récupération de chaleur **Ambientika** (SMART, OFFICE). Chaque unité de votre compte Ambientika devient un appareil Homey. Développé et maintenu par **Südwind GmbH** (SUEDWIND S.R.L.), Appiano, Tyrol du Sud, le fabricant d'Ambientika.

## Ce que vous obtenez

- **Commande :** marche / arrêt, mode de fonctionnement, vitesse du ventilateur, seuil d'humidité et capteur crépusculaire
- **Capteurs :** température et humidité, qualité de l'air, état des filtres, alarme d'humidité, nuit
- **Cartes Flow :** déclencheurs, conditions et actions pour le mode de fonctionnement, la vitesse du ventilateur, la qualité de l'air, les filtres et nuit / jour
- **Programme hebdomadaire :** horaires de commutation par jour de la semaine, réglés dans les réglages de l'application

**Unités couplées :** un Slave fonctionne avec le Master de sa zone. Réglez le mode de fonctionnement sur le Master.

## Prérequis

- Homey Pro (2023 ou plus récent) ou Homey Pro mini, avec Homey 12.2 ou plus récent
- Les unités sont **configurées dans l'application Ambientika** et y fonctionnent.

## Installation

1. Dans le Homey App Store, recherchez **Ambientika** et installez l'application.
2. Ajoutez un appareil, choisissez **Ambientika** et connectez-vous avec l'adresse e-mail et le mot de passe de l'application Ambientika.

## Avec ou sans cloud

Les unités sont lues et commandées via le cloud Ambientika, avec le même compte que l'application Ambientika. Elles ont besoin de leur connexion Wi-Fi et une connexion Internet est nécessaire. Depuis la version 1.3.0, l'application fonctionne aussi sans cloud : lors de l'ajout des unités, saisissez à la place de l'adresse e-mail l'adresse de votre broker MQTT, par exemple `mqtt://192.168.1.10` (si le broker demande une connexion : `mqtt://user@192.168.1.10` et son mot de passe). L'application lit et commande alors les unités via ce broker.

Pour les utilisateurs avancés qui veulent être indépendants de nos serveurs, il y a l'[Ambientika Local App](https://github.com/ambientika-eu/ambientika-local-app) : dans son mode local, les unités communiquent directement avec votre serveur domestique, entièrement sans cloud. Pour cela, réglez `HA_DISCOVERY_PROFILE=addon` dans la Local App. Sans cloud, elle fonctionne avec Home Assistant, Apple Home ([homebridge-ambientika](https://github.com/ambientika-eu/ambientika-mqtt-bridge/tree/main/homebridge-plugin)), Matter (Google Home, Amazon Alexa, SmartThings), Homey, Homematic IP, ioBroker, Node-RED, Loxone, openHAB et KNX.

## En savoir plus

- Ceci est le guide abrégé. Tous les réglages, toutes les valeurs et le dépannage complet se trouvent dans le [guide en anglais](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md).
- **Plan avec le flux d'air :** l'[application web Ambientika](https://app.ambientika.it), gratuite, montre les unités sur votre propre plan et l'air qui circule entre elles. On s'y connecte avec le même compte Ambientika.
- Assistance : info@ambientika.eu · [www.ambientika.eu](https://www.ambientika.eu)
