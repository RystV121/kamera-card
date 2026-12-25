<p align="center"><img src="logo.png" width="128" alt="Kamera Card"></p>

<h1 align="center">Kamera Card</h1>

<p align="center">
  <a href="https://github.com/RystV121/kamera-card/releases"><img src="https://img.shields.io/github/v/release/RystV121/kamera-card?label=wersja" alt="wersja"></a>
  <a href="https://hacs.xyz"><img src="https://img.shields.io/badge/HACS-Custom-41BDF5.svg" alt="HACS"></a>
</p>

Karta kamery do Home Assistant: podgląd odświeżany co kilka sekund, a po stuknięciu okno z obrazem na żywo, pełnym ekranem, PiP, dźwiękiem i sterowaniem bramami. Nie wymaga browser_mod.

## Instalacja (HACS)
1. HACS → ⋮ → **Niestandardowe repozytoria** → wklej adres tego repozytorium, typ **Dashboard** → Dodaj.
2. Wyszukaj **Kamera Card** → **Pobierz**.
3. Odśwież stronę (w aplikacji: Ustawienia aplikacji → Debugowanie → wyczyść pamięć podręczną).

HACS sam dodaje zasób `/hacsfiles/kamera-card/kamera-card.js`.

## Użycie
Dodaj kartę → **Kamera – podgląd i okno na żywo**. Wszystko ustawisz w edytorze wizualnym. Możesz też użyć YAML:

```yaml
type: custom:kamera-card
entity: camera.wjazd
name: Wjazd
covers:
  - entity: cover.brama_wjazdowa
    name: Brama
  - entity: cover.brama_garazowa
    name: Garaż
    show_status: false   # bez statusu na podglądzie, przyciski w oknie zostają
confirm_open: true
```

| Opcja | Domyślnie | Opis |
|---|---|---|
| `entity` | – | kamera (wymagane) |
| `name` | nazwa kamery | tytuł okna |
| `covers` | – | lista bram z przyciskami Otwórz / Zamknij; przy każdej `entity`, `name` (własna nazwa) i `show_status` (status na podglądzie, domyślnie `true`) |
| `alert` | `true` | ramka: pomarańczowa, gdy otwarta jest część bram, czerwona, gdy wszystkie |
| `show_status` | `true` | statusy bram na podglądzie (wyłącza wszystkie naraz) |
| `confirm_open` | `false` | pytanie przed otwarciem |
| `live` | `false` | podgląd na żywo zamiast zdjęć (np. kamery Dahua bez zdjęć). |
| `snapshot` | – | `stream` = podgląd z pojedynczych klatek strumienia co `refresh` s, dla kamer bez zdjęć. Włącza się też sam, gdy zdjęć nie da się pobrać |
| `refresh` | `10` | odświeżanie podglądu w sekundach |
| `aspect_ratio` | `16/9` | proporcje obrazu |
| `alert_entity` / `alert_ok` | – / `closed` | ramka zależna od dowolnej encji |

## Widok całości (siatka kamer)
Przycisk, który otwiera na pełnym ekranie siatkę wszystkich wybranych kamer. Kamery są po 4 na stronę, a strony przewija się palcem w bok. Stuknięcie kafla otwiera daną kamerę na żywo. Okno zamyka się X-em w lewym górnym rogu, nie trzeba robić osobnego dashboardu.

```yaml
type: custom:kamera-grid-card
name: Widok całości
icon: mdi:view-grid
cameras:
  - entity: camera.wjazd
    name: Wjazd
    covers:                 # opcjonalnie – przyciski bram po otwarciu kamery
      - entity: cover.brama_wjazdowa
        name: Brama
  - entity: camera.ogrod
    name: Ogród
  - camera.taras
per_page: 4                 # 1, 2, 4, 6, 9
columns: 0                  # 0 = automatycznie, albo 1/2/3
refresh: 2                  # odświeżanie obrazów w sekundach
live: false                 # obraz na żywo w siatce (tylko widoczna strona)
show_names: true
fill: true                  # kafle na cały ekran; false = pełny kadr z marginesami
```

## Uwagi (iPhone)
- W aplikacji HA pełny ekran działa jako powiększenie obrazu na cały ekran, bo iOS blokuje stronom prawdziwy pełny ekran.
- Suwak głośności pojawia się tylko tam, gdzie urządzenie na to pozwala. Na iPhonie jest tylko przycisk dźwięku.
- Obraz na żywo przez HLS startuje kilka sekund. Okno w tym czasie pokazuje ostatnią klatkę. Szybszy start daje WebRTC (go2rtc).

Historia zmian jest w [CHANGELOG.md](CHANGELOG.md).
