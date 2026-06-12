import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CampaignDto } from './dtos/campaign.dto';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class InstitutionCampaignListService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiBase}/campaigns`;

  getMyCampaignsPaginated(options: {
    page: number;
    limit: number;
    status?: string;
    sortField?: string;
    sortOrder?: string;
  }): Observable<{ data: CampaignDto[]; total: number; page: number; limit: number }> {
    let params = new HttpParams()
      .set('page', options.page.toString())
      .set('limit', options.limit.toString());

    if (options.status) params = params.set('status', options.status);
    if (options.sortField) params = params.set('sortField', options.sortField);
    if (options.sortOrder) params = params.set('sortOrder', options.sortOrder);

    return this.http.get<{ data: CampaignDto[]; total: number; page: number; limit: number }>(
      `${this.apiUrl}/my/paginated`,
      { params }
    );
  }

  createCampaign(payload: any): Observable<any> {
    return this.http.post(`${this.apiUrl}`, payload);
  }
}
