import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CampaignDto, CampaignQueryDto } from './dto/campaign-response.dto';

export type { CampaignDto as Campaign, CampaignQueryDto } from './dto/campaign-response.dto';

@Injectable({
  providedIn: 'root'
})
export class CampaignService {
  private http = inject(HttpClient);

  getCampaigns(params: CampaignQueryDto = {}): Observable<CampaignDto[]> {
    let httpParams = new HttpParams();
    if (params.limit !== undefined) {
      httpParams = httpParams.set('limit', params.limit.toString());
    }
    if (params.search !== undefined && params.search.trim().length > 0) {
      httpParams = httpParams.set('search', params.search.trim());
    }
    if (params.sort !== undefined) {
      httpParams = httpParams.set('sort', params.sort);
    }
    return this.http.get<CampaignDto[]>(`${environment.apiUrl}/api/v1/campaigns`, { params: httpParams });
  }
}
