# Bdaylove Widget – wtyczka WordPress

Wstawia widgety bday.love na stronę WordPress i dodaje przyciski otwierające rezerwację urodzin. Wymaga WordPressa 6.3+ i PHP 7.4+.

## Instalacja

```bash
cd bdaylove-widget && npm ci && npm run plugin-zip
```

Powstały `bdaylove-widget.zip` wgraj w **Wtyczki → Dodaj nową → Wyślij wtyczkę**. Katalog `build/` nie jest w repozytorium, więc samo skopiowanie kodu nie wystarczy.

Następnie w **Ustawienia → Widget Bdaylove** wklej identyfikator albo cały kod widgetu z panelu partnera.

## Użycie

| Sposób | Przykład |
| --- | --- |
| Blok widgetu | „Widget Bday Love” |
| Blok przycisku | „Przycisk rezerwacji Bday Love” |
| Shortcode widgetu | `[bday-love type="booking" mode="inline" id=""]` |
| Shortcode przycisku | `[bday-love-button label="Zarezerwuj urodziny" id=""]` |
| Własny element | dowolny link, przycisk lub pozycja menu z klasą `trigger-bday-widget` |
| Menu klasycznego motywu | opcja „Przycisk „Rezerwuj” w menu” w ustawieniach |

- `type`: `booking`, `events`, `ticket`, `passes`, `room-rental`, `waiver`. Puste `id` oznacza identyfikator z ustawień; `waiver` ma własny i trzeba go podać.
- `mode`: `inline` (widget w treści) albo `modal` (sam przycisk).

## Jak działa przycisk

`embed.js` zamienia każdy `.bday-widget-container` na iframe. `assets/trigger.js` po kliknięciu `.trigger-bday-widget` używa widgetu rezerwacji, który już jest na stronie, albo dodaje ukryty, i wysyła do niego `BDAY_WIDGET_OPEN_CALENDAR`. Widget odpowiada `BDAY_WIDGET_OPEN_MODAL`, a `embed.js` pokazuje go na pełnym ekranie. Jeśli to się nie uda, klient trafia na stronę rezerwacji `/widget/<id>`.

Oba komunikaty są zdefiniowane w aplikacji bday.love; ich zmiana wymaga zmiany `trigger.js`.
