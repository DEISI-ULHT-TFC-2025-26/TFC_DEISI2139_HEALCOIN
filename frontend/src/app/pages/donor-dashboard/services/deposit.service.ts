import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { DepositDto, DepositRequestDto } from './dtos/deposit.dto';

@Injectable({
  providedIn: 'root'
})
export class DepositService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/v1/deposits`;

  // Endpoint to request a fiat top-up
  requestDeposit(payload: DepositRequestDto): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/request`, payload);
  }

  // Fetches the most recent deposits for the dashboard
  getRecentDeposits(limit: number = 5): Observable<DepositDto[]> {
    const params = new HttpParams().set('limit', limit.toString());
    return this.http.get<DepositDto[]>(this.apiUrl, { params });
  }

  // Fetches all deposits for a full list view
  getAllDeposits(): Observable<DepositDto[]> {
    return this.http.get<DepositDto[]>(this.apiUrl);
  }
}
