import { Component, isDevMode, signal } from '@angular/core';
import { NavigationStart, Router, RouterOutlet } from '@angular/router';
import { PwaInstall } from './pwa-install';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('Vinschger Bleckl');

  constructor(_pwaInstall: PwaInstall, router: Router) {
    router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        document.documentElement.classList.toggle('page-back', event.url === '/' || event.url === '');
        document.documentElement.classList.toggle('page-forward', event.url !== '/' && event.url !== '');
      }
    });

    if (!isDevMode() && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register(new URL('sw.js', document.baseURI));
    }
  }
}
