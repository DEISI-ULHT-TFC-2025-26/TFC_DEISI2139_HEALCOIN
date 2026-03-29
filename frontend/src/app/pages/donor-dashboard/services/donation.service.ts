import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { DonationDto } from './dtos/donation.dto';

@Injectable({
  providedIn: 'root'
})
export class DonationService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/v1`;

  getDonations(limit?: number): Observable<DonationDto[]> {
    let params = new HttpParams();
    if (limit) {
      params = params.set('limit', limit.toString());
    }
    
    return this.http.get<DonationDto[]>(`${this.apiUrl}/donations/my`, { params });
  }

  createDonation(campaignId: string, amount: number): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/donations`, { campaignId, amount });
  }
}

