import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminUsersService, AdminDonorDto } from '../services/admin-users.service';

@Component({
  selector: 'app-admin-donors',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-donors.html',
})
export class AdminDonorsComponent implements OnInit {
  private usersService = inject(AdminUsersService);

  donors = signal<AdminDonorDto[]>([]);
  isLoading = signal(true);

  ngOnInit() {
    this.usersService.getDonors().subscribe({
      next: (data) => {
        this.donors.set(data);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }
}
