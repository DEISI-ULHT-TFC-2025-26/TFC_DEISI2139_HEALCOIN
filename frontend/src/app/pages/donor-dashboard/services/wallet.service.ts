import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { DonorBalanceDto } from './dtos/donor.dto';

interface DonorBalanceApiResponse {
  address: string;
  balance: string;
  symbol: string;
  nativeBalance: string;
  nativeSymbol: string;
}

@Injectable({
  providedIn: 'root'
})
export class WalletService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/v1/donors`;

  getBalance(): Observable<DonorBalanceDto> {
    return this.http.get<DonorBalanceApiResponse>(`${this.apiUrl}/balance`).pipe(
      map((response) => ({
        healCoinBalance: Number(response.balance) || 0,
        healCoinSymbol: response.symbol || 'HLC',
        nativeBalance: Number(response.nativeBalance) || 0,
      })),
    );
  }
}
