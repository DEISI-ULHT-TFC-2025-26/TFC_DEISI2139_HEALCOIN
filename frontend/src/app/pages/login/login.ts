import { Component } from '@angular/core';
import { Router } from '@angular/router';

import { AuthSessionService, UserRole } from '../../auth/auth-session.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [],
  templateUrl: './login.html',
  //styleUrl: './login.css',
})
export class Login {
  constructor(
    private readonly authSession: AuthSessionService,
    private readonly router: Router
  ) {}

  signIn(role: UserRole): void {
    this.authSession.signInAs(role);
    void this.router.navigateByUrl(this.authSession.getDashboardPathByRole(role));
  }

  clearSession(): void {
    this.authSession.signOut();
  }

}
