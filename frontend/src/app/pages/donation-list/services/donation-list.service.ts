import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PaginatedDonationResponse } from '../dto/donation-paginated.dto';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class DonationListService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/v1/donations`;

  getDonationsPaginated(page: number, limit: number): Observable<PaginatedDonationResponse> {
    return this.http.get<PaginatedDonationResponse>(`${this.apiUrl}/my/paginated`, {
      params: { page: page.toString(), limit: limit.toString() }
    });
  }
}
