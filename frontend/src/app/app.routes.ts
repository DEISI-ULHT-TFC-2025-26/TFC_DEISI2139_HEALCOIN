import { Routes } from '@angular/router';
import { LandingPageComponent } from './pages/landing-page/landing-page';

export const routes: Routes = [
  {
    // The empty string '' represents the root URL (e.g., http://localhost:4200/)
    path: '',
    component: LandingPageComponent
  },
  // Future routes (like login or dashboard) will be added here
];
