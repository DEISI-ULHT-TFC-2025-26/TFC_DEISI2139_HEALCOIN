import { Component, OnInit, OnDestroy, inject, signal, HostListener, ElementRef } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { AuthSessionService } from '../../auth/auth-session.service';
import { DonorService } from '../../pages/donor-dashboard/services/donor.service';
import { InstitutionService } from '../../pages/institution-profile/institution.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, CommonModule],
  templateUrl: './navbar.html',
})
export class Navbar implements OnInit, OnDestroy {
  private authService = inject(AuthSessionService);
  private donorService = inject(DonorService);
  private institutionService = inject(InstitutionService);
  private router = inject(Router);
  private elRef = inject(ElementRef);
  private authSub?: Subscription;
  private readonly DARK_KEY = 'healcoin_dark_mode';
  private readonly LANG_KEY = 'healcoin_language';

  isDark = signal<boolean>(false);
  isMenuOpen = signal<boolean>(false);
  isDropdownOpen = signal<boolean>(false);
  userInitials = signal<string>('?');
  isPortuguese = signal<boolean>(true);

  isAuthenticated$ = this.authService.isAuthenticated$;

  get dashboardPath(): string {
    return this.authService.getDashboardPathByRole(this.authService.getRole());
  }

  ngOnInit(): void {
    // ── Restore dark mode from localStorage on every page load ──────────────
    const savedDark = localStorage.getItem(this.DARK_KEY) === 'true';
    this.isDark.set(savedDark);
    if (savedDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // ── Restore language preference ───────────────────────────────────────────
    const savedLang = localStorage.getItem(this.LANG_KEY);
    this.isPortuguese.set(savedLang !== 'en');

    // ── React to every auth state change (login, logout, role switch) ───────
    this.authSub = this.authService.isAuthenticated$.subscribe(isAuth => {
      if (!isAuth) {
        this.userInitials.set('?');
        return;
      }

      const role = this.authService.getRole();

      if (role === 'donor') {
        this.userInitials.set(this.authService.getInitials());
        this.donorService.getProfile().subscribe({
          next: (profile) => {
            if (profile?.initials) {
              this.authService.setInitials(profile.initials);
              this.userInitials.set(profile.initials);
            }
          },
          error: () => { /* keep fallback initials */ }
        });
      } else if (role === 'institution') {
        this.userInitials.set(this.authService.getInitials());
        this.institutionService.getMyProfile().subscribe({
          next: (profile) => {
            if (profile?.initials) {
              this.authService.setInitials(profile.initials);
              this.userInitials.set(profile.initials);
            }
          },
          error: () => {
            this.userInitials.set(this.authService.getInitialsFromEmail());
          }
        });
      } else {
        this.userInitials.set(this.authService.getInitialsFromEmail());
      }
    });
  }

  ngOnDestroy(): void {
    this.authSub?.unsubscribe();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.elRef.nativeElement.contains(event.target)) {
      this.isDropdownOpen.set(false);
    }
  }

  toggleTheme(): void {
    this.isDark.update(v => !v);
    const dark = this.isDark();
    // Persist preference and apply immediately
    localStorage.setItem(this.DARK_KEY, String(dark));
    if (dark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  toggleLanguage(): void {
    this.isPortuguese.update(v => !v);
    localStorage.setItem(this.LANG_KEY, this.isPortuguese() ? 'pt' : 'en');
  }

  toggleMenu(): void {
    this.isMenuOpen.update(v => !v);
  }

  toggleDropdown(event: MouseEvent): void {
    event.stopPropagation();
    this.isDropdownOpen.update(v => !v);
  }

  closeDropdown(): void {
    this.isDropdownOpen.set(false);
  }

  navigateToProfile(): void {
    this.closeDropdown();
    const role = this.authService.getRole();
    if (role === 'institution') {
      this.router.navigate(['/institution-profile']);
    } else {
      this.router.navigate(['/donor-profile']);
    }
  }

  logout(): void {
    this.closeDropdown();
    this.authService.signOut();
    this.router.navigate(['/login']);
  }
}
