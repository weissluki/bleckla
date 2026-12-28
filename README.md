# Vinschger Bleckl (Angular)

Angular application with the Vinschger Bleckl menu, Schlångate Assn and Såckn scorekeeping pages.

## Voraussetzungen

- Node.js 20.19+ oder 22.12+
- npm

## Lokal starten

In PowerShell im Projektordner:

```powershell
npm install
npm start
```

Danach `http://localhost:4200/` im Browser öffnen. Die Unterseiten sind `/schlangateassen` und `/sackn`.

Alternativ `start.cmd` im Projektordner doppelklicken. Das Skript verwendet die portable Node-Version aus `Downloads\node-portable`, falls diese vorhanden ist.

Wenn `npm` nicht erkannt wird und die portable Version nicht installiert ist, zuerst Node.js LTS installieren und ein neues Terminal öffnen.

## Version erhöhen

```powershell
npm run bump:patch
```

Das Skript erhöht die Patch-Version und aktualisiert `package.json`, `package-lock.json`, die Anzeige auf Home und den Cache-Namen in `public/sw.js`. Mit `npm run bump:patch -- --dry-run` lässt sich die nächste Version prüfen, ohne Dateien zu ändern.

## Produktionsbuild

```powershell
npm run build
```

Das deploybare Build liegt in `dist/blecklangular/browser`. Der Postbuild-Schritt übernimmt den passenden Service Worker und prüft dessen Cache-Version. Für GitHub Pages mit dem Repository-Pfad `/bleckl2/` baust du mit `npm run build -- --base-href /bleckl2/`. Der Webserver muss für Angular-Routen unbekannte Pfade auf `index.html` zurückleiten.
