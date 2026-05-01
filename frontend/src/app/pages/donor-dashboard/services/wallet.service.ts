import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DonorBalanceDto } from './dtos/donor.dto';

@Injectable({
  providedIn: 'root'
})
export class WalletService {
  private http = inject(HttpClient);
  private apiUrl = '/api/v1/donors';

  getBalance(): Observable<DonorBalanceDto> {
    return this.http.get<DonorBalanceDto>(`${this.apiUrl}/balance`);
  }
}
