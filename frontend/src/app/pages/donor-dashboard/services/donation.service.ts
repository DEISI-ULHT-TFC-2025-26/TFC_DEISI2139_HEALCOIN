import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { DonationDto } from './dtos/donation.dto';

@Injectable({
  providedIn: 'root'
})
export class DonationService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/v1`;

  // Assuming /donations or /donors/profile returns the list
  getDonations(): Observable<DonationDto[]> {
    return this.http.get<DonationDto[]>(`${this.apiUrl}/donations`);
  }
}
