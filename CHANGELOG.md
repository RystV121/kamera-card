# Zmiany

### 1.5.0
- Naprawione: w oknie kamery i w widoku całości obraz na żywo nie startował w nowszych wersjach Home Assistant (zostawała ostatnia klatka).
- Podgląd z klatek strumienia: `snapshot: stream`. Co `refresh` sekund karta na chwilę włącza strumień, bierze jedną klatkę i go wyłącza. Dla kamer, które nie dają zdjęć (np. część Dahua). Ciągły obraz na żywo jest dopiero w oknie kamery.
- Gdy zdjęć nie da się pobrać, ten tryb włącza się sam (w 1.4.0 włączał się ciągły obraz na żywo).
- Znaczek w oknie pokazuje „NA ŻYWO” dopiero, gdy obraz naprawdę ruszy; wcześniej „ŁĄCZENIE…”.

### 1.4.0
- Podgląd na żywo na karcie: `live: true` (także w konfiguratorze). Dla kamer, które nie oddają zdjęć do Home Assistant, np. części modeli Dahua.
- Bez tej opcji karta i widok całości same przechodzą na obraz na żywo, gdy zdjęć nie da się pobrać.
- W widoku całości `live: true` można ustawić też dla pojedynczej kamery.
- Strumienie działają tylko dla kamer widocznych na ekranie i zatrzymują się, gdy otwarte jest okno kamery.
- Napis „Ładowanie obrazu…” zamiast czarnego pola; wolne kamery nie dostają nakładających się zapytań o zdjęcia.

### 1.3.3
- Widok całości: układ siatki dla pionu i poziomu liczony raz przy otwarciu i przełączany przez CSS (`@media (orientation)` + container queries). Obrót działa natychmiast – wcześniej na iPhonie układ „spóźniał się” o jeden obrót (pion wyglądał jak poziom i odwrotnie).

### 1.3.2
- Widok całości: poprawne przeliczanie siatki po obróceniu telefonu (iOS podaje nowe wymiary z opóźnieniem – przeliczanie kilka razy + ResizeObserver).
- Po obrocie zostaje ta sama strona, bez przeskakiwania.

### 1.3.1
- Widok całości: kamery wypełniają cały ekran w pionie i w poziomie (obraz lekko przycięty po bokach). Opcja `fill: false` przywraca pełny kadr z marginesami.
- Telefon poziomo: pasek z X i kropki stron leżą na obrazie, żeby kamery miały całą wysokość ekranu.

### 1.3.0
- Nowa karta `custom:kamera-grid-card` – przycisk „Widok całości”, który otwiera na pełnym ekranie siatkę wszystkich kamer.
- Po 4 kamery na stronę (do wyboru 1/2/4/6/9), strony przewijane palcem w bok, kropki i licznik stron, X w lewym górnym rogu.
- Stuknięcie kafla otwiera tę kamerę na żywo (z bramami, jeśli są przypisane); zamknięcie wraca do siatki.
- Ramka pomarańczowa/czerwona na kaflach z bramami, czerwona ikona przycisku, gdy któraś brama jest otwarta.
- Konfigurator z listą kamer i zmianą kolejności strzałkami.

### 1.2.1
- Konfigurator: wpisywanie nazw nie chowa już klawiatury po każdej literze (formularz nie przebudowuje się przy zmianie).
- Konfigurator: nowo dodana, jeszcze pusta brama nie znika przy edycji innych pól.

### 1.2.0
- Własna nazwa każdej bramy na podglądzie i w oknie (`name`), zamiast nazwy z HA typu „Door 1”.
- Status w tej samej formie co w reszcie HA („Otwarto” / „Zamknięto”).
- Możliwość ukrycia statusu pojedynczej bramy na podglądzie (`show_status: false` przy bramie), przyciski zostają.

### 1.1.0
- Konfigurator wizualny.
- Kilka bram przy jednej kamerze (`covers`), statusy na podglądzie.
- Ramka pomarańczowa (część otwarta) / czerwona (wszystkie otwarte).
- `confirm_open`, wybór proporcji.

### 1.0.4
- Pełny ekran w aplikacji HA na iPhonie, układ poziomy bez przewijania.
