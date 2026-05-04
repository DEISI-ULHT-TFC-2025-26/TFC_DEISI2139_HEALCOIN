import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DonorBalanceDto } from './dtos/donor.dto';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class WalletService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiBase}/donors`;

  getBalance(): Observable<DonorBalanceDto> {
    return this.http.get<DonorBalanceDto>(`${this.apiUrl}/balance`);
  }
}
