import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class InstitutionCampaignService {
  private http = inject(HttpClient);
  private apiUrl = '/api/v1/campaigns';

  createCampaign(dto: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, dto);
  }
}
