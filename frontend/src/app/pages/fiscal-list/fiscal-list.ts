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

  isFiscalModalOpen = signal(false);
  isGeneratingFiscal = signal(false);
  fiscalYear = signal<number>(new Date().getFullYear());
  errorMessage = signal<string | null>(null);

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

  openFiscalModal(): void {
    this.errorMessage.set(null);
    this.isFiscalModalOpen.set(true);
  }

  closeFiscalModal(): void {
    this.isFiscalModalOpen.set(false);
  }

  setFiscalYear(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.fiscalYear.set(Number(input.value));
  }

  generateFiscalReport(): void {
    if (this.isGeneratingFiscal()) return;
    this.isGeneratingFiscal.set(true);

    this.errorMessage.set(null);
    this.fiscalService.generateReport(this.fiscalYear()).subscribe({
      next: () => {
        this.isGeneratingFiscal.set(false);
        this.closeFiscalModal();
        this.loadAllFiscalReports(); // Refresh the list
      },
      error: (err) => {
        console.error('Failure generating fiscal report', err);
        this.isGeneratingFiscal.set(false);
        this.errorMessage.set(err.error?.message || 'Erro ao gerar declaração (ex: Não existem doações ou já foi gerada).');
      }
    });
  }
}
