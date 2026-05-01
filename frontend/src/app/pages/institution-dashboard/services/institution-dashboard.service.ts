import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CampaignDto } from './dtos/campaign.dto';

@Injectable({
  providedIn: 'root'
})
export class InstitutionDashboardService {
  private http = inject(HttpClient);
  private apiUrl = '/api/v1/campaigns';

  getMyCampaigns(limit: number = 5): Observable<CampaignDto[]> {
    const params = new HttpParams().set('limit', limit.toString());
    return this.http.get<CampaignDto[]>(`${this.apiUrl}/my`, { params });
  }
}
