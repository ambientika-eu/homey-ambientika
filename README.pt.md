🌐 [EN](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md) · [DE](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.de.md) · [IT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.it.md) · [FR](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.fr.md) · [ES](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.es.md) · [NL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.nl.md) · [PL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pl.md) · **PT** · [SV](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sv.md) · [DA](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.da.md) · [CS](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.cs.md) · [SL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sl.md)

# Ambientika para Homey

App Homey para as unidades de ventilação descentralizada com recuperação de calor **Ambientika** (SMART, OFFICE). Cada unidade da sua conta Ambientika torna-se um dispositivo Homey. Desenvolvido e mantido pela **Südwind GmbH** (SUEDWIND S.R.L.), Appiano, Tirol do Sul, o fabricante da Ambientika.

## O que obtém

- **Controlo:** ligar / desligar, modo de funcionamento, velocidade do ventilador, limiar de humidade e sensor crepuscular
- **Sensores:** temperatura e humidade, qualidade do ar, estado dos filtros, alarme de humidade, noite
- **Cartões Flow:** acionadores, condições e ações para modo de funcionamento, velocidade do ventilador, qualidade do ar, filtros e noite / dia
- **Programa semanal:** horas de comutação por dia da semana, definidas nas definições da app

**Unidades acopladas:** um Slave funciona com o Master da sua zona. Defina o modo de funcionamento no Master.

## Requisitos

- Homey Pro (2023 ou posterior) ou Homey Pro mini, com Homey 12.2 ou posterior
- As unidades estão **configuradas na app Ambientika** e funcionam nela.

## Instalação

1. Na Homey App Store procure **Ambientika** e instale a app.
2. Adicione um dispositivo, escolha **Ambientika** e inicie sessão com o endereço de e-mail e a palavra-passe da app Ambientika.

## Com ou sem cloud

As unidades são lidas e controladas através da cloud Ambientika, com a mesma conta da app Ambientika. Precisam da sua ligação Wi-Fi e é necessária uma ligação à Internet. A partir da versão 1.3.0 a app também funciona sem cloud: ao adicionar as unidades, introduza em vez do endereço de e-mail o endereço do seu broker MQTT, por exemplo `mqtt://192.168.1.10` (se o broker pedir início de sessão: `mqtt://user@192.168.1.10` e a respetiva palavra-passe). A app lê e controla as unidades através desse broker.

Para os utilizadores avançados que querem ser independentes dos nossos servidores existe a [Ambientika Local App](https://github.com/ambientika-eu/ambientika-local-app): no seu modo local as unidades comunicam diretamente com o seu servidor doméstico, totalmente sem cloud. Para isso, defina `HA_DISCOVERY_PROFILE=addon` na Local App. Sem cloud funciona com Home Assistant, Apple Home ([homebridge-ambientika](https://github.com/ambientika-eu/ambientika-mqtt-bridge/tree/main/homebridge-plugin)), Matter (Google Home, Amazon Alexa, SmartThings), Homey, Homematic IP, ioBroker, Node-RED, Loxone, openHAB e KNX.

## Mais

- Este é o guia resumido. Todas as definições, os valores e a resolução de problemas completa estão no [guia em inglês](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md).
- **Planta com o fluxo de ar:** a [aplicação web Ambientika](https://app.ambientika.it), gratuita, mostra as unidades na sua própria planta e o ar a circular entre elas. O acesso faz-se com a mesma conta Ambientika.
- Suporte: info@ambientika.eu · [www.ambientika.eu](https://www.ambientika.eu)
