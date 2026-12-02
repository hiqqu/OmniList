# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Persönliche Medien-Sammler, die Filme, Serien, Anime, Bücher und Videospiele ohne Registrierungs- oder Account-Zwang auf Desktop und Mobile Web (inkl. installierbarer PWA) verwalten möchten.

## Product Purpose

OmniList bündelt den gesamten Medien-Backlog, aktuellen Fortschritt, Bewertungen, Notizen und eigene Listen an einem Ort und verhindert durch einen automatischen Sequel Radar sowie Plattform-Synchronisation (Steam, PlayStation Network, GOG Galaxy), dass Fortsetzungen, neue Staffeln oder Spielstände über verschiedene Dienste hinweg untergehen.

## Positioning

- **Privacy-First ohne Account-Zwang:** Alle Sammlungsdaten liegen primär lokal im Browser (`localStorage`), ergänzt durch einen optionalen, clientseitig AES-256-GCM-verschlüsselbaren Geräte-Sync (`/api/sync`).
- **Fünf Medienwelten in einem Werkzeug:** Spezifische Fortschrittseinheiten und Metadaten für Filme (Minuten), Serien (Staffeln & Episoden), Anime (AniList-Formate & Episoden), Bücher (Seiten, ISBN & Ausgaben) und Videospiele (offene Spielzeit, Story, 100%, Trophäen/Erfolge, Live-Service, „Kein Interesse“).
- **Automatisierter Abgleich & Import:** Direkter Sync für Steam, PSN und GOG sowie universeller Datei-Import für OmniList JSON, Letterboxd CSV, IMDb CSV, Goodreads CSV, AniList JSON und MyAnimeList JSON.

## Operating Context

- Nutzung im Alltag auf Desktop- und Mobilbrowsern (`/` Dashboard, `/media/[id]` Detailansicht, `/stats` Auswertung, `/welcome` Produktseite) sowie als installierbare Web-App (`public/manifest.json`).
- Datensicherung und Gerätewechsel über lokalen JSON-Export/Import oder Sync-Code.
- Tastatur-gestützte Schnellnavigation über `Strg+K` / `Cmd+K` (Command Palette).

## Capabilities and Constraints

- **Kein Login- oder Datenbank-Zwang:** Persistenz über `localStorage` (`omnilist_media_library_v1` u. a.) plus optionalen file-/cloud-basierten `/api/sync`-Endpunkt; keine Pflicht-Datenbank.
- **Sprache:** Durchgängig deutsche Benutzeroberfläche und Fehlermeldungen.
- **Fünf Kernkategorien & Status-Modell:** Filme, Serien, Anime, Bücher, Videospiele mit den Status `in_progress`, `planned`, `completed`, `paused`, `dropped`, `not_interested` („Kein Interesse“), `live_service` sowie kombinierbarem `isOwned` („Im Besitz“) und eigenen Listen (`customLists`).
- **Externe Kataloge & APIs:** TMDB, OMDb, TVmaze, AniList, Open Library, Google Books, DNB, Wikipedia, Lutris, Steam Store/API, RAWG, PlayStation Network, GOG.com.
- **Rechtliche Platzhalter offen:** In `/impressum` (`src/app/impressum/page.tsx`) und `/datenschutz` (`src/app/datenschutz/page.tsx`) sind Betreiber- und Hosting-Angaben als `[...]`-Platzhalter hinterlegt und vor einer öffentlichen Bereitstellung vom Betreiber auszufüllen.

## Brand Commitments

- **Produktname:** OmniList (keine Legacy-Referenzen wie „OmniTrack“ in der UI).
- **Asset:** App-Icon unter `public/icon.svg` und Web-Manifest unter `public/manifest.json`.
- **Stimme & Tonalität:** Klar, direkt, deutschsprachig, ohne unnötigen Erklärungstext in Buttons oder Badges.

## Evidence on Hand

- Lauffähige Next.js-14-Web-App (`src/app/page.tsx`, `src/app/media/[id]/page.tsx`, `src/app/stats/page.tsx`, `src/app/welcome/page.tsx`, `src/app/impressum/page.tsx`, `src/app/datenschutz/page.tsx`).
- Kein separates Nutzer-Feedback, keine Testimonials oder Marketing-Fallstudien im Repository vorhanden (dürfen nicht erfunden werden).

## Product Principles

1. **Lokale Souveränität zuerst:** Alles funktioniert sofort ohne Konto, Cloud-Pflicht oder externe Datenbank; Export und optionaler Sync bleiben unter Kontrolle des Nutzers.
2. **Einheitliche Wahrheit über alle Medienarten:** Alle fünf Medienkategorien, Sequel-Erkennung und Gaming-Syncs bleiben erstklassig unterstützt und greifen auf konsistente Datenmodelle zu.
3. **Präzision vor Ballast:** Status, Filter, Sortierung und Fortschrittsaktionen sollen ohne verschachtelte Konflikte und mit minimalem Klickaufwand bedienbar sein.
4. **Deutsche Konsistenz:** Alle sichtbaren Texte, Filter, Sortierungen und Hinweise bleiben einheitlich auf Deutsch.
