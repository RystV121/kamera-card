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
| `refresh` | `10` | odświeżanie podglądu w sekundach |
| `aspect_ratio` | `16/9` | proporcje obrazu |
| `alert_entity` / `alert_ok` | – / `closed` | ramka zależna od dowolnej encji |

## Uwagi (iPhone)
- W aplikacji HA pełny ekran działa jako powiększenie obrazu na cały ekran, bo iOS blokuje stronom prawdziwy pełny ekran.
- Suwak głośności pojawia się tylko tam, gdzie urządzenie na to pozwala. Na iPhonie jest tylko przycisk dźwięku.
- Obraz na żywo przez HLS startuje kilka sekund. Okno w tym czasie pokazuje ostatnią klatkę. Szybszy start daje WebRTC (go2rtc).

Historia zmian jest w [CHANGELOG.md](CHANGELOG.md).
