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

## Produktionsbuild

```powershell
npm run build
```

Das deploybare Build liegt in `dist/blecklangular/browser`. Der Webserver muss für Angular-Routen unbekannte Pfade auf `index.html` zurückleiten.
