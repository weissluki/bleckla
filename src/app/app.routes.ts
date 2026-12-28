import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { Schlangateassen } from './pages/schlangateassen/schlangateassen';
import { Sackn } from './pages/sackn/sackn';
import { Watten } from './pages/watten/watten';
import { Impressum } from './pages/impressum/impressum';

export const routes: Routes = [
  { path: '', component: Home, title: 'Vinschger Bleckl' },
  { path: 'schlangateassen', component: Schlangateassen, title: 'Schlångate Assn' },
  { path: 'sackn', component: Sackn, title: 'Såckn' },
  { path: 'watten', component: Watten, title: 'Watten' },
  { path: 'impressum', component: Impressum, title: 'Impressum & Datenschutz' },
  { path: '**', redirectTo: '' }
];
