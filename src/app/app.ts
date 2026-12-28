import { Component, isDevMode, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PwaInstall } from './pwa-install';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('Vinschger Bleckl');

  constructor(_pwaInstall: PwaInstall) {
    if (!isDevMode() && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register(new URL('sw.js', document.baseURI));
    }
  }
}
