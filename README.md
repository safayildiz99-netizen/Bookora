# Bookora · Web Edition

Eine eigenständige digitale Bibliothek mit zehn Geschichten (252 A5-Buchseiten), Buchwerkstatt, PDF-Import, Lesezeichen, Fortschritt, Nachtmodus, farbigen und Schwarz-Weiß-Druck-PDFs sowie Hörbuchstudio. Responsive für Smartphones, Tablets und Desktop. Originalbuchtexte, Originalbilder und Druck-PDFs sind unverändert aus Bookora 3.0 übernommen.

## GitHub Pages veröffentlichen

1. Entpacke die ZIP-Datei.
2. Erstelle auf GitHub ein Repository, z. B. `bookora`.
3. Lade den **gesamten Inhalt** dieses Ordners hoch, nicht den ZIP-Ordner selbst. `index.html`, `catalog.js`, `app.js`, `styles.css`, `sw.js` und der Ordner `assets` müssen nebeneinander liegen. Die Datei `.nojekyll` verhindert eine unerwünschte Jekyll-Verarbeitung.
4. Öffne im Repository **Settings → Pages → Build and deployment**.
5. Wähle **Deploy from a branch**, danach **main** und **/(root)**. Speichere.
6. GitHub zeigt die URL nach dem erfolgreichen Deployment an.

Die offizielle Anleitung: https://docs.github.com/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

Alternativ auf deinem Mac den entpackten Ordner in Terminal öffnen:

```sh
git init
git add .
git commit -m "Bookora Web Edition"
git branch -M main
git remote add origin https://github.com/DEIN-NAME/bookora.git
git push -u origin main
```

Der Befehl setzt voraus, dass das GitHub-Repository bereits existiert und Git eingerichtet ist. Keine API-Schlüssel, Passwörter oder persönlichen Buchprojekte hochladen. Bei einem öffentlichen Repository sind die zehn eingebauten Buchtexte und Bilder öffentlich zugänglich.

## Was GitHub Pages unterstützt

GitHub Pages stellt ausschließlich statische Dateien bereit. Bücher lesen, suchen, sortieren, Merkliste, Fortschritt, eigene Projekte schreiben, Projektdateien importieren/exportieren, PDF-Import und Drucken/Downloads funktionieren ohne externen Server. Gerätestimmen können zum Vorlesen verwendet werden, sofern der Browser eine lokale deutsche Stimme anbietet. Der Service Worker speichert Texte und Illustrationen für das Offline-Lesen nach dem ersten erfolgreichen Ladevorgang; die PDFs werden beim Abruf zwischengespeichert, nicht alle automatisch beim Start.

KI-Generierung, natürliche ElevenLabs-MP3s und gemeinsame Benutzerkonten benötigen dagegen einen geschützten Server. Die eingebauten Schaltflächen erklären diesen Unterschied, statt Ergebnisse vorzutäuschen. Die API-Verbindung bleibt deaktiviert, solange kein Bookora-Server unter derselben Adresse existiert.

## Optional: echter Bookora-Server für KI und gemeinsame Bibliothek

Die mitgelieferte Datei `server.mjs` behält die vorhandenen, serverseitig geschützten API-Funktionen. Hoste sie bei einem Anbieter, der Node.js und einen persistenten Datenträger unterstützt, oder starte sie lokal. Der Server stellt dieselbe Web-Oberfläche und relative API-Endpunkte bereit; GitHub Pages allein führt ihn **nicht** aus.

Node.js 22 oder neuer installieren, dann:

```sh
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

In `.env` zwei verschiedene Benutzernamen und Passwörter (mindestens 12 Zeichen), SESSION_SECRET und bei Bedarf OPENAI_API_KEY bzw. ELEVENLABS_API_KEY konfigurieren. Schlüssel niemals ins Repository schreiben. `.gitignore` schützt die lokale `.env` und den Datenordner vor versehentlichen Commits.

```sh
npm start
```

Öffne anschließend http://127.0.0.1:3000. Für die Cousine und andere Geräte benötigt ihr einen gemeinsamen dauerhaft laufenden HTTPS-Host, COOKIE_SECURE=true und einen persistenten DATA_DIR. Anbieterzugriff und mögliche Kosten hängen von euren Konten ab.

Auf einem neuen GitHub-Pages-Origin sind lokale Bücher des früheren HTML-Speicherorts nicht automatisch vorhanden. Exportiere eigene Projekte aus der früheren Bookora-Datei und importiere sie über „Bücher wiederfinden“. Die zehn enthaltenen Bücher sind unabhängig davon fest eingebaut.

## Projektstruktur

- `index.html` – Startseite, Lesemodus, Werkstatt und vereinfachte No-JavaScript-Leseansicht
- `styles.css` – responsives Design
- `catalog.js` – Originalgeschichten und Verweise auf lokale Dateien
- `app.js` – Bibliothek, Suche, Sortierung, Leser, Editor, Hörbuchstudio und sichere API-Anbindung
- `assets/covers/` – alle vorhandenen Originalbilder in Farbe und, soweit vorhanden, S/W
- `assets/pdfs/` – 20 originalgetreue Broschüren-PDFs
- `sw.js` – Offline-Cache
- `server.mjs` – optionaler Node.js-Server
- `test.mjs` – Backend-Tests
- `.env.example` – Konfigurationsvorlage ohne API-Schlüssel

## Prüfungen

`npm test` startet einen temporären Server und prüft Anmeldung, gemeinsame Bibliothek, Versionierung, Abmeldung und fehlende Providerkonfiguration. Kein kostenpflichtiger Provideraufruf. Alle zehn Buchtexte, Bilder und PDF-Dateien wurden bytegenau bzw. inhaltlich mit Bookora 3.0 abgeglichen. Die Browser-Skripte sind syntaktisch überprüft. Keine Live-Veröffentlichung oder vollständige visuelle Browserprüfung in dieser Umgebung.
