import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FiscalListService } from './services/fiscal-list.service';
import { FiscalListDto } from './dto/fiscal-list.dto';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-fiscal-list',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './fiscal-list.html',
})
export class FiscalList implements OnInit {
  private router = inject(Router);
  private fiscalService = inject(FiscalListService);

  fiscalReports = signal<FiscalListDto[]>([]);
  isLoading = signal(true);

  ngOnInit(): void {
    this.loadAllFiscalReports();
  }

  loadAllFiscalReports(): void {
    this.fiscalService.getAllReports().subscribe({
      next: (data) => {
        this.fiscalReports.set(data as FiscalListDto[] || []);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Error fetching all fiscal reports:', err);
        this.isLoading.set(false);
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/donor-dashboard']);
  }

  openReportDetails(id: string): void {
    console.log('Opened report details for id:', id);
    // Detail modal/logic out of scope
  }
}
