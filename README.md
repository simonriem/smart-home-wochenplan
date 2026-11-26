# Smart Home – Wochenplan-Dashboard

Zeigt den gemeinsamen Wochenplan der Kochbuch-Seite (bunkyo-kochbuch.vercel.app) schön auf dem Wand-Tablet (Querformat, Vollbild).
**Liest nur.** Am Projekt der Kochbuch-Seite (Supabase, GitHub, Vercel) wird nichts geändert.

## Was angezeigt wird
- Groß: das Gericht von heute (rundes Foto, Name, wer kocht, Gesamtzeit, kcal und Eiweiß, falls vorhanden).
- Unten: die nächsten drei Tage. Tippen auf einen Tag oder Wischen irgendwo auf dem Bildschirm holt ihn mit der Orbit-Animation nach vorn, nach 30 Sekunden geht es zurück.
- Pro Tag nur das erste Gericht, Notizen werden ignoriert. Ein leerer Tag zeigt „Noch nichts geplant“.
- Abends (ab 18 Uhr), wenn das heutige Gericht im rollierenden Plan schon gelöscht ist, wird „Morgen“ zum großen Gericht.
- Die Farbe des Bogens richtet sich nach der Ernährungsform: Fleisch korall, vegetarisch grün, vegan mint, Fisch blau.
- Tipp auf das Gericht (Teller, Titel oder „Rezept öffnen“) öffnet die Rezeptansicht mit Zutaten zum Abhaken, allen Schritten und dem Tipp.
- Im Kochmodus bleibt der Bildschirm an und hell: Die Seite stellt in Fully Kiosk Bildschirmschoner und Bildschirm-aus auf „nie“ und beim Verlassen zurück (braucht Fully PLUS mit „JavaScript-Schnittstelle aktivieren“).
- Portionen: In der Rezeptansicht lassen sich die Portionen mit − und + ändern (1–16). Die Zutatenmengen werden umgerechnet (Brüche wie ½ unter 10, g/ml als Dezimalzahl). Mengen im Text der Zubereitungsschritte bleiben unverändert, darauf weist ein Hinweis hin.
- Kochmodus: ein Schritt pro Bildschirm in großer Schrift. Weiter und zurück per Taste oder Wischen, die Zutaten lassen sich seitlich einblenden. Zeitangaben im Schritt („10 Minuten“) werden zu Timer-Knöpfen mit Countdown, Ton und Vibration.
- In der Rezeptansicht wechselt Wischen zum Rezept des nächsten bzw. vorigen Tages. Hat der Tag kein Rezept, schließt sich die Ansicht und das Dashboard zeigt den Tag. Im Kochmodus blättert Wischen die Schritte.
- „Im Kochbuch eintragen“ (leere Tage, Notizen) bzw. „Im Kochbuch ändern“ (Tage mit Gericht, auch in der Rezeptansicht) öffnet die Wochenplan-Seite der Website. Das Dashboard selbst schreibt nichts.

## Aufbau
```
Tablet (GitHub Pages)  --alle 5 Min., ?key=…-->  Edge Function "wochenplan" (Supabase, Projekt "The Perfect Gift")
                                                    |-- POST /api/admin/login         (Kochbuch, Passwort aus Secret)
                                                    |-- GET  /api/weekly-plan/load    (nur lesen)
                                                    '-- GET  /recipes/<slug>.json     (öffentliche Rezeptdateien)
Rezeptbilder lädt das Tablet direkt von bunkyo-kochbuch.vercel.app/recipes/images/…
```
- `supabase/functions/wochenplan/` – Edge Function (Deno) mit Tests (`deno test`).
- `web/` – Tablet-Seite (Vite, React, GSAP) mit Tests (`npm test`). Grundlage ist das „Dish Orbit Carousel“ von 21st.dev, die Schrift ist Outfit (OFL).

## Secrets der Edge Function (Supabase → The Perfect Gift → Edge Functions → Secrets)
| Name | Inhalt |
|---|---|
| `BUNKYO_PASSWORD` | Admin-Passwort der Kochbuch-Seite |
| `DASHBOARD_KEY` | zufälliger Schlüssel; derselbe steht in der Tablet-Adresse |

## Tablet-Adresse
`https://simonriem.github.io/smart-home-wochenplan/?key=<DASHBOARD_KEY>`
Einmal mit `?key=` öffnen. Danach speichert das Tablet den Schlüssel und entfernt ihn aus der Adresszeile.
Dann in Chrome über das Menü „App installieren“ wählen. Die App startet im Vollbild und im Querformat, und das Display bleibt an, solange sie offen ist.
Mit Beispieldaten ohne Schlüssel: `…/?demo=1`

## Hell und Dunkel
- Standard (`sonne`): Die Seite rechnet Sonnenauf- und -untergang für Kaiserslautern selbst aus. Dazwischen ist sie hell, sonst dunkel (warmes Braun-Anthrazit, Creme-Schrift, bernsteinfarbene Knöpfe). Das funktioniert auch in Fully Kiosk, dessen WebView den Dunkelmodus des Tablets nicht zuverlässig weitergibt.
- Andere Wahl: einmal `…/?theme=auto` (folgt dem Dunkelmodus des Geräts), `…/?theme=light` oder `…/?theme=dark` öffnen, zurück mit `…/?theme=sonne`. Das Tablet merkt sich die Wahl.
- Die Seite meldet `color-scheme`, damit die WebView nicht selbst umfärbt.

## Ruhe-Ansicht (Bildschirmschoner)
`…/?view=ruhe`: große Uhr, Datum, Wetter (Open-Meteo, Kaiserslautern), was es heute bzw. morgen gibt und die nächste Abholung je Tonne. Morgen fällige Tonnen werden hervorgehoben („Heute Abend rausstellen“). Hell/Dunkel wie das Dashboard, der Inhalt wandert alle paar Minuten ein Stück.
In Fully Kiosk als Bildschirmschoner-URL eintragen. Den Schlüssel kennt das Tablet schon, er muss dort nicht mit rein.

### Müll-Termine
- Quelle: Müllmax-Abfallkalender der Stadtbildpflege (ask.muellmax.de), iCal mit **Einzelterminen** und allen Abfallarten.
- Einlesen: `cd web && npm run muell -- /pfad/SK_Abfuhrtermine.ics` → `src/muell-termine.json` (nur Datum, Art und Rhythmus, keine Adresse). Danach bauen und `web/dist` nach `docs` kopieren.
- Welcher Rhythmus für unsere Tonnen gilt, steht in `AUSWAHL` in `web/src/muell.ts`.
- Die Datei reicht immer bis Jahresende. Sobald die Termine fürs neue Jahr da sind (meist im Dezember), neue Datei holen und einlesen. Werden die Termine knapp, zeigt die Ruhe-Ansicht einen Hinweis.

## Verhalten bei Problemen
- Kochbuch-Seite oder Netz weg: Das Tablet zeigt den letzten gespeicherten Stand und „Offline · Stand: …“.
- Abgelaufene Anmeldung: Die Function meldet sich automatisch neu an. Die Sitzung verlängert sich ohnehin bei jedem Abruf.
- Neues Rezept ohne Rezeptdatei: Es wird nur der Name ohne Bild gezeigt.

## Bauen
```
cd web && npm install && npm test && npm run build   # Ergebnis in web/dist
```
