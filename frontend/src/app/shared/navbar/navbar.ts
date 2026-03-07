import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthSessionService } from '../../auth/auth-session.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, CommonModule],
  templateUrl: './navbar.html',
})
export class Navbar {
  private authService = inject(AuthSessionService);
  private router = inject(Router);

  isDark = signal<boolean>(false);
  isMenuOpen = signal<boolean>(false);

  isAuthenticated$ = this.authService.isAuthenticated$;

  get dashboardPath(): string {
    return this.authService.getDashboardPathByRole(this.authService.getRole());
  }

  toggleTheme(): void {
    this.isDark.update(v => !v);
    if (this.isDark()) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  toggleMenu(): void {
    this.isMenuOpen.update(v => !v);
  }

  logout(): void {
    this.authService.signOut();
    this.router.navigate(['/login']);
  }
}
