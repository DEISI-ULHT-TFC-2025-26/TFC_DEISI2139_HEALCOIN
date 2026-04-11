import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface AdminDepositDto {
  id: string;
  donorId: string | null;
  transactionHash: string | null;
  fiatAmount: number;
  tokenAmount: number;
  status: 'PENDING' | 'COMPLETED' | 'REJECTED';
  createdAt: Date;
  updatedAt: Date;
}

@Injectable({
  providedIn: 'root'
})
export class AdminDepositsService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/v1/deposits`;

  /**
   * Obtém a lista de todos os depósitos pendentes que requerem aprovação pelo Admin.
   * Endpoint protegido por rolesGuard('admin').
   */
  getPendingDeposits(): Observable<AdminDepositDto[]> {
    return this.http.get<AdminDepositDto[]>(`${this.apiUrl}/pending`);
  }

  /**
   * O Admin aprova o depósito e dispara o Mint de HealCoins na blockchain.
   */
  approveDeposit(id: string): Observable<{ message: string, deposit: AdminDepositDto }> {
    return this.http.post<{ message: string, deposit: AdminDepositDto }>(`${this.apiUrl}/${id}/approve`, {});
  }

  /**
   * O Admin rejeita o depósito por irregularidade.
   */
  rejectDeposit(id: string): Observable<{ message: string, deposit: AdminDepositDto }> {
    return this.http.post<{ message: string, deposit: AdminDepositDto }>(`${this.apiUrl}/${id}/reject`, {});
  }
}
