import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BrandingFooter } from '../../shared/branding-footer/branding-footer';

@Component({
  selector: 'app-home',
  imports: [RouterLink, BrandingFooter],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {

}
