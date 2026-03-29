import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { DepositRequestDto } from '../dto/deposit-request.dto';
import { DepositResponseDto, DepositRequestSuccessResponse } from '../dto/deposit-response.dto';

@Injectable({
  providedIn: 'root'
})
export class DepositListService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/v1/deposits`;

  getDeposits(limit?: number): Observable<DepositResponseDto[]> {
    if (limit) {
      const params = new HttpParams().set('limit', limit.toString());
      return this.http.get<DepositResponseDto[]>(this.apiUrl, { params });
    }
    return this.http.get<DepositResponseDto[]>(this.apiUrl);
  }

  requestTopUp(data: DepositRequestDto): Observable<DepositRequestSuccessResponse> {
    return this.http.post<DepositRequestSuccessResponse>(`${this.apiUrl}/request`, data);
  }
}
