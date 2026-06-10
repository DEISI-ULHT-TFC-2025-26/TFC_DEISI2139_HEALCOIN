import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FiscalListService } from '../fiscal-list/services/fiscal-list.service';
import { FiscalReportDetailDto } from '../fiscal-list/dto/fiscal-detail.dto';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-fiscal-detail',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './fiscal-detail.html',
})
export class FiscalDetail implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fiscalService = inject(FiscalListService);

  report = signal<FiscalReportDetailDto | null>(null);
  isLoading = signal(true);
  errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadReport(id);
    } else {
      this.errorMessage.set('ID de declaração inválido.');
      this.isLoading.set(false);
    }
  }

  loadReport(id: string): void {
    this.isLoading.set(true);
    this.fiscalService.getReportById(id).subscribe({
      next: (data) => {
        this.report.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Error fetching fiscal report detail:', err);
        this.errorMessage.set('Não foi possível carregar os detalhes desta declaração.');
        this.isLoading.set(false);
      }
    });
  }

  goBack(): void {
    // Navigate back to where we came from, or default to fiscal list
    this.router.navigate(['/fiscal-list']);
  }

  printReport(): void {
    const currentReport = this.report();
    if (!currentReport || !currentReport.id) return;

    this.fiscalService.downloadReportPdf(currentReport.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `recibo-mecenato-${currentReport.year}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => window.URL.revokeObjectURL(url), 0);
      },
      error: (err) => {
        console.error('Error downloading PDF:', err);
      }
    });
  }
}
