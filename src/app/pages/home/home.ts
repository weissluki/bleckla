import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BrandingFooter } from '../../shared/branding-footer/branding-footer';
import { PwaInstall } from '../../pwa-install';

@Component({
  selector: 'app-home',
  imports: [RouterLink, BrandingFooter],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  constructor(protected readonly pwaInstall: PwaInstall) {}

  installApp(): void {
    void this.pwaInstall.install();
  }
}
