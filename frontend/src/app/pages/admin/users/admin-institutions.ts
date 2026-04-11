import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminUsersService, AdminInstitutionDto } from '../services/admin-users.service';

@Component({
  selector: 'app-admin-institutions',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './admin-institutions.html',
})
export class AdminInstitutionsComponent implements OnInit {
  private usersService = inject(AdminUsersService);

  institutions = signal<AdminInstitutionDto[]>([]);
  isLoading = signal(true);

  ngOnInit() {
    this.usersService.getInstitutions().subscribe({
      next: (data) => {
        this.institutions.set(data);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }
}
