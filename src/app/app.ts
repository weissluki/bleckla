import { Component, isDevMode, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('Vinschger Bleckl');

  constructor() {
    if (!isDevMode() && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register(new URL('sw.js', document.baseURI));
    }
  }
}
