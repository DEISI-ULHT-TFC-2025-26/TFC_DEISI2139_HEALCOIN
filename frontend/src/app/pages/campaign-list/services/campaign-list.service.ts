import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CampaignPaginatedResponseDto } from '../dto/campaign-paginated-response.dto';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CampaignListService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/v1/campaigns/paginated`;

  getPaginatedCampaigns(page: number = 1, limit: number = 9, search: string = '', sort: string = 'desc'): Observable<CampaignPaginatedResponseDto> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString())
      .set('sort', sort);

    if (search) {
      params = params.set('search', search);
    }

    return this.http.get<CampaignPaginatedResponseDto>(this.apiUrl, { params });
  }
}
