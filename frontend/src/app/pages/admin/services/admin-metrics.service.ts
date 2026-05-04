import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface AdminMetricsDto {
  pendingDeposits: number;
  activeCampaigns: number;
  activeDonors: number;
  activeInstitutions: number;
}

@Injectable({
  providedIn: 'root'
})
export class AdminMetricsService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiBase}/admins/metrics`;

  getDashboardMetrics(): Observable<AdminMetricsDto> {
    return this.http.get<AdminMetricsDto>(this.apiUrl);
  }
}
