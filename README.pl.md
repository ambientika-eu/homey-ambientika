🌐 [EN](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md) · [DE](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.de.md) · [IT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.it.md) · [FR](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.fr.md) · [ES](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.es.md) · [NL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.nl.md) · **PL** · [PT](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.pt.md) · [SV](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sv.md) · [DA](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.da.md) · [CS](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.cs.md) · [SL](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.sl.md)

# Ambientika dla Homey

Aplikacja Homey dla zdecentralizowanych urządzeń wentylacyjnych z odzyskiem ciepła **Ambientika** (SMART, OFFICE). Każde urządzenie Twojego konta Ambientika staje się urządzeniem Homey. Opracowane i utrzymywane przez **Südwind GmbH** (SUEDWIND S.R.L.), Eppan, Południowy Tyrol, producenta Ambientika.

## Co otrzymujesz

- **Sterowanie:** włącz / wyłącz, tryb pracy, bieg wentylatora, próg wilgotności i czujnik zmierzchu
- **Czujniki:** temperatura i wilgotność, jakość powietrza, stan filtrów, alarm wilgotności, noc
- **Karty Flow:** wyzwalacze, warunki i akcje dla trybu pracy, biegu wentylatora, jakości powietrza, filtrów oraz nocy / dnia
- **Harmonogram tygodniowy:** czasy przełączania dla każdego dnia tygodnia, ustawiane w ustawieniach aplikacji

**Urządzenia sprzężone:** Slave pracuje z Masterem swojej strefy. Tryb pracy ustawia się na Masterze.

## Wymagania

- Homey Pro (2023 lub nowszy) albo Homey Pro mini, z Homey 12.2 lub nowszym
- Urządzenia są **skonfigurowane w aplikacji Ambientika** i tam działają.

## Instalacja

1. W Homey App Store wyszukaj **Ambientika** i zainstaluj aplikację.
2. Dodaj urządzenie, wybierz **Ambientika** i zaloguj się adresem e-mail i hasłem aplikacji Ambientika.

## Z chmurą lub bez

Urządzenia są odczytywane i sterowane przez chmurę Ambientika, z tym samym kontem co aplikacja Ambientika. Potrzebują swojego połączenia Wi-Fi, a połączenie z internetem jest wymagane. Od wersji 1.3.0 aplikacja działa także bez chmury: podczas dodawania urządzeń wpisz zamiast adresu e-mail adres swojego brokera MQTT, na przykład `mqtt://192.168.1.10` (jeśli broker wymaga logowania: `mqtt://user@192.168.1.10` i jego hasło). Aplikacja odczytuje urządzenia i steruje nimi przez ten broker.

Dla zaawansowanych użytkowników, którzy chcą być niezależni od naszych serwerów, jest [Ambientika Local App](https://github.com/ambientika-eu/ambientika-local-app): w trybie lokalnym urządzenia komunikują się bezpośrednio z Twoim serwerem domowym, całkowicie bez chmury. W tym celu ustaw w Local App `HA_DISCOVERY_PROFILE=addon`. Bez chmury działa z Home Assistant, Apple Home ([homebridge-ambientika](https://github.com/ambientika-eu/ambientika-mqtt-bridge/tree/main/homebridge-plugin)), Matter (Google Home, Amazon Alexa, SmartThings), Homey, Homematic IP, ioBroker, Node-RED, Loxone, openHAB i KNX.

## Więcej

- To jest skrócona instrukcja. Wszystkie ustawienia, wartości i pełne rozwiązywanie problemów znajdują się w [instrukcji po angielsku](https://github.com/ambientika-eu/homey-ambientika/blob/main/README.md).
- **Rzut mieszkania z przepływem powietrza:** bezpłatna [aplikacja internetowa Ambientika](https://app.ambientika.it) pokazuje urządzenia na Twoim własnym rzucie i powietrze przepływające między nimi. Logowanie odbywa się tym samym kontem Ambientika.
- Wsparcie: info@ambientika.eu · [www.ambientika.eu](https://www.ambientika.eu)
