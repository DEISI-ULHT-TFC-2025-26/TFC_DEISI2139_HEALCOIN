import { Component, ElementRef, HostListener, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthSessionService } from '../../auth/auth-session.service';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './admin-layout.html',
})
export class AdminLayoutComponent implements OnInit {
  private authService = inject(AuthSessionService);
  private router = inject(Router);
  private elRef = inject(ElementRef);

  isDropdownOpen = signal(false);
  isSidebarOpen = signal(false); // for mobile
  userInitials = signal('AD');

  ngOnInit() {
    this.userInitials.set(this.authService.getInitialsFromEmail() || 'AD');
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const isSidebarClick = (event.target as HTMLElement).closest('aside');
    const isMenuToggleClick = (event.target as HTMLElement).closest('#mobile-menu-toggle');
    
    if (this.isSidebarOpen() && !isSidebarClick && !isMenuToggleClick && window.innerWidth < 1024) {
      this.isSidebarOpen.set(false);
    }
  }

  toggleSidebar(event?: MouseEvent) {
    if (event) event.stopPropagation();
    this.isSidebarOpen.update(v => !v);
  }

  toggleDropdown(event?: MouseEvent) {
    if (event) event.stopPropagation();
    this.isDropdownOpen.update(v => !v);
  }

  logout() {
    this.authService.signOut();
    void this.router.navigate(['/admin/login']);
  }
}
