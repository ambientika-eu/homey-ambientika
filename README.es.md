🌐 [EN](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md) · [DE](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.de.md) · [IT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.it.md) · [FR](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.fr.md) · **ES** · [NL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.nl.md) · [PL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pl.md) · [PT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pt.md) · [SV](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sv.md) · [DA](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.da.md) · [CS](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.cs.md) · [SL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sl.md)

# Ambientika para Homey

App de Homey para los equipos de ventilación descentralizada con recuperación de calor **Ambientika** (SMART, OFFICE). Cada equipo de su cuenta de Ambientika se convierte en un dispositivo de Homey. Desarrollado y mantenido por **Südwind GmbH** (SUEDWIND S.R.L.), Appiano, Tirol del Sur, el fabricante de Ambientika.

## Qué obtiene

- **Control:** encendido / apagado, modo de funcionamiento, velocidad del ventilador, umbral de humedad y sensor crepuscular
- **Sensores:** temperatura y humedad, calidad del aire, estado de los filtros, alarma de humedad, noche
- **Tarjetas Flow:** activadores, condiciones y acciones para modo de funcionamiento, velocidad del ventilador, calidad del aire, filtros y noche / día
- **Programa semanal:** horas de conmutación por día de la semana, ajustadas en los ajustes de la app

**Equipos acoplados:** un Slave funciona con el Master de su zona. Ajuste el modo de funcionamiento en el Master.

## Requisitos

- Homey Pro (2023 o posterior) o Homey Pro mini, con Homey 12.2 o posterior
- Los equipos están **configurados en la app Ambientika** y funcionan allí.

## Instalación

1. En la Homey App Store busque **Ambientika** e instale la app.
2. Añada un dispositivo, elija **Ambientika** e inicie sesión con el correo electrónico y la contraseña de la app Ambientika.

## Con o sin nube

Los equipos se leen y se controlan a través de la nube de Ambientika, con la misma cuenta que la app Ambientika. Necesitan su conexión Wi-Fi y hace falta una conexión a Internet. Desde la versión 1.3.0 la app también funciona sin la nube: al añadir los equipos, introduzca en lugar de la dirección de correo la dirección de su broker MQTT, por ejemplo `mqtt://192.168.1.10` (si el broker pide inicio de sesión: `mqtt://user@192.168.1.10` y su contraseña). La app lee y controla los equipos a través de ese broker.

Para los usuarios avanzados que quieren ser independientes de nuestros servidores existe la [Ambientika Local App](https://github.com/ambientika-eu/ambientika-local-app): en su modo local los equipos se comunican directamente con su servidor doméstico, completamente sin la nube. Para ello, configure `HA_DISCOVERY_PROFILE=addon` en la Local App. Sin la nube funciona con Home Assistant, Apple Home ([homebridge-ambientika](https://github.com/ambientika-eu/ambientika-mqtt-bridge/tree/main/homebridge-plugin)), Matter (Google Home, Amazon Alexa, SmartThings), Homey, Homematic IP, ioBroker, Node-RED, Loxone, openHAB y KNX.

## Más

- Esta es la guía breve. Todos los ajustes, los valores y la solución de problemas completa están en la [guía en inglés](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md).
- **Plano con el flujo de aire:** la [aplicación web Ambientika](https://app.ambientika.it), gratuita, muestra los equipos en su propio plano y el aire que se mueve entre ellos. Se accede con la misma cuenta de Ambientika.
- Soporte: info@ambientika.eu · [www.ambientika.eu](https://www.ambientika.eu)
