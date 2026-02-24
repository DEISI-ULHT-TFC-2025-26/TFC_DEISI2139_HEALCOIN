import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * LandingPageComponent serves as the main entry point for unauthenticated users.
 * It highlights the platform's features, statistics, and call-to-action buttons.
 */
@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [RouterLink], // Required for internal routing (e.g., routerLink="/login")
  templateUrl: './landing-page.html',
  //styleUrl: './landing-page.component.css'
})
export class LandingPageComponent {
  // Component logic and state will go here in the future
}
