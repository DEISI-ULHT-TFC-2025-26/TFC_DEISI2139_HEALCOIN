import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CampaignDto } from '../../../campaigns/dto/campaign-response.dto';
import { environment } from '../../../../environments/environment';

export interface UpdateCampaignDetailsPayload {
  longDescription?: string;
  photoUrl?: string;
  externalLinks?: Array<{ label: string; url: string }>;
  expectedImpact?: string;
  deadline?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CampaignDetailService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiBase}/campaigns`;

  getCampaignById(id: string): Observable<CampaignDto> {
    return this.http.get<CampaignDto>(`${this.apiUrl}/${id}`);
  }

  updateCampaignDetails(id: string, payload: UpdateCampaignDetailsPayload): Observable<CampaignDto> {
    return this.http.patch<CampaignDto>(`${this.apiUrl}/${id}/details`, payload);
  }
}
